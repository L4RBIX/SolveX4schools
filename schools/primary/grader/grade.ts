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
  const structure = analyse(json);

  const runs = new Map<string, Observation>();
  for (const scenario of spec.scenarios) {
    // Every scenario gets a "start" mark, which `moved` measures from.
    const withStart: Scenario = { ...scenario, steps: [{ op: "mark", label: "start" }, ...scenario.steps] };
    runs.set(scenario.id, await runScenario(mod, project, withStart));
  }

  const results = evaluateChecks(spec.checks, structure, runs);
  const failed = results.find((r) => !r.passed);
  return { ok: true, passed: !failed, results, firstFailure: failed?.feedback ?? null };
}
