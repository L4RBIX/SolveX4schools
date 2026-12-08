import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { gradeInWorker, WORKER_OPTIONS, workerPath } from "@schools/primary/grader/pool";
import { inspectSb3, SB3_LIMITS } from "@schools/primary/grader/sb3-limits";
import { sealNetwork } from "@schools/primary/grader/sandbox";
import { join, move, project, repeat, setVar, sprite, variable, whenFlag } from "@schools/primary/grader/build-project";
import type { GradingSpec } from "@schools/primary/grader/grade";

/**
 * What a child's project is NOT allowed to do to the server that grades it:
 * eat its memory, inflate into gigabytes, reach the network, read its secrets.
 */

/** A minimal zip writer; `declare` overrides the uncompressed size written in the central directory. */
function zip(files: { name: string; data: Uint8Array; declare?: number }[]): Uint8Array {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name);
    const body = deflateRawSync(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(f.declare ?? f.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    parts.push(local, name, body);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(body.length, 20);
    c.writeUInt32LE(f.declare ?? f.data.length, 24);
    c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += local.length + name.length + body.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, dir, end]));
}

const fb = (ru: string) => ({ ru, kk: ru });
const walk: GradingSpec = {
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [{ kind: "position", scenario: "run", sprite: "Кот", x: { min: 95, max: 105 }, feedback: fb("Кот не дошёл.") }],
};
const json = (spec: Parameters<typeof project>[0]) => new TextEncoder().encode(JSON.stringify(project(spec)));
const good = json({ sprites: [sprite("Кот", {}, [[whenFlag(), repeat(2, [move(50)])]])] });

describe("inspectSb3: the zip is read before anything inflates it", () => {
  it("lets project.json text and ordinary .sb3 files through", () => {
    expect(inspectSb3(good)).toEqual({ ok: true });
    expect(inspectSb3(zip([{ name: "project.json", data: good }, { name: "a.svg", data: new Uint8Array(2000) }]))).toEqual({ ok: true });
  });

  it("refuses a zip bomb: 60 MB of zeros that deflate to a few kilobytes", () => {
    const bomb = zip([{ name: "project.json", data: new Uint8Array(60 * 1024 * 1024) }]);
    expect(bomb.byteLength).toBeLessThan(200 * 1024);
    expect(inspectSb3(bomb)).toEqual({ ok: false, reason: "too_big" });
  });

  it("adds up every file, not only project.json", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ name: `c${i}.png`, data: new Uint8Array(1), declare: 10 * 1024 * 1024 }));
    expect(inspectSb3(zip([{ name: "project.json", data: good }, ...many]))).toEqual({ ok: false, reason: "too_big" });
  });

  it("refuses thousands of files, ZIP64 and a broken directory", () => {
    const files = Array.from({ length: SB3_LIMITS.maxEntries + 1 }, (_, i) => ({ name: `f${i}`, data: new Uint8Array(1) }));
    expect(inspectSb3(zip(files))).toEqual({ ok: false, reason: "too_many_files" });
    expect(inspectSb3(zip([{ name: "project.json", data: good, declare: 0xffffffff }]))).toEqual({ ok: false, reason: "zip64" });
    const real = zip([{ name: "project.json", data: good }]);
    expect(inspectSb3(real.subarray(0, real.length - 30))).toEqual({ ok: false, reason: "corrupt" });
  });
});

describe("the grader worker", () => {
  it("has a heap ceiling and none of the server's environment", () => {
    expect(WORKER_OPTIONS.resourceLimits.maxOldGenerationSizeMb).toBeLessThanOrEqual(512);
    expect(WORKER_OPTIONS.env).toEqual({});
  });

  it("seals the network before the VM loads", async () => {
    const g: Record<string, unknown> = { fetch: () => "real", XMLHttpRequest: class {}, WebSocket: class {} };
    sealNetwork(g);
    await expect((g.fetch as () => Promise<unknown>)()).rejects.toThrow(/no network/);
    expect(g.XMLHttpRequest).toBeUndefined();
    expect(g.WebSocket).toBeUndefined();
    expect(() => {
      g.fetch = () => "again";
    }).toThrow();
    // …and the built worker is the one that does it (rebuild with scripts/build-scratch-grader.mjs).
    expect(readFileSync(workerPath(), "utf8")).toContain("the Scratch grader has no network");
  });

  it("survives a project that doubles a string until memory runs out, and grades the next child normally", async () => {
    const hog = json({
      variables: { s: "" },
      sprites: [sprite("Кот", {}, [[whenFlag(), setVar("s", "xxxxxxxxxx"), repeat(40, [setVar("s", join(variable("s"), variable("s")))])]])],
    });
    const started = Date.now();
    const result = await gradeInWorker(hog, walk);
    // Either V8 refuses the string inside the VM (a failed grading) or the heap
    // ceiling kills the worker: in both cases an answer, quickly, and no crash here.
    expect(Date.now() - started).toBeLessThan(15_000);
    expect(result.ok === false || result.passed === false).toBe(true);
    expect(await gradeInWorker(good, walk)).toMatchObject({ ok: true, passed: true });
  }, 30_000);
});
