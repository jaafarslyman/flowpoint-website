// Media helpers: product screens, Pexels photos, video and the 3D fallback.
import { heroImage, screenImages, type ScreenImage } from "../content/screens.generated.ts";
import { photos, type Photo } from "../content/photos.generated.ts";
import { esc } from "./ui.ts";

export type ScreenKind = ScreenImage["kind"];
export type ScreenFrame = ScreenImage["frame"];
export type PhotoName =
  | "envelope-stamp"
  | "desk-stamps"
  | "hands-typing"
  | "hands-typing-blur"
  | "docs-clipped"
  | "docs-stack"
  | "folders"
  | "paper-trays";

export function screenInfo(kind: ScreenKind, frame: ScreenFrame): ScreenImage {
  const found = screenImages.find((s) => s.kind === kind && s.frame === frame);
  if (!found) throw new Error(`Missing screen ${kind}-${frame}. Run scripts/render-screens.mjs.`);
  return found;
}

export interface PictureOptions {
  sizes?: string;
  className?: string;
  loading?: "lazy" | "eager";
  fetchpriority?: "high" | "low" | "auto";
  alt?: string;
}

/** Rendered desk screen: same pixels at 2x, served as AVIF with a WebP fallback. */
export function screenPicture(kind: ScreenKind, frame: ScreenFrame, opts: PictureOptions = {}): string {
  const info = screenInfo(kind, frame);
  const base = `/media/screens/${kind}-${frame}`;
  const loading = opts.loading ?? "lazy";
  const alt = opts.alt ?? info.alt;
  return `<picture class="screen-pic${opts.className ? " " + opts.className : ""}"><source type="image/avif" srcset="${base}.avif"><img src="${base}.webp" alt="${esc(alt)}" width="${info.width}" height="${info.height}" loading="${loading}" decoding="async"${opts.fetchpriority ? ` fetchpriority="${opts.fetchpriority}"` : ""}${opts.sizes ? ` sizes="${esc(opts.sizes)}"` : ""}></picture>`;
}

/** Home hero: one composited image of the laptop and the phone on the studio sweep. */
export function heroPicture(opts: PictureOptions = {}): string {
  const alt = opts.alt ?? heroImage.alt;
  const base = `/media/screens/${heroImage.name}`;
  return `<picture class="screen-pic hero-pic"><source type="image/avif" srcset="${base}.avif"><img src="${base}.webp" alt="${esc(alt)}" width="${heroImage.width}" height="${heroImage.height}" loading="${opts.loading ?? "eager"}" fetchpriority="${opts.fetchpriority ?? "high"}" decoding="async"></picture>`;
}

function photoInfo(name: PhotoName): Photo {
  const found = photos.find((p) => p.name === name);
  if (!found) throw new Error(`Missing photo ${name}. Run scripts/process-photos.mjs.`);
  return found;
}

/** Pexels photo: 3 widths, AVIF + WebP srcset, explicit dimensions. */
export function photoPicture(name: PhotoName, opts: PictureOptions = {}): string {
  const info = photoInfo(name);
  const widths = info.widths;
  const srcset = (ext: string): string => widths.map((w) => `/media/photos/${name}-${w}.${ext} ${w}w`).join(", ");
  const fallbackW = widths[2] ?? 1440;
  const loading = opts.loading ?? "lazy";
  const alt = opts.alt ?? info.alt;
  return `<picture class="photo-pic${opts.className ? " " + opts.className : ""}"><source type="image/avif" srcset="${srcset("avif")}" sizes="${esc(opts.sizes ?? "100vw")}"><img src="/media/photos/${name}-960.webp" srcset="${srcset("webp")}" sizes="${esc(opts.sizes ?? "100vw")}" alt="${esc(alt)}" width="${fallbackW}" height="${info.heightAt[String(960)] ?? 640}" loading="${loading}" decoding="async"${opts.fetchpriority ? ` fetchpriority="${opts.fetchpriority}"` : ""}></picture>`;
}

/** Full-bleed photo band used as a section divider. */
export function photoBand(name: PhotoName, sizes = "100vw", className = ""): string {
  return `<div class="photo-band${className ? " " + className : ""}" data-photo-band>${photoPicture(name, { sizes, loading: "lazy" })}</div>`;
}

/** Three.js stamp press host: static WebP first, canvas mounts when the chunk loads. */
export function stamp3dBlock(modifier = ""): string {
  // Part 3: the button sits below the scene, outside the paper.
  return `<div class="stamp3d-wrap${modifier ? " " + modifier : ""}">
    <div class="stamp3d" data-stamp3d role="group" aria-label="3D stamp press: an APPROVED stamp comes down on a sample certificate of insurance.">
      <img class="stamp3d-fallback" src="/media/stamp-3d.webp" width="1200" height="800" alt="An APPROVED stamp press coming down on a sample certificate of insurance, with the vermilion APPROVED mark on the bone paper." loading="lazy" decoding="async">
    </div>
    <button class="stamp3d-btn" type="button" data-stamp3d-btn>Press the stamp</button>
  </div>`;
}

export const DEMO_VIDEO = {
  poster: "/media/video/desk-walkthrough-poster.webp",
  webm: "/media/video/desk-walkthrough.webm",
  mp4: "/media/video/desk-walkthrough-1080.mp4",
  mp4Mobile: "/media/video/desk-walkthrough-720.mp4",
  captions: "/media/video/desk-walkthrough.vtt",
  seconds: 24,
  // One timeline for the VTT cues and this transcript, taken from the recorded video:
  // inbox 0:00, draft 0:06, approve 0:13, log 0:16, end 0:20.
  transcript: [
    ["0:00", "A certificate request from Harbor Point Builders arrives in the service inbox."],
    ["0:06", "FlowPoint reads the request and opens a draft reply for Northgate Mechanical, with two numbered sources: the contract passage and the policy limits."],
    ["0:13", "A person, Dana W., reviews the draft and clicks Approve. FlowPoint never sends on its own."],
    ["0:16", "The activity log records the request, the draft, the sources, the approval and who approved it."],
    ["0:20", "End. Every step is on the record. All names, policies and emails are invented sample data."],
  ] as [string, string][],
};
