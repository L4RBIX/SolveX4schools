import { it } from "vitest";
import { grade } from "@schools/primary/grader/grade";
import { loadVmModule } from "@schools/primary/grader/vm-module";
import { project } from "@schools/primary/grader/build-project";
import { findTask } from "@schools/primary/content";
import type { ScratchTask } from "@schools/primary/content/types";
import { runScenario } from "@schools/primary/grader/run";

/**
 * An authoring tool, skipped in the suite: prints what a task's program does
 * in the headless stage (speech, final state, a sampled trace) and its grade.
 *   PROBE=g3-37-apple [WHICH=reference|starter|also0…|0|1…] npx vitest run tests/primary/probe.test.ts
 */
it.skipIf(!process.env.PROBE)("probe", async () => {
  const vm = loadVmModule();
  const id = process.env.PROBE!;
  const task = findTask(id)!.task as ScratchTask;
  const which = process.env.WHICH ?? "reference";
  const p = which === "reference" ? task.reference : which === "starter" ? task.starter : which.startsWith("also") ? task.also![Number(which.slice(4))] : task.wrong![Number(which)].project;
  const json = JSON.stringify(project(p));
  for (const sc of task.scenarios) {
    const r = await runScenario(vm, json, { ...sc, steps: [{ op: "mark", label: "start" }, ...sc.steps] });
    const tr = r.trace;
    process.stderr.write("\n" + [sc.id, "says", JSON.stringify(r.says.slice(0, 6)), "final", JSON.stringify(r.final.sprites.map((s) => [s.name, Math.round(s.x), Math.round(s.y), s.size, s.direction]))].join(" "));
    for (const [k, v] of Object.entries(tr)) process.stderr.write("\n" + [k, JSON.stringify(v.filter((_, i) => i % 10 === 0).map(([x, y]) => [Math.round(x), Math.round(y)]))].join(" "));
  }
  process.stderr.write("\n" + [JSON.stringify(await grade(vm, json, { scenarios: task.scenarios, checks: task.checks, aliases: task.aliases }))].join(" "));
});
