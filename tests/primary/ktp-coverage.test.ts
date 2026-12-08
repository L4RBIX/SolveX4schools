import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coverage, coverageMarkdown } from "@schools/primary/content/coverage";
import { LESSONS } from "@schools/primary/content/index";
import { KTP_TERM3 } from "@schools/primary/content/ktp";
import { OBJECTIVES } from "@schools/primary/content/objectives";

describe("KTP coverage, third term", () => {
  const rows = coverage();

  it("has a published lesson for every KTP row", () => {
    expect(rows.filter((r) => r.lessons.length === 0).map((r) => `${r.row.grade}:${r.row.ktp[0]}`)).toEqual([]);
  });

  it("has at least one task for every objective of every row", () => {
    expect(rows.filter((r) => r.missing.length > 0).map((r) => `${r.row.grade}:${r.row.ktp[0]} ${r.missing.join(",")}`)).toEqual([]);
  });

  it("dates every lesson as the KTP does", () => {
    expect(rows.filter((r) => !r.dateMatches).map((r) => `${r.row.grade}:${r.row.ktp[0]}`)).toEqual([]);
  });

  it("puts every lesson on a KTP row and every objective in the objective list", () => {
    const rowsAt = new Set(KTP_TERM3.map((r) => `${r.grade}:${r.ktp[0]}`));
    expect(LESSONS.filter((l) => !rowsAt.has(`${l.grade}:${l.ktp[0]}`)).map((l) => l.id)).toEqual([]);
    const codes = new Set(KTP_TERM3.flatMap((r) => r.objectives));
    for (const l of LESSONS) for (const t of l.tasks) expect(OBJECTIVES.has(t.objective) && codes.has(t.objective), `${t.id} ${t.objective}`).toBe(true);
  });

  it("matches docs/primary/KTP_COVERAGE.md — regenerate with npx tsx scripts/primary-ktp-coverage.ts", () => {
    const doc = readFileSync(new URL("../../docs/primary/KTP_COVERAGE.md", import.meta.url), "utf8");
    expect(doc).toBe(coverageMarkdown() + "\n");
  });
});
