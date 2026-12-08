/**
 * What a child's project may be before the grader opens it.
 *
 * The Check route already caps the upload at 10 MB, but an .sb3 is a zip: ten
 * megabytes of deflated zeros is gigabytes once the VM's JSZip inflates it.
 * This reads the zip's central directory — no inflating — and refuses archives
 * that declare more than a school project could plausibly hold.
 *
 * Declared sizes can lie. This is the cheap first gate; the hard stop is the
 * grader worker's heap limit (`pool.ts`), which kills only the worker.
 *
 * A body that is not a zip is project.json text (that is what the editor
 * bridge sends for a task's starter) and is bounded by the upload cap alone.
 */

export const SB3_LIMITS = {
  /** Every file, inflated: real projects with a dozen costumes are 1–5 MB. */
  maxTotalBytes: 50 * 1024 * 1024,
  /** project.json alone. */
  maxProjectJsonBytes: 20 * 1024 * 1024,
  /** project.json plus costumes and sounds. */
  maxEntries: 500,
} as const;

export type Sb3Verdict = { ok: true } | { ok: false; reason: "too_many_files" | "too_big" | "zip64" | "corrupt" };

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;

export function inspectSb3(bytes: Uint8Array): Sb3Verdict {
  if (!(bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04)) {
    return { ok: true };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // The end-of-central-directory record is the last 22 bytes plus a comment of at most 64 KiB.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { ok: false, reason: "corrupt" };

  const entries = view.getUint16(eocd + 10, true);
  const dirOffset = view.getUint32(eocd + 16, true);
  if (entries === 0xffff || dirOffset === 0xffffffff) return { ok: false, reason: "zip64" };
  if (entries > SB3_LIMITS.maxEntries) return { ok: false, reason: "too_many_files" };

  let total = 0;
  let at = dirOffset;
  for (let n = 0; n < entries; n++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== CENTRAL) return { ok: false, reason: "corrupt" };
    const size = view.getUint32(at + 24, true);
    if (size === 0xffffffff) return { ok: false, reason: "zip64" };
    const nameLen = view.getUint16(at + 28, true);
    const extraLen = view.getUint16(at + 30, true);
    const commentLen = view.getUint16(at + 32, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    if (name === "project.json" && size > SB3_LIMITS.maxProjectJsonBytes) return { ok: false, reason: "too_big" };
    total += size;
    if (total > SB3_LIMITS.maxTotalBytes) return { ok: false, reason: "too_big" };
    at += 46 + nameLen + extraLen + commentLen;
  }
  return { ok: true };
}
