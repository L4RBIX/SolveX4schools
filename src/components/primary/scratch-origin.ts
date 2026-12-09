/**
 * Where the Scratch editor and its asset library are served.
 *
 * By default, this site (`/scratch/…` in `public/`). In production they sit on
 * a static host of their own (`NEXT_PUBLIC_SCRATCH_ORIGIN`, e.g. a Cloudflare
 * Pages project): at ~160 MB they do not fit a Vercel Hobby upload (100 MB),
 * and nothing about them needs the app's server. The path under the origin is
 * the same `/scratch/…` either way, so one build of the editor serves both.
 *
 * `NEXT_PUBLIC_` on purpose: it is a public URL, inlined into the client bundle
 * at build time. Change it, rebuild.
 */
function configured(): string {
  const raw = (process.env.NEXT_PUBLIC_SCRATCH_ORIGIN ?? "").trim();
  if (!raw) return "";
  try {
    // An origin only: a stray path or trailing slash would break the
    // postMessage origin check, which compares origins exactly.
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

const ORIGIN = configured();

/** URL of a file of the editor build, e.g. `scratchUrl("library/abc.svg")`. */
export const scratchUrl = (path: string) => `${ORIGIN}/scratch/${path}`;

/** The editor frame's origin, for postMessage. Browser only. */
export const scratchOrigin = () => ORIGIN || window.location.origin;
