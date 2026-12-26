// Certificate Workload Check: question configuration, pure calculation and formatting.
// The calculation and the option values are ported unchanged from the original tool
// (github.com/jaafarslyman/free-tool, app.js) so the numbers match it exactly.
// Shared by the browser, the Worker, the mock API, emails and tests.

export const WORKLOAD_MONTH_FACTOR = 4.33;
export const WORKLOAD_RATE_DEFAULT = 30;
export const WORKLOAD_RATE_MIN = 15;
export const WORKLOAD_RATE_MAX = 85;

// Version and exact wording of the consent checkbox. Stored with every record.
export const WORKLOAD_CONSENT_VERSION = "workload-consent-2026-12-25";
export const WORKLOAD_CONSENT_TEXT =
  "I agree to receive emails from FlowPoint: this result, and a small number of follow-ups about FlowPoint. I can unsubscribe at any time. Privacy policy.";

// Optional lead token from ?l=TOKEN: letters, digits, dash, underscore, 6 to 32 characters.
export const WORKLOAD_LEAD_TOKEN_RE = /^[A-Za-z0-9_-]{6,32}$/;

export interface WorkloadOption {
  key: string;
  label: string;
  /** Numeric assumption for this option. Only the three numeric questions use it. */
  value?: number;
}

/* Original ranges and assumed midpoints. Kept exactly as the original tool had them. */
export const WORKLOAD_REQUESTS = [
  { key: "lt10", label: "Under 10", value: 5 },
  { key: "r1025", label: "10\u201325", value: 17.5 },
  { key: "r2550", label: "25\u201350", value: 37.5 },
  { key: "gt50", label: "50+", value: 60 },
] as const satisfies readonly WorkloadOption[];

export const WORKLOAD_MINUTES = [
  { key: "m10", label: "Under 10", value: 7 },
  { key: "m1020", label: "10\u201320", value: 15 },
  { key: "m2030", label: "20\u201330", value: 25 },
  { key: "m30", label: "30+", value: 40 },
] as const satisfies readonly WorkloadOption[];

export const WORKLOAD_REDO = [
  { key: "rarely", label: "Rarely", value: 0.1 },
  { key: "sometimes", label: "Sometimes", value: 0.25 },
  { key: "often", label: "Often", value: 0.5 },
] as const satisfies readonly WorkloadOption[];

export const WORKLOAD_HANDLER = [
  { key: "csr", label: "A CSR" },
  { key: "am", label: "An account manager" },
  { key: "producer", label: "A producer" },
  { key: "owner", label: "The owner" },
] as const satisfies readonly WorkloadOption[];

export const WORKLOAD_SYSTEM = [
  { key: "epic", label: "Applied Epic" },
  { key: "hawksoft", label: "HawkSoft" },
  { key: "ezlynx", label: "EZLynx" },
  { key: "nowcerts", label: "NowCerts" },
  { key: "other", label: "Other" },
] as const satisfies readonly WorkloadOption[];

export const WORKLOAD_AGENCY_SIZES = ["1 to 4", "5 to 10", "11 to 25", "26 to 50", "50 or more"] as const;

export const US_STATES = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
] as const;

export const US_STATE_CODES: readonly string[] = US_STATES.map((s) => s.code);

export type WorkloadRequestsKey = (typeof WORKLOAD_REQUESTS)[number]["key"];
export type WorkloadMinutesKey = (typeof WORKLOAD_MINUTES)[number]["key"];
export type WorkloadRedoKey = (typeof WORKLOAD_REDO)[number]["key"];
export type WorkloadHandlerKey = (typeof WORKLOAD_HANDLER)[number]["key"];
export type WorkloadSystemKey = (typeof WORKLOAD_SYSTEM)[number]["key"];
export type WorkloadAgencySize = (typeof WORKLOAD_AGENCY_SIZES)[number];

export interface WorkloadAnswers {
  requests: string;
  minutes: string;
  redo: string;
  handler: string;
  system: string;
}

export interface WorkloadResult {
  requests: number;
  minutes: number;
  redoShare: number;
  baseWeekly: number;
  redoWeekly: number;
  weekly: number;
  monthly: number;
  cost: number;
}

export interface WorkloadNumbers {
  weeklyHours: number;
  monthlyHours: number;
  hourlyRate: number;
  monthlyCost: number;
  requestsPerWeek: number;
  minutesEach: number;
  baseWeeklyHours: number;
  redoWeeklyHours: number;
}

export interface WorkloadInput {
  email: string;
  answers: WorkloadAnswers;
  agency_size: string;
  state: string;
  rate: number;
  consent: true;
  lead_token: string | null;
}

export interface WorkloadRow {
  id: string;
  email: string;
  answers: string;
  agency_size: string;
  state: string;
  lead_token: string | null;
  consent_text_version: string;
  consent_at: number;
  base_weekly_hours: number;
  redo_weekly_hours: number;
  weekly_hours: number;
  monthly_hours: number;
  hourly_rate: number;
  monthly_cost: number;
  created_at: number;
}

export function optionForKey<T extends readonly WorkloadOption[]>(
  options: T,
  key: unknown,
): T[number] | undefined {
  if (typeof key !== "string") return undefined;
  return options.find((o) => o.key === key) as T[number] | undefined;
}

export function optionValue(options: readonly WorkloadOption[], key: unknown): number {
  return optionForKey(options, key)?.value ?? 0;
}

export function optionLabel(options: readonly WorkloadOption[], key: unknown): string {
  return optionForKey(options, key)?.label ?? "";
}

export function isValidOptionKey(options: readonly WorkloadOption[], key: unknown): boolean {
  return optionForKey(options, key) !== undefined;
}

/**
 * The original calculation, unchanged:
 *   base weekly hours = requests x minutes / 60
 *   redo weekly hours = base x redo share (0.1 / 0.25 / 0.5)
 *   weekly hours      = base + redo
 *   monthly hours     = weekly x 4.33
 *   monthly cost      = monthly hours x hourly rate
 * A missing or unknown answer counts as 0, exactly like the original `value()` helper.
 */
export function calculateWorkload(answers: Partial<WorkloadAnswers>, rate: number): WorkloadResult {
  const requests = optionValue(WORKLOAD_REQUESTS, answers.requests);
  const minutes = optionValue(WORKLOAD_MINUTES, answers.minutes);
  const redoShare = optionValue(WORKLOAD_REDO, answers.redo);

  const baseWeekly = (requests * minutes) / 60;
  const redoWeekly = baseWeekly * redoShare;
  const weekly = baseWeekly + redoWeekly;
  const monthly = weekly * WORKLOAD_MONTH_FACTOR;

  return {
    requests,
    minutes,
    redoShare,
    baseWeekly,
    redoWeekly,
    weekly,
    monthly,
    cost: monthly * rate,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** The numbers the original tool stored and sent: 2-decimal hours, whole-dollar monthly cost. */
export function workloadNumbers(result: WorkloadResult, rate: number): WorkloadNumbers {
  return {
    weeklyHours: round2(result.weekly),
    monthlyHours: round2(result.monthly),
    hourlyRate: rate,
    monthlyCost: Math.round(result.cost),
    requestsPerWeek: result.requests,
    minutesEach: result.minutes,
    baseWeeklyHours: round2(result.baseWeekly),
    redoWeeklyHours: round2(result.redoWeekly),
  };
}

/* Display helpers, matching the original screen: whole dollars with a comma, hours to 1 decimal. */
export function formatCost(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function formatHours(n: number): string {
  return n.toFixed(1);
}

export function formatCount(n: number): string {
  return Math.abs(n % 1) < 0.001 ? String(Math.round(n)) : n.toFixed(1);
}

/** Trim a number to at most `digits` decimals without trailing zeros. */
export function trimNumber(n: number, digits = 3): string {
  const fixed = n.toFixed(digits);
  if (fixed.includes(".")) return fixed.replace(/\.?0+$/, "");
  return fixed;
}

export function redoPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function formatRate(rate: number): string {
  return "$" + trimNumber(rate, 2);
}

/**
 * The arithmetic shown on screen and in the email, in the same order as the calculation.
 * Values are trimmed to 3 decimals so the lines can be checked by hand.
 */
export function formulaLines(result: WorkloadResult, rate: number): string[] {
  const base = trimNumber(result.baseWeekly);
  const redo = trimNumber(result.redoWeekly);
  const weekly = trimNumber(result.weekly);
  return [
    `${formatCount(result.requests)} requests × ${formatCount(result.minutes)} min ÷ 60 = ${base} h per week`,
    `Redo ${redoPercent(result.redoShare)}: ${base} × ${trimNumber(result.redoShare, 2)} = ${redo} h per week, added to the base`,
    `${weekly} h per week × ${formatRate(rate)} × ${WORKLOAD_MONTH_FACTOR} = ${formatCost(result.cost)} per month`,
  ];
}
