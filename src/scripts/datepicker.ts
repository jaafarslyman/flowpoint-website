// Framework-free date picker: trigger field, desktop popover with two months and presets,
// mobile full-screen sheet. Pure date logic lives in src/shared/datepicker.ts.
import {
  PRESETS,
  activePreset as whichPreset,
  addDaysToKey,
  addMonths,
  buildMonthGrid,
  findNextAvailable,
  firstKeyOfMonth,
  formatKey,
  formatMonth,
  lastKeyOfMonth,
  monthDiff,
  monthHasOpenings,
  monthOfKey,
  moveGridFocus,
  parseTypedDate,
  resolvePreset,
  weekStartForLocale,
  weekdayLabels,
  type Counts,
  type GridCell,
  type MonthGrid,
  type MonthRef,
  type PresetId,
} from "../shared/datepicker.ts";

export interface DatePickerOptions {
  todayKey: string;
  timeZone: string;
  locale?: string;
  counts?: Counts;
  value?: string | null;
  loading?: boolean;
  maxKey?: string;
  onSelect: (key: string | null) => void;
  /** Ask the host to load availability up to this date key. */
  onNeedRange?: (toKey: string) => void;
}

export interface DatePickerHandle {
  element: HTMLElement;
  update(patch: { counts?: Counts; todayKey?: string; maxKey?: string; loading?: boolean; value?: string | null }): void;
  getValue(): string | null;
  setValue(key: string | null): void;
  open(): void;
  close(): void;
  destroy(): void;
}

const ICON_CAL =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const ICON_DOWN =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_LEFT =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_RIGHT =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_X =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function btn(cls: string, text?: string): HTMLButtonElement {
  const b = h("button", cls, text);
  b.type = "button";
  return b;
}

let uidSeq = 0;

export function createDatePicker(mount: HTMLElement, options: DatePickerOptions): DatePickerHandle {
  uidSeq += 1;
  const uid = `fpdp${uidSeq}`;
  const locale = options.locale ?? (document.documentElement.lang || "en-US");
  const weekStart = weekStartForLocale(locale);
  const mobileMq = window.matchMedia("(max-width: 719.98px)");

  let counts: Counts = options.counts ?? {};
  let todayKey = options.todayKey;
  let maxKey = options.maxKey;
  let loading = Boolean(options.loading);
  let value: string | null = options.value ?? null;
  let view: MonthRef = anchorView();
  let focusKey = initialFocusKey();
  let msg: { text: string; jump?: string } | null = null;
  let popOpen = false;
  let sheetOpen = false;
  let pending: string | null = value;
  let sheetStart: MonthRef = monthOfKey(todayKey);
  let sheetRendered = 0;
  let sheetMonths = 6;

  function isMobile(): boolean {
    return mobileMq.matches;
  }

  function available(key: string): boolean {
    return (counts[key] ?? 0) > 0 && key >= todayKey && (!maxKey || key <= maxKey);
  }

  function countLabel(key: string): string {
    const n = counts[key] ?? 0;
    return n === 1 ? "1 time open" : `${n} times open`;
  }

  function displayValue(): string {
    return value ? formatKey(value, "medium", locale) : "";
  }

  function anchorView(): MonthRef {
    const todayM = monthOfKey(todayKey);
    if (value) {
      const vm = monthOfKey(value);
      if (monthDiff(todayM, vm) >= 0) return vm;
    }
    return todayM;
  }

  function initialFocusKey(): string {
    if (value && value >= todayKey) return value;
    return todayKey;
  }

  /* ---------- Trigger ---------- */
  const root = h("div", "fpdp");
  const field = h("div", "fpdp-field");
  const input = h("input", "fpdp-input");
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.placeholder = "Pick a date";
  input.readOnly = isMobile();
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-haspopup", "dialog");
  input.setAttribute("aria-controls", `${uid}-pop`);
  input.setAttribute("aria-label", "Choose a date");
  input.setAttribute("aria-describedby", `${uid}-msg`);
  input.value = displayValue();
  const calIcon = h("span", "fpdp-icon fpdp-icon--cal");
  calIcon.innerHTML = ICON_CAL;
  const chevIcon = h("span", "fpdp-icon fpdp-icon--chev");
  chevIcon.innerHTML = ICON_DOWN;
  field.append(input, calIcon, chevIcon);

  const msgEl = h("p", "fpdp-msg");
  msgEl.id = `${uid}-msg`;
  msgEl.setAttribute("role", "alert");
  msgEl.hidden = true;

  const live = h("span", "visually-hidden");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");

  /* ---------- Desktop popover ---------- */
  const pop = h("div", "fpdp-pop");
  pop.id = `${uid}-pop`;
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Pick a date");
  pop.hidden = true;
  const popBody = h("div", "fpdp-pop-body");
  const presetsEl = h("div", "fpdp-presets");
  presetsEl.setAttribute("role", "group");
  presetsEl.setAttribute("aria-label", "Quick dates");
  const presetBtns = PRESETS.map((p) => {
    const b = btn("fpdp-preset", p.label);
    b.dataset.preset = p.id;
    b.addEventListener("click", () => applyPreset(p.id));
    presetsEl.append(b);
    return b;
  });
  const calEl = h("div", "fpdp-cal");
  const calHead = h("div", "fpdp-cal-head");
  const prevBtn = btn("fpdp-nav");
  prevBtn.innerHTML = ICON_LEFT;
  prevBtn.setAttribute("aria-label", "Previous month");
  const nextBtn = btn("fpdp-nav");
  nextBtn.innerHTML = ICON_RIGHT;
  nextBtn.setAttribute("aria-label", "Next month");
  const monthsEl = h("div", "fpdp-months");
  calHead.append(prevBtn, monthsEl, nextBtn);
  const noOpen = h("p", "fpdp-noopen");
  const noOpenText = h("span");
  const showNextBtn = btn("fpdp-link", "Show next available");
  noOpen.append(noOpenText, showNextBtn);
  noOpen.hidden = true;
  calEl.append(calHead, noOpen);
  popBody.append(presetsEl, calEl);
  pop.append(popBody);

  root.append(field, msgEl, live, pop);
  mount.append(root);

  /* ---------- Mobile sheet ---------- */
  const sheet = h("div", "fpdp-sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", `${uid}-sheet-title`);
  sheet.hidden = true;
  const sheetHead = h("div", "fpdp-sheet-head");
  const closeBtn = btn("fpdp-sheet-close");
  closeBtn.innerHTML = ICON_X;
  closeBtn.setAttribute("aria-label", "Close");
  const sheetTitle = h("h2", "fpdp-sheet-title", "Pick a date");
  sheetTitle.id = `${uid}-sheet-title`;
  const clearBtn = btn("fpdp-clear", "Clear");
  sheetHead.append(closeBtn, sheetTitle, clearBtn);
  const pinned = h("div", "fpdp-sheet-pinned");
  const todayPill = btn("fpdp-today-pill");
  const pillStrong = h("strong", "", "Today");
  const pillDate = h("span");
  todayPill.append(pillStrong, pillDate);
  pinned.append(todayPill);
  const sheetScroll = h("div", "fpdp-sheet-scroll");
  const wdRow = h("div", "fpdp-sheet-wd");
  wdRow.setAttribute("aria-hidden", "true");
  const sheetMonthsEl = h("div", "fpdp-sheet-months");
  sheetScroll.append(wdRow, sheetMonthsEl);
  const sheetFoot = h("div", "fpdp-sheet-foot");
  const confirmBtn = btn("fpdp-confirm", "Show times");
  confirmBtn.disabled = true;
  sheetFoot.append(confirmBtn);
  sheet.append(sheetHead, pinned, sheetScroll, sheetFoot);
  document.body.append(sheet);

  /* ---------- Shared rendering ---------- */
  function announce(text: string): void {
    live.textContent = text;
  }

  function announceSelected(key: string): void {
    announce(`Selected ${formatKey(key, "long", locale)}, ${countLabel(key)}.`);
  }

  function announceMonths(): void {
    announce(`Showing ${formatMonth(view, locale)} and ${formatMonth(addMonths(view, 1), locale)}.`);
  }

  function renderMsg(): void {
    msgEl.textContent = "";
    input.removeAttribute("aria-invalid");
    if (!msg) {
      msgEl.hidden = true;
      return;
    }
    msgEl.hidden = false;
    input.setAttribute("aria-invalid", "true");
    msgEl.append(document.createTextNode(msg.text + (msg.jump ? " " : "")));
    if (msg.jump) {
      const jumpKey = msg.jump;
      const jumpBtn = btn("fpdp-link", formatKey(jumpKey, "short", locale));
      jumpBtn.addEventListener("click", () => commit(jumpKey));
      msgEl.append(jumpBtn);
    }
  }

  function renderPresets(): void {
    const active = whichPreset(value, todayKey, counts, maxKey);
    presetBtns.forEach((b) => {
      const on = b.dataset.preset === active;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
      b.disabled = loading;
    });
  }

  function buildCell(cell: GridCell, sheetMode: boolean): HTMLElement {
    if (!cell) {
      const blank = h("div", "fpdp-cell fpdp-cell--blank");
      blank.setAttribute("role", "gridcell");
      blank.setAttribute("aria-hidden", "true");
      return blank;
    }
    const wrap = h("div", "fpdp-cell");
    wrap.setAttribute("role", "gridcell");
    wrap.dataset.key = cell.key;
    if (loading) {
      wrap.setAttribute("aria-label", "Loading");
      wrap.setAttribute("aria-disabled", "true");
      const sk = h("span", "fpdp-skel");
      sk.setAttribute("aria-hidden", "true");
      wrap.append(sk);
      return wrap;
    }
    const ok = available(cell.key);
    const chosen = sheetMode ? pending === cell.key : value === cell.key;
    const dayBtn = btn("fpdp-day", String(cell.day));
    dayBtn.dataset.key = cell.key;
    dayBtn.tabIndex = cell.key === focusKey ? 0 : -1;
    dayBtn.setAttribute("aria-label", `${formatKey(cell.key, "long", locale)}, ${ok ? countLabel(cell.key) : "no openings"}`);
    if (ok) dayBtn.classList.add("is-avail");
    else {
      dayBtn.classList.add("is-off");
      dayBtn.setAttribute("aria-disabled", "true");
      wrap.setAttribute("aria-disabled", "true");
    }
    if (cell.key === todayKey) dayBtn.classList.add("is-today");
    if (chosen) {
      dayBtn.classList.add("is-selected");
      wrap.setAttribute("aria-selected", "true");
    } else {
      wrap.setAttribute("aria-selected", "false");
    }
    if (ok && !sheetMode) {
      const tip = h("span", "fpdp-tip", countLabel(cell.key));
      tip.setAttribute("aria-hidden", "true");
      dayBtn.append(tip);
    }
    dayBtn.addEventListener("click", () => onCellClick(cell.key, sheetMode));
    wrap.append(dayBtn);
    return wrap;
  }

  function monthSection(g: MonthGrid, sheetMode: boolean): HTMLElement {
    const sec = h("section", "fpdp-month");
    const title = h("h3", "fpdp-month-title", formatMonth(g, locale));
    const grid = h("div", "fpdp-grid");
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", formatMonth(g, locale));
    if (loading) grid.setAttribute("aria-busy", "true");
    const headRow = h("div", "fpdp-row fpdp-row--head");
    headRow.setAttribute("role", "row");
    const labels = weekdayLabels(weekStart, locale, "narrow");
    for (const label of labels) {
      const c = h("span", "fpdp-wd", label);
      c.setAttribute("role", "columnheader");
      headRow.append(c);
    }
    grid.append(headRow);
    for (const week of g.weeks) {
      const row = h("div", "fpdp-row");
      row.setAttribute("role", "row");
      for (const cell of week) row.append(buildCell(cell, sheetMode));
      grid.append(row);
    }
    grid.addEventListener("keydown", (event) => onGridKey(event, sheetMode));
    sec.append(title, grid);
    return sec;
  }

  function setRoving(key: string, container: HTMLElement): void {
    container.querySelectorAll<HTMLButtonElement>(".fpdp-day").forEach((b) => {
      b.tabIndex = b.dataset.key === key ? 0 : -1;
    });
  }

  function focusCell(key: string, container: HTMLElement, scroll = false): void {
    const el = container.querySelector<HTMLButtonElement>(`.fpdp-day[data-key="${key}"]`);
    if (!el) return;
    el.focus();
    if (scroll) el.scrollIntoView({ block: "nearest" });
  }

  /* ---------- Desktop popover rendering ---------- */
  function ensureFocusInView(): void {
    const diff = monthDiff(view, monthOfKey(focusKey));
    if (diff < 0 || diff > 1) focusKey = firstKeyOfMonth(view);
  }

  function renderPopMonths(slide?: "prev" | "next"): void {
    ensureFocusInView();
    monthsEl.textContent = "";
    const grids = [buildMonthGrid(view.year, view.month, weekStart), buildMonthGrid(addMonths(view, 1).year, addMonths(view, 1).month, weekStart)];
    for (const g of grids) monthsEl.append(monthSection(g, false));
    const showNoOpen = !loading && !grids.some((g) => monthHasOpenings(g, counts, todayKey, maxKey));
    noOpen.hidden = !showNoOpen;
    if (showNoOpen) {
      noOpenText.textContent = "No openings in these months.";
      showNextBtn.hidden = !findNextAvailable(todayKey, counts, maxKey);
    }
    if (slide) {
      monthsEl.classList.remove("is-slide-prev", "is-slide-next");
      void monthsEl.offsetWidth;
      monthsEl.classList.add(slide === "next" ? "is-slide-next" : "is-slide-prev");
    }
  }

  function openPopover(focusGrid: boolean): void {
    if (isMobile()) {
      openSheet();
      return;
    }
    if (popOpen) {
      if (focusGrid) focusCell(focusKey, monthsEl);
      return;
    }
    popOpen = true;
    view = anchorView();
    focusKey = initialFocusKey();
    root.classList.add("is-open");
    pop.hidden = false;
    input.setAttribute("aria-expanded", "true");
    renderPresets();
    renderPopMonths();
    options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
    announceMonths();
    if (focusGrid) focusCell(focusKey, monthsEl);
  }

  function closePopover(returnFocus: boolean): void {
    if (!popOpen) return;
    popOpen = false;
    root.classList.remove("is-open");
    pop.hidden = true;
    input.setAttribute("aria-expanded", "false");
    if (returnFocus) input.focus();
  }

  function moveView(delta: number): void {
    view = addMonths(view, delta);
    renderPopMonths(delta > 0 ? "next" : "prev");
    options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
    announceMonths();
  }

  prevBtn.addEventListener("click", () => moveView(-1));
  nextBtn.addEventListener("click", () => moveView(1));
  showNextBtn.addEventListener("click", () => {
    const next = findNextAvailable(todayKey, counts, maxKey);
    if (next) commit(next);
  });

  /* ---------- Selection ---------- */
  function applySheetSelection(): void {
    sheetMonthsEl.querySelectorAll<HTMLElement>(".fpdp-cell[data-key]").forEach((cell) => {
      const key = cell.dataset.key as string;
      const chosen = key === pending;
      cell.setAttribute("aria-selected", String(chosen));
      cell.querySelector(".fpdp-day")?.classList.toggle("is-selected", chosen);
    });
    if (pending) setRoving(pending, sheetMonthsEl);
  }

  function updateConfirm(): void {
    if (pending) {
      confirmBtn.disabled = loading;
      confirmBtn.textContent = `Show times for ${formatKey(pending, "medium", locale)}`;
    } else {
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Show times";
    }
  }

  function onCellClick(key: string, sheetMode: boolean): void {
    if (loading || !available(key)) return;
    if (sheetMode) {
      pending = key;
      focusKey = key;
      applySheetSelection();
      updateConfirm();
      announceSelected(key);
      return;
    }
    commit(key);
  }

  function commit(key: string): void {
    value = key;
    pending = key;
    focusKey = key;
    msg = null;
    renderMsg();
    input.value = displayValue();
    renderPresets();
    closePopover(false);
    if (sheetOpen) closeSheet(false);
    options.onSelect(key);
    input.focus();
    announceSelected(key);
  }

  function applyPreset(id: PresetId): void {
    if (loading) return;
    if (id === "pick") {
      focusKey = initialFocusKey();
      renderPopMonths();
      focusCell(focusKey, monthsEl);
      return;
    }
    const res = resolvePreset(id, todayKey, counts, maxKey);
    if (!res) {
      if (id === "next-available") {
        msg = { text: "No open days are left in the booking window." };
        renderMsg();
        announce(msg.text);
      }
      return;
    }
    if (res.available) {
      commit(res.key);
      return;
    }
    const next = findNextAvailable(res.key < todayKey ? todayKey : res.key, counts, maxKey);
    msg = next
      ? { text: `That day has no openings. Next open day: ${formatKey(next, "short", locale)}.`, jump: next }
      : { text: "That day has no openings." };
    view = monthOfKey(res.key < todayKey ? todayKey : res.key);
    focusKey = res.key < todayKey ? todayKey : res.key;
    renderMsg();
    renderPresets();
    renderPopMonths();
    options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
    announce(msg.text);
  }

  function confirmTyped(): void {
    if (loading) return;
    const raw = input.value.trim();
    if (raw === "" || raw === displayValue()) {
      if (!msg) return;
      msg = null;
      renderMsg();
      return;
    }
    const key = parseTypedDate(raw, todayKey);
    if (!key) {
      msg = { text: 'Enter a date like "Dec 29", "12/29/2026", or "tomorrow".' };
      renderMsg();
      announce(msg.text);
      return;
    }
    if (key >= todayKey && available(key)) {
      commit(key);
      return;
    }
    const next = findNextAvailable(key < todayKey ? todayKey : key, counts, maxKey);
    msg = next
      ? { text: `That day has no openings. Next open day: ${formatKey(next, "short", locale)}.`, jump: next }
      : { text: "That day has no openings." };
    if (popOpen) {
      view = monthOfKey(key);
      focusKey = key;
      renderPopMonths();
      options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
    }
    renderMsg();
    announce(msg.text);
    if (!msg.jump) input.value = raw;
  }

  /* ---------- Keyboard ---------- */
  function onGridKey(event: KeyboardEvent, sheetMode: boolean): void {
    const target = event.target as HTMLElement;
    const dayBtn = target.closest<HTMLButtonElement>(".fpdp-day");
    if (!dayBtn || sheetMode !== sheetMonthsEl.contains(dayBtn)) return;
    const key = dayBtn.dataset.key as string;
    const k = event.key;
    if (k === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (sheetMode) closeSheet(true);
      else closePopover(true);
      return;
    }
    if (k === "Enter" || k === " ") {
      event.preventDefault();
      onCellClick(key, sheetMode);
      return;
    }
    if (k === "Tab") return;
    const next = moveGridFocus(key, k, { shiftKey: event.shiftKey, weekStart });
    if (next === key) return;
    event.preventDefault();
    focusKey = next;
    if (sheetMode) {
      ensureSheetHasMonth(monthOfKey(next));
      applySheetSelection();
      setRoving(next, sheetMonthsEl);
      focusCell(next, sheetMonthsEl, true);
    } else {
      const diff = monthDiff(view, monthOfKey(next));
      if (diff < 0) {
        view = monthOfKey(next);
        renderPopMonths("prev");
        options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
        announceMonths();
      } else if (diff > 1) {
        view = addMonths(monthOfKey(next), -1);
        renderPopMonths("next");
        options.onNeedRange?.(lastKeyOfMonth(addMonths(view, 2)));
        announceMonths();
      } else {
        setRoving(next, monthsEl);
      }
      focusCell(next, monthsEl);
    }
  }

  input.addEventListener("click", () => {
    if (isMobile()) openSheet();
    else if (!popOpen) openPopover(false);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (isMobile()) openSheet();
      else confirmTyped();
    } else if (event.key === "Escape") {
      if (popOpen) {
        event.preventDefault();
        closePopover(true);
        input.value = displayValue();
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (isMobile()) openSheet();
      else openPopover(true);
    }
  });
  input.addEventListener("input", () => {
    if (msg) {
      msg = null;
      renderMsg();
    }
  });
  input.addEventListener("blur", () => {
    if (!msg) input.value = displayValue();
  });

  document.addEventListener("pointerdown", (event) => {
    if (popOpen && !root.contains(event.target as Node)) closePopover(false);
  });

  /* ---------- Mobile sheet ---------- */
  function sheetCap(): MonthRef {
    // The sheet always renders at least six months; days outside availability stay disabled.
    return addMonths(monthOfKey(todayKey), 24);
  }

  function canExtendSheet(): boolean {
    return sheetRendered <= monthDiff(sheetStart, sheetCap());
  }

  function renderSheet(reset: boolean): void {
    if (reset) {
      sheetStart = monthOfKey(todayKey);
      sheetRendered = 0;
      sheetMonthsEl.textContent = "";
      wdRow.textContent = "";
      for (const label of weekdayLabels(weekStart, locale, "narrow")) wdRow.append(h("span", "fpdp-wd", label));
    }
    const capCount = Math.max(1, monthDiff(sheetStart, sheetCap()) + 1);
    const target = Math.min(sheetMonths, capCount);
    while (sheetRendered < target) {
      const m = addMonths(sheetStart, sheetRendered);
      sheetMonthsEl.append(monthSection(buildMonthGrid(m.year, m.month, weekStart), true));
      sheetRendered += 1;
    }
    options.onNeedRange?.(lastKeyOfMonth(addMonths(sheetStart, sheetRendered)));
  }

  function ensureSheetHasMonth(m: MonthRef): void {
    const need = monthDiff(sheetStart, m) + 1;
    if (need > sheetRendered) {
      sheetMonths = need;
      renderSheet(false);
    }
  }

  function openSheet(): void {
    if (sheetOpen) return;
    closePopover(false);
    sheetOpen = true;
    pending = value;
    msg = null;
    renderMsg();
    pillDate.textContent = formatKey(todayKey, "short", locale);
    sheetMonths = 6;
    renderSheet(true);
    applySheetSelection();
    updateConfirm();
    sheet.hidden = false;
    sheetScroll.scrollTop = 0;
    document.documentElement.classList.add("fpdp-lock");
    announceMonths();
    window.requestAnimationFrame(() => {
      const sel = pending ? sheetMonthsEl.querySelector<HTMLButtonElement>(`.fpdp-day[data-key="${pending}"]`) : null;
      if (sel) {
        sel.focus({ preventScroll: true });
        sel.scrollIntoView({ block: "center" });
      } else {
        closeBtn.focus();
      }
    });
  }

  function closeSheet(returnFocus: boolean): void {
    if (!sheetOpen) return;
    sheetOpen = false;
    sheet.hidden = true;
    document.documentElement.classList.remove("fpdp-lock");
    pending = value;
    if (returnFocus) input.focus();
  }

  closeBtn.addEventListener("click", () => closeSheet(true));
  clearBtn.addEventListener("click", () => {
    pending = null;
    value = null;
    focusKey = todayKey;
    input.value = "";
    msg = null;
    renderMsg();
    applySheetSelection();
    updateConfirm();
    announce("Date cleared.");
    options.onSelect(null);
  });
  confirmBtn.addEventListener("click", () => {
    if (!pending) return;
    commit(pending);
  });
  todayPill.addEventListener("click", () => {
    ensureSheetHasMonth(monthOfKey(todayKey));
    if (available(todayKey)) {
      pending = todayKey;
      focusKey = todayKey;
      applySheetSelection();
      updateConfirm();
      announceSelected(todayKey);
    }
    const el = sheetMonthsEl.querySelector<HTMLButtonElement>(`.fpdp-day[data-key="${todayKey}"]`);
    el?.scrollIntoView({ block: "center" });
  });
  sheetScroll.addEventListener("scroll", () => {
    if (sheetScroll.scrollTop + sheetScroll.clientHeight >= sheetScroll.scrollHeight - 360 && canExtendSheet()) {
      const before = sheetRendered;
      sheetMonths = sheetRendered + 6;
      renderSheet(false);
      if (sheetRendered > before) options.onNeedRange?.(lastKeyOfMonth(addMonths(sheetStart, sheetRendered)));
    }
  });
  sheet.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSheet(true);
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = Array.from(
      sheet.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey) {
      if (active === first || !active || !sheet.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const onMq = (): void => {
    input.readOnly = isMobile();
    if (isMobile() && popOpen) closePopover(false);
    if (!isMobile() && sheetOpen) closeSheet(false);
  };
  mobileMq.addEventListener("change", onMq);

  /* ---------- Public handle ---------- */
  let wasLoading = loading;
  const api: DatePickerHandle = {
    element: root,
    update(patch) {
      if (patch.counts) counts = patch.counts;
      if (patch.todayKey) todayKey = patch.todayKey;
      if (patch.maxKey !== undefined) maxKey = patch.maxKey;
      if (patch.loading !== undefined) loading = patch.loading;
      if (patch.value !== undefined) {
        value = patch.value;
        if (!sheetOpen) pending = value;
        input.value = displayValue();
      }
      if (value && !available(value) && !loading) {
        // Availability moved (time zone change or a taken slot): clear the chosen day.
        const cleared = value;
        value = null;
        pending = null;
        input.value = "";
        msg = null;
        renderMsg();
        announce("The chosen day no longer has openings.");
        if (popOpen) renderPopMonths();
        if (sheetOpen) {
          applySheetSelection();
          updateConfirm();
        }
        wasLoading = loading;
        if (options.onSelect && cleared) options.onSelect(null);
        return;
      }
      if (popOpen) {
        renderPresets();
        if (loading) renderPopMonths();
        else if (wasLoading || patch.counts) {
          // Re-render after loading, keeping the visible months and focus.
          const hadFocus = pop.contains(document.activeElement);
          renderPopMonths();
          if (hadFocus) focusCell(focusKey, monthsEl);
        }
      }
      if (sheetOpen) {
        if (loading) {
          // keep skeleton, just re-render
          renderSheet(true);
        } else if (wasLoading || patch.counts) {
          const hadFocus = sheetMonthsEl.contains(document.activeElement);
          renderSheet(true);
          applySheetSelection();
          updateConfirm();
          if (hadFocus) focusCell(pending ?? focusKey, sheetMonthsEl, true);
        }
      }
      wasLoading = loading;
      if (!loading && popOpen) updateNoOpen();
    },
    getValue: () => value,
    setValue(key) {
      value = key;
      pending = key;
      msg = null;
      renderMsg();
      input.value = displayValue();
      if (popOpen) {
        renderPresets();
        renderPopMonths();
      }
      if (sheetOpen) {
        applySheetSelection();
        updateConfirm();
      }
    },
    open() {
      if (isMobile()) openSheet();
      else openPopover(false);
    },
    close() {
      closePopover(false);
      closeSheet(false);
    },
    destroy() {
      mobileMq.removeEventListener("change", onMq);
      document.documentElement.classList.remove("fpdp-lock");
      sheet.remove();
      root.remove();
    },
  };

  function updateNoOpen(): void {
    const grids = [view, addMonths(view, 1)];
    const show = !loading && !grids.some((m) => monthHasOpenings(m, counts, todayKey, maxKey));
    noOpen.hidden = !show;
    if (show) showNextBtn.hidden = !findNextAvailable(todayKey, counts, maxKey);
  }

  renderPresets();
  updateConfirm();
  return api;
}
