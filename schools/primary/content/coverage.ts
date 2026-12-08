import { LESSONS } from "./index";
import { KTP_TERM3, type KtpRow } from "./ktp";
import type { Grade, PrimaryLesson } from "./types";

/**
 * KTP coverage: for every third-term KTP row, the lessons that serve it and
 * the objectives they produce evidence for. "Evidence" means a task names the
 * objective; a lesson merely listing it in its header does not count.
 *
 * docs/primary/KTP_COVERAGE.md is `coverageMarkdown()` written out, and a test
 * fails when the two disagree, so the table cannot go stale.
 */

export interface RowCoverage {
  row: KtpRow;
  lessons: PrimaryLesson[];
  /** The KTP's objectives, or — where the KTP cell is blank — the lessons'. */
  expected: string[];
  /** Objective → number of tasks for it, and how many of those are Scratch. */
  evidence: Map<string, { tasks: number; scratch: number }>;
  missing: string[];
  dateMatches: boolean;
}

function evidenceOf(lessons: PrimaryLesson[]) {
  const map = new Map<string, { tasks: number; scratch: number }>();
  for (const lesson of lessons) {
    for (const task of lesson.tasks) {
      if (task.kind === "learn") continue;
      const e = map.get(task.objective) ?? { tasks: 0, scratch: 0 };
      e.tasks++;
      if (task.kind === "scratch") e.scratch++;
      map.set(task.objective, e);
    }
  }
  return map;
}

export function coverage(): RowCoverage[] {
  return KTP_TERM3.map((row) => {
    const lessons = LESSONS.filter((l) => l.grade === row.grade && l.ktp[0] === row.ktp[0] && l.status === "published");
    const evidence = evidenceOf(lessons);
    const expected = row.objectives.length > 0 ? row.objectives : [...new Set(lessons.flatMap((l) => l.objectives))];
    return {
      row,
      lessons,
      expected,
      evidence,
      missing: expected.filter((o) => !evidence.has(o)),
      dateMatches: lessons.length > 0 && lessons.every((l) => l.date === row.date),
    };
  });
}

const kindLabel = (l: PrimaryLesson) =>
  l.kind === "mock" ? (l.prep?.for === "soch" ? "тренировка к СОЧ" : `тренировка к СОР ${l.prep?.number ?? ""}`.trim()) : l.kind === "review" ? "повторение" : "урок";
const ddmm = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

/**
 * The KTP rows as the teacher room's «Соответствие КТП» tab shows them: plain
 * data for a client component, Russian lesson titles (the room is Russian).
 */
export interface KtpView {
  /** The school year, 1–5 — not a mark. */
  grade: number;
  ktp: [number, number];
  date: string;
  label: string;
  expected: string[];
  lessons: { id: string; title: string; date: string; kind: string }[];
  evidence: Record<string, { tasks: number; scratch: number }>;
  missing: string[];
  dateMatches: boolean;
}

export function ktpView(): KtpView[] {
  return coverage().map((c) => ({
    ...c.row,
    expected: c.expected,
    lessons: c.lessons.map((l) => ({ id: l.id, title: l.title.ru, date: l.date, kind: l.kind ?? "lesson" })),
    evidence: Object.fromEntries(c.evidence),
    missing: c.missing,
    dateMatches: c.dateMatches,
  }));
}

export function coverageMarkdown(): string {
  const rows = coverage();
  const out: string[] = [];
  out.push("# Покрытие КТП: третья четверть, 1–5 классы");
  out.push("");
  out.push("Сгенерировано из `schools/primary/content/ktp.ts` (строки КТП школы) и уроков курса");
  out.push("функцией `coverageMarkdown()`. Не правьте вручную: тест `tests/primary/ktp-coverage.test.ts`");
  out.push("сравнивает этот файл с кодом. Обновить: `npx tsx scripts/primary-ktp-coverage.ts`.");
  out.push("");
  out.push("**ЦО считается покрытым**, только если ему посвящено хотя бы одно задание (вопрос, сопоставление,");
  out.push("порядок или задание в Scratch с автопроверкой). Упоминание в заголовке урока не считается.");
  out.push("Объяснительные карточки («learn») в подсчёт не входят.");
  out.push("");
  out.push("**СОР и СОЧ курс не проводит.** Строки КТП с СОР/СОЧ закрыты тренировочными заданиями");
  out.push("с подсказками и повторными попытками, без отметок. Официальное оценивание остаётся за школой.");
  out.push("");
  out.push("Первая, вторая и четвёртая четверти в курс не входят и здесь не перечислены.");
  out.push("");

  out.push("## Итог");
  out.push("");
  out.push("| Класс | Строк КТП | Закрыто полностью | ЦО четверти | ЦО с заданиями | ЦО с заданием в Scratch | Заданий всего | Из них Scratch | Даты совпадают |");
  out.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const grade of [1, 2, 3, 4, 5] as Grade[]) {
    const g = rows.filter((r) => r.row.grade === grade);
    const all = new Set(g.flatMap((r) => r.expected));
    const lessons = [...new Set(g.flatMap((r) => r.lessons))];
    const ev = evidenceOf(lessons);
    const tasks = [...ev.values()].reduce((n, e) => n + e.tasks, 0);
    const scratch = [...ev.values()].reduce((n, e) => n + e.scratch, 0);
    const withScratch = [...all].filter((o) => (ev.get(o)?.scratch ?? 0) > 0).length;
    out.push(
      `| ${grade} | ${g.length} | ${g.filter((r) => r.lessons.length > 0 && r.missing.length === 0).length} | ${all.size} | ${[...all].filter((o) => ev.has(o)).length} | ${withScratch} | ${tasks} | ${scratch} | ${g.filter((r) => r.dateMatches).length}/${g.length} |`,
    );
  }
  out.push("");

  for (const grade of [1, 2, 3, 4, 5] as Grade[]) {
    out.push(`## ${grade} класс`);
    out.push("");
    out.push("| КТП | Дата | Пометка в КТП | ЦО (заданий / из них Scratch) | Урок курса | Статус |");
    out.push("| --- | --- | --- | --- | --- | --- |");
    for (const r of rows.filter((x) => x.row.grade === grade)) {
      const objs = r.expected
        .map((o) => {
          const e = r.evidence.get(o);
          return e ? `${o} (${e.tasks}/${e.scratch})` : `**${o} — нет заданий**`;
        })
        .join("<br>");
      const note = r.row.objectives.length === 0 ? "<br>_ЦО в КТП не указаны, взяты из урока_" : "";
      const lessons = r.lessons.map((l) => `\`${l.id}\` ${kindLabel(l)}`).join("<br>") || "—";
      const status =
        r.lessons.length === 0 ? "**нет урока**" : r.missing.length > 0 ? `**не хватает ${r.missing.length} ЦО**` : !r.dateMatches ? "**дата расходится**" : "покрыто";
      out.push(`| ${r.row.ktp[0]}–${r.row.ktp[1]} | ${ddmm(r.row.date)} | ${r.row.label || "—"} | ${objs}${note} | ${lessons} | ${status} |`);
    }
    out.push("");
  }
  return out.join("\n");
}
