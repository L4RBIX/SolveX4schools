/**
 * A copy of the learner's Scratch project in this browser, so a dropped
 * school Wi-Fi does not lose a lesson's work.
 *
 * - Every autosave writes the copy first, marked `dirty`, then PUTs it; a
 *   successful PUT clears the mark. While anything is dirty the player retries
 *   every 10 s and on the browser's `online` event.
 * - On opening a task, a dirty copy wins over the server (it is newer by
 *   construction: it was never synced). A clean copy is used only when the
 *   server cannot be reached.
 *
 * Keys are scoped by an opaque per-learner value from the server (a hash of
 * the user id, never the id or the name), so the next child on a shared
 * computer never opens someone else's copy. Clean copies of a learner are
 * removed when they sign out; dirty ones stay until they sync.
 *
 * Every storage call is wrapped: private windows and full or blocked storage
 * simply mean no backup, never a broken lesson.
 */

const PREFIX = "s4s:proj:";
const key = (scope: string, taskId: string) => `${PREFIX}${scope}:${taskId}`;

interface Entry {
  at: number;
  dirty: boolean;
  b64: string;
}

function toB64(bytes: ArrayBuffer): string {
  const u8 = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromB64(b64: string): ArrayBuffer {
  const s = atob(b64);
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8.buffer;
}

export function readBackup(scope: string, taskId: string): { bytes: ArrayBuffer; dirty: boolean; at: number } | null {
  try {
    const raw = window.localStorage.getItem(key(scope, taskId));
    if (!raw) return null;
    const e = JSON.parse(raw) as Entry;
    return { bytes: fromB64(e.b64), dirty: e.dirty, at: e.at };
  } catch {
    return null;
  }
}

export function writeBackup(scope: string, taskId: string, bytes: ArrayBuffer, dirty: boolean): boolean {
  try {
    const entry: Entry = { at: Date.now(), dirty, b64: toB64(bytes) };
    window.localStorage.setItem(key(scope, taskId), JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function markSynced(scope: string, taskId: string) {
  try {
    const raw = window.localStorage.getItem(key(scope, taskId));
    if (!raw) return;
    const e = JSON.parse(raw) as Entry;
    window.localStorage.setItem(key(scope, taskId), JSON.stringify({ ...e, dirty: false }));
  } catch {
    /* no storage: nothing to mark */
  }
}

/** On sign-out: drop this learner's synced copies; keep unsynced work. */
export function forgetSynced(scope: string) {
  try {
    const drop: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k?.startsWith(`${PREFIX}${scope}:`)) continue;
      const e = JSON.parse(window.localStorage.getItem(k) ?? "{}") as Partial<Entry>;
      if (!e.dirty) drop.push(k);
    }
    for (const k of drop) window.localStorage.removeItem(k);
  } catch {
    /* nothing to forget */
  }
}
