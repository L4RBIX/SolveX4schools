import { beforeEach, describe, expect, it } from "vitest";
import { forgetSynced, markSynced, readBackup, writeBackup } from "../../src/components/primary/project-backup";

/** The browser copy of a learner's project that survives a dropped connection. */

class MemoryStorage {
  private m = new Map<string, string>();
  quota = Infinity;
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (v.length > this.quota) throw new DOMException("full", "QuotaExceededError");
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

let storage: MemoryStorage;
beforeEach(() => {
  storage = new MemoryStorage();
  (globalThis as { window?: unknown }).window = { localStorage: storage };
});

const bytes = (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => (i * 7) % 256)).buffer;

describe("project backup", () => {
  it("round-trips bytes exactly, including large projects", () => {
    const big = bytes(200_000);
    expect(writeBackup("aaaa", "t1", big, true)).toBe(true);
    const r = readBackup("aaaa", "t1")!;
    expect(r.dirty).toBe(true);
    expect(new Uint8Array(r.bytes)).toEqual(new Uint8Array(big));
  });

  it("is scoped per learner: the next child on the computer sees nothing", () => {
    writeBackup("child-a", "t1", bytes(10), true);
    expect(readBackup("child-b", "t1")).toBeNull();
  });

  it("a synced copy is forgotten at sign-out; unsynced work is kept until it syncs", () => {
    writeBackup("s", "t1", bytes(10), true);
    writeBackup("s", "t2", bytes(10), true);
    writeBackup("other", "t1", bytes(10), false);
    markSynced("s", "t1");
    forgetSynced("s");
    expect(readBackup("s", "t1")).toBeNull();
    expect(readBackup("s", "t2")?.dirty).toBe(true);
    expect(readBackup("other", "t1")).not.toBeNull();
  });

  it("full or missing storage means no backup, never an exception", () => {
    storage.quota = 10;
    expect(writeBackup("s", "t", bytes(1000), true)).toBe(false);
    (globalThis as { window?: unknown }).window = {};
    expect(readBackup("s", "t")).toBeNull();
    expect(writeBackup("s", "t", bytes(1), true)).toBe(false);
    expect(() => markSynced("s", "t")).not.toThrow();
    expect(() => forgetSynced("s")).not.toThrow();
  });
});
