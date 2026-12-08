import { HeadlessRenderer } from "./headless-renderer";
import { evaluateChecks, type Check, type CheckResult, type Localized } from "./checks";
import { runScenario, type VmModule } from "./run";
import { analyse, type ProjectJson } from "./static";
import type { Observation, Scenario } from "./types";

/**
 * Grade one project against one task's spec. Pure apart from the clock: the
 * same project and spec always give the same result.
 *
 * Runs in the grader worker in production and in-process in tests; it must
 * never run inside a request handler (see `clock.ts`).
 */

export interface GradingSpec {
  scenarios: Scenario[];
  checks: Check[];
  /**
   * Other names a sprite the child creates may have: "name your hero Дракон"
   * is answered with «Айдаһар» in the Kazakh editor. Checks and scenarios use
   * the key; a sprite named any of its aliases (when none is named the key
   * itself) is graded as if it had the key's name.
   */
  aliases?: Record<string, string[]>;
}

export type GradeResult =
  | {
      ok: true;
      passed: boolean;
      results: CheckResult[];
      /** The one thing to show the learner: the first failed check. */
      firstFailure: Localized | null;
    }
  | {
      ok: false;
      /** The file is not a Scratch 3 project the VM can load. */
      error: "unreadable_project";
      detail: string;
    };

interface LoadedVm {
  runtime: { targets: never[] };
  attachRenderer(renderer: unknown): void;
  loadProject(input: ArrayBuffer | Uint8Array | string): Promise<void>;
  toJSON(): string;
  attachStorage(storage: unknown): void;
}

async function readProject(mod: VmModule, project: Uint8Array | string): Promise<ProjectJson> {
  const vm = new mod.VirtualMachine() as unknown as LoadedVm;
  vm.attachStorage(new mod.ScratchStorage());
  // Without a renderer the VM's own error path for a broken costume throws.
  vm.attachRenderer(new HeadlessRenderer(vm.runtime));
  await vm.loadProject(project);
  return JSON.parse(vm.toJSON()) as ProjectJson;
}

export async function grade(mod: VmModule, project: Uint8Array | string, spec: GradingSpec): Promise<GradeResult> {
  let json: ProjectJson;
  try {
    json = await readProject(mod, project);
  } catch (error) {
    return { ok: false, error: "unreadable_project", detail: String(error instanceof Error ? error.message : error) };
  }
  const found = analyse(json);
  const rename = aliasMap(found.filter((s) => !s.isStage).map((s) => s.name), spec.aliases);
  const actual = new Map([...rename].map(([from, to]) => [to, from]));
  const structure = found.map((s) => (rename.has(s.name) ? { ...s, name: rename.get(s.name)! } : s));

  const runs = new Map<string, Observation>();
  for (const scenario of spec.scenarios) {
    // Every scenario gets a "start" mark, which `moved` measures from.
    const steps = scenario.steps.map((st) => (st.op === "click" && actual.has(st.sprite) ? { ...st, sprite: actual.get(st.sprite)! } : st));
    const withStart: Scenario = { ...scenario, steps: [{ op: "mark", label: "start" }, ...steps] };
    runs.set(scenario.id, renamed(await runScenario(mod, project, withStart), rename));
  }

  const results = evaluateChecks(spec.checks, structure, runs);
  const failed = results.find((r) => !r.passed);
  return { ok: true, passed: !failed, results, firstFailure: failed?.feedback ?? null };
}

/** Actual sprite name → the name the checks use, for sprites named by an alias. */
function aliasMap(names: string[], aliases: GradingSpec["aliases"]): Map<string, string> {
  const map = new Map<string, string>();
  const norm = (s: string) => s.trim().toLowerCase().replace(/ё/g, "е");
  for (const [key, alts] of Object.entries(aliases ?? {})) {
    if (names.includes(key)) continue;
    const hit = names.find((n) => n !== key && [key, ...alts].map(norm).includes(norm(n)));
    if (hit) map.set(hit, key);
  }
  return map;
}

function renamed(run: Observation, rename: Map<string, string>): Observation {
  if (rename.size === 0) return run;
  const name = (n: string) => rename.get(n) ?? n;
  const snap = <T extends { sprites: { name: string }[] }>(s: T): T => ({ ...s, sprites: s.sprites.map((sp) => ({ ...sp, name: name(sp.name) })) });
  return {
    ...run,
    final: snap(run.final),
    snapshots: run.snapshots.map(snap),
    says: run.says.map((s) => ({ ...s, sprite: name(s.sprite) })),
    trace: Object.fromEntries(Object.entries(run.trace).map(([k, v]) => [name(k), v])),
  };
}
