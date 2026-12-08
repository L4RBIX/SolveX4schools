/**
 * Browser E2E of the primary school: grades 1–5, Russian and Kazakh.
 *
 * Real Chromium against a production build (`node .next/standalone/server.js`)
 * on its own local data. Nothing is mocked: the child signs in with their QR
 * card link, the Scratch editor loads from /scratch, the server's grader
 * worker grades the project, and the teacher's API shows the attempts.
 *
 *   npx tsx scripts/primary-load-seed.ts --data-dir .data/e2e --school e2e-test --grades 1,2,3,4,5 --students 4
 *   cd .next/standalone && NODE_ENV=production PORT=3213 LEARNING_DATA_DIR=$PWD/../../.data/e2e \
 *     SCHOOL_ID=e2e-test EXEC_PROVIDER=none LEARNING_ATTESTATION_SECRET=$(openssl rand -hex 32) node server.js
 *   node scripts/primary-e2e.mjs            # BASE=http://127.0.0.1:3213 by default
 *
 * Per grade and language, a different child:
 *   1. /card#<token> → lands on /primary, in that language, no sideways scroll
 *   2. opens the lesson: its title in that language
 *   3. a choice task: a wrong answer → «Почти!» + the task's own hint; the right one → «Молодец!»
 *   4. the Scratch task: the editor loads; Check on the starter → «Почти!»;
 *      the reference project put into the editor → Check → «Молодец!»
 *   5. the teacher's progress API shows both tasks passed for that child
 *   6. «Выйти» → /primary no longer opens for this browser
 * Local only: refuses a BASE that is not localhost.
 */
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3213";
const DATA = process.env.E2E_DATA ?? ".data/e2e";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error(`Refusing: ${BASE} is not localhost.`);
  process.exit(1);
}

/* What the child reads — the player's own strings (src/components/primary/lesson-player.tsx). */
const UI = {
  check: { ru: "Проверить", kk: "Тексеру" },
  passed: { ru: "Молодец! Задание выполнено.", kk: "Жарайсың! Тапсырма орындалды." },
  tryAgain: { ru: "Почти! Исправь и проверь ещё раз.", kk: "Сәл қалды! Түзетіп, қайта тексер." },
  quarter: { ru: "3 четверть", kk: "3-тоқсан" },
  signOut: { ru: "Выйти", kk: "Шығу" },
};

let failures = 0;
let checks = 0;
const check = (name, ok, detail = "") => {
  checks += 1;
  if (ok) console.log(`  ✓ ${name}`);
  else {
    failures += 1;
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
};

const fixture = JSON.parse(await readFile(`${DATA}/fixture.json`, "utf8"));
const browser = await chromium.launch();

async function teacherSees(classId, session) {
  const res = await fetch(`${BASE}/api/primary/class/${classId}`, { headers: { cookie: `sx_session=${session}` } });
  return res.status === 200 ? res.json() : null;
}

for (const grade of [1, 2, 3, 4, 5]) {
  const task = fixture.tasks[grade];
  const learners = fixture.learners.filter((l) => l.grade === grade);
  const teacher = fixture.teachers.find((t) => t.classId === learners[0].classId);
  for (const [n, locale] of ["ru", "kk"].entries()) {
    console.log(`\n${grade} класс · ${locale} · ${task.lessonId}`);
    const me = learners[n];
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: locale === "kk" ? "kk-KZ" : "ru-RU" });
    await context.addCookies([{ name: "primary_lang", value: locale, url: BASE }]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    try {
      // 1. Card sign-in.
      await page.goto(`${BASE}/card#${me.token}`);
      await page.waitForURL((u) => u.pathname === "/primary", { timeout: 20_000 });
      check("QR card signs in and lands on /primary", true);
      check("token wiped from the address bar", !page.url().includes(me.token));
      const home = await page.textContent("body");
      check(`home page in ${locale}`, home.includes(UI.quarter[locale]), home.slice(0, 120));
      const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth);
      check("no sideways scroll at 1366", overflow <= 0, `${overflow}px`);

      // 2. The lesson.
      await page.goto(`${BASE}/primary/${task.lessonId}`);
      await page.getByRole("heading", { name: task.lessonTitle[locale] }).first().waitFor({ timeout: 15_000 });
      check(`lesson title in ${locale}`, true);

      // 3. Choice task: wrong, then right.
      await page.locator('nav:has(button[aria-current="step"]) button').nth(task.choiceStep - 1).click();
      const wrong = task.options.find((o) => o.id !== task.correct);
      const right = task.options.find((o) => o.id === task.correct);
      await page.locator('[role="radio"]').filter({ has: page.getByText(wrong[locale], { exact: true }) }).click();
      await page.getByRole("button", { name: UI.check[locale], exact: true }).click();
      await page.getByText(UI.tryAgain[locale]).waitFor({ timeout: 10_000 });
      check("wrong choice → «try again»", true);
      check("…with the task's own hint", (await page.textContent("body")).includes(task.hint[locale]));
      await page.locator('[role="radio"]').filter({ has: page.getByText(right[locale], { exact: true }) }).click();
      await page.getByRole("button", { name: UI.check[locale], exact: true }).click();
      await page.getByText(UI.passed[locale]).first().waitFor({ timeout: 10_000 });
      check("right choice → «well done»", true);

      // 4. Scratch task.
      await page.locator('nav:has(button[aria-current="step"]) button').nth(task.scratchStep - 1).click();
      const checkBtn = page.getByRole("button", { name: UI.check[locale], exact: true }).last();
      await page.waitForFunction(
        (label) => [...document.querySelectorAll("button")].some((b) => b.textContent?.trim() === label && !b.disabled),
        UI.check[locale],
        { timeout: 60_000 },
      );
      check("Scratch editor loads and is ready", true);
      await checkBtn.click();
      await page.getByText(UI.tryAgain[locale]).waitFor({ timeout: 20_000 });
      check("Check on the starter → «try again»", true);
      const loaded = await page.evaluate(async (json) => {
        const frame = document.querySelector("iframe");
        const buf = new TextEncoder().encode(json).buffer;
        const done = new Promise((resolve) => {
          const on = (e) => {
            if (e.data?.type === "solvex:loaded" && e.data.requestId === "e2e") {
              removeEventListener("message", on);
              resolve(true);
            }
          };
          addEventListener("message", on);
          setTimeout(() => resolve(false), 15_000);
        });
        frame.contentWindow.postMessage({ type: "solvex:load", sb3: buf, requestId: "e2e" }, location.origin, [buf]);
        return done;
      }, task.reference);
      check("the finished program is in the editor", loaded);
      await page.waitForTimeout(500);
      await checkBtn.click();
      await page.getByText(UI.passed[locale]).first().waitFor({ timeout: 20_000 });
      check("Check on the finished program → «well done»", true);

      // 5. The teacher sees it.
      const view = await teacherSees(teacher.classId, teacher.session);
      check("teacher's progress API answers", view !== null);
      const cell = (taskId) => view?.cells.find((c) => c.userId === me.userId && c.taskId === taskId);
      check("…choice task: passed on the 2nd try", cell(task.choice)?.passed === true && cell(task.choice)?.triesToPass === 2, JSON.stringify(cell(task.choice)));
      check("…Scratch task: passed on the 2nd try", cell(task.scratch)?.passed === true && cell(task.scratch)?.triesToPass === 2, JSON.stringify(cell(task.scratch)));

      // 6. Sign out.
      await page.goto(`${BASE}/primary`);
      await page.getByRole("button", { name: UI.signOut[locale] }).click();
      await page.waitForURL((u) => u.pathname !== "/primary", { timeout: 15_000 });
      const again = await page.goto(`${BASE}/primary`);
      check("after «sign out» /primary is closed to this browser", page.url().includes("/login") || again.status() >= 300 || !(await page.textContent("body")).includes(UI.quarter[locale]), page.url());
      check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    } catch (err) {
      check("flow finished", false, String(err).split("\n")[0]);
      await page.screenshot({ path: `${DATA}/fail-${grade}-${locale}.png` }).catch(() => {});
    }
    await context.close();
  }
}

await browser.close();
console.log(`\n${checks - failures}/${checks} checks passed`);
process.exit(failures ? 1 : 0);
