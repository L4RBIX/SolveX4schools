import {
  LIBRARY_COSTUMES as C, answer, ask, changeX, forever, gt, ifElse, ifThen, keyPressed, say, sprite, whenFlag, whenKey, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, seconds } from "./scenes";

/**
 * 3 класс, КТП 43–44, 16.02.2027 — СОР1 по разделу «3.3А Алгоритмы в Scratch».
 * The KTP puts СОР1 in the same row as the first robotics lesson; it is its
 * own entry here so the assessment runs without hints and the lesson with them.
 * Ten points: nine scored by the platform, one by the teacher.
 * Feedback strings are for the teacher's view; the child sees none.
 */

const F = {
  branch: t("Нет ветвления «если … то … иначе».", "«егер … онда … әйтпесе» тармақталуы жоқ."),
  weekend: t("На 6 кот не сказал «Выходной!».", "6 енгізгенде мысық «Демалыс!» демеді."),
  study: t("На 3 кот не сказал «Учимся!».", "3 енгізгенде мысық «Оқимыз!» демеді."),
  name: t("Нет спрайта «Шарик».", "«Шарик» спрайты жоқ."),
  size: t("Размер Шарика не 60.", "Шариктің өлшемі 60 емес."),
  right: t("Стрелка вправо не двигает кота вправо.", "Оң жақ көрсеткі мысықты оңға жылжытпайды."),
  left: t("Стрелка влево не двигает кота влево.", "Сол жақ көрсеткі мысықты солға жылжытпайды."),
  wait: t("Без нажатия кот не говорит «Жду…».", "Баспаған кезде мысық «Күтемін…» демейді."),
  jump: t("При нажатом пробеле кот не говорит «Прыг!».", "Бос орын басылғанда мысық «Секір!» демейді."),
  idle: t("Кот говорит «Прыг!», хотя пробел не нажат.", "Бос орын басылмаса да, мысық «Секір!» дейді."),
};

const day = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ask("Какой сегодня день недели (1–7)?"), ...script]])] });

const weekday: ScratchTask = {
  id: "g3-43-sor-day",
  kind: "scratch",
  objective: "3.4.2.3",
  title: t("Выходной или нет", "Демалыс па, жоқ па"),
  prompt: t(
    "Кот спрашивает номер дня недели. Если ответ больше 5 — говорит «Выходной!», иначе — «Учимся!».",
    "Мысық апта күнінің нөмірін сұрайды. Жауап 5-тен үлкен болса — «Демалыс!» дейді, әйтпесе — «Оқимыз!».",
  ),
  starter: day([]),
  reference: day([ifElse(gt(answer(), 5), [say("Выходной!")], [say("Учимся!")])]),
  wrong: [
    { project: day([say("Учимся!")]), feedback: F.branch.ru },
    { project: day([ifThen(gt(answer(), 5), [say("Выходной!")])]), feedback: F.study.ru },
  ],
  scenarios: [
    { id: "sat", answers: [6], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
    { id: "wed", answers: [3], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.branch },
    { kind: "said", scenario: "sat", sprite: "Кот", text: ["Выходной!", "Демалыс!"], feedback: F.weekend },
    { kind: "said", scenario: "wed", sprite: "Кот", text: ["Учимся!", "Оқимыз!"], feedback: F.study },
  ],
};

const sharik = (name: string, props: Partial<SpriteSpec> = {}) => sprite(name, { x: 100, y: -60, size: 60, costumes: [C.dog], ...props });

const hero: ScratchTask = {
  id: "g3-43-sor-hero",
  kind: "scratch",
  objective: "3.4.3.1",
  title: t("Персонаж Шарик", "Шарик кейіпкері"),
  prompt: t("Добавь из библиотеки собаку, назови спрайт «Шарик» и поставь размер 60.", "Кітапханадан ит қос, спрайтты «Шарик» деп ата және өлшемін 60 қой."),
  starter: { sprites: [cat(-120, -60)] },
  reference: { sprites: [cat(-120, -60), sharik("Шарик")] },
  wrong: [
    { project: { sprites: [cat(-120, -60), sharik("Dog2")] }, feedback: F.name.ru },
    { project: { sprites: [cat(-120, -60), sharik("Шарик", { size: 100 })] }, feedback: F.size.ru },
  ],
  aliases: { Шарик: [] },
  scenarios: [{ id: "run", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    { kind: "spriteExists", sprite: "Шарик", feedback: F.name },
    { kind: "position", scenario: "run", sprite: "Шарик", size: { min: 55, max: 65 }, feedback: F.size },
  ],
};

const press = (key: string, id: string) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 3 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: 20 }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 3 }],
});
const drive = (scripts: Block[][]) => ({ sprites: [cat(0, -60, scripts)] });

const keys: ScratchTask = {
  id: "g3-43-sor-keys",
  kind: "scratch",
  objective: "3.4.3.2",
  title: t("Управление стрелками", "Көрсеткілермен басқару"),
  prompt: t("Стрелка вправо — кот идёт вправо, стрелка влево — влево.", "Оң жақ көрсеткі — мысық оңға жүреді, сол жақ көрсеткі — солға."),
  starter: drive([]),
  reference: drive([
    [whenKey("right arrow"), changeX(10)],
    [whenKey("left arrow"), changeX(-10)],
  ]),
  wrong: [{ project: drive([[whenKey("right arrow"), changeX(10)]]), feedback: F.left.ru }],
  scenarios: [press("right arrow", "right"), press("left arrow", "left")],
  checks: [
    keepName("Кот"),
    { kind: "moved", scenario: "right", sprite: "Кот", dx: { min: 1 }, feedback: F.right },
    { kind: "moved", scenario: "left", sprite: "Кот", dx: { max: -1 }, feedback: F.left },
  ],
};

const JUMP = ["Прыг!", "Секір!"];
const WAIT = ["Жду…", "Жду...", "Жду", "Күтемін…", "Күтемін...", "Күтемін"];
const listen = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ...script]])] });

const scenario: ScratchTask = {
  id: "g3-43-sor-space",
  kind: "scratch",
  objective: "3.4.3.3",
  title: t("Ждёт или прыгает", "Күтеді ме, секіре ме"),
  prompt: t(
    "Сценарий: кот всё время проверяет пробел. Если пробел нажат — говорит «Прыг!», иначе — «Жду…».",
    "Сценарий: мысық үнемі бос орынды тексереді. Бос орын басылса — «Секір!» дейді, әйтпесе — «Күтемін…».",
  ),
  starter: listen([]),
  reference: listen([forever([ifElse(keyPressed("space"), [say("Прыг!")], [say("Жду…")])])]),
  wrong: [
    { project: listen([ifElse(keyPressed("space"), [say("Прыг!")], [say("Жду…")])]), feedback: F.jump.ru },
    { project: listen([forever([say("Прыг!")])]), feedback: F.wait.ru },
  ],
  scenarios: [
    { id: "idle", steps: [{ op: "flag" }, { op: "frames", count: 15 }] },
    { id: "press", steps: [{ op: "flag" }, { op: "frames", count: 10 }, { op: "keyDown", key: "space" }, { op: "frames", count: 10 }, { op: "keyUp", key: "space" }, { op: "frames", count: 3 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "idle", sprite: "Кот", text: WAIT, feedback: F.wait },
    { kind: "said", scenario: "idle", sprite: "Кот", text: JUMP, absent: true, feedback: F.idle },
    { kind: "said", scenario: "press", sprite: "Кот", text: JUMP, feedback: F.jump },
  ],
};

export const g3_43_sor: PrimaryLesson = {
  id: "g3-43-sor",
  grade: 3,
  ktp: [43, 44],
  date: "2027-02-16",
  kind: "sor",
  icon: "📝",
  title: t("СОР 1: алгоритмы в Scratch", "1-БЖБ: Scratch-тағы алгоритмдер"),
  objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1"],
  status: "published",
  sor: {
    number: 1,
    section: t("3.3А Алгоритмы в Scratch", "3.3А Scratch-тағы алгоритмдер"),
    criteria: [
      {
        objective: "3.4.2.1",
        criterion: t("Объясняет структуру алгоритма ветвления", "Тармақталу алгоритмінің құрылымын түсіндіреді"),
        descriptors: [{ id: "d1", text: t("определяет, какая часть ветвления выполнится при заданном условии", "берілген шартта тармақталудың қай бөлігі орындалатынын анықтайды"), points: 1, task: "g3-43-sor-which" }],
      },
      {
        objective: "3.4.2.2",
        criterion: t("Приводит примеры ветвления в жизни", "Өмірден тармақталу мысалдарын келтіреді"),
        descriptors: [{ id: "d2", text: t("сопоставляет жизненные условия с действиями", "өмірлік шарттарды әрекеттермен сәйкестендіреді"), points: 1, task: "g3-43-sor-life" }],
      },
      {
        objective: "3.4.2.3",
        criterion: t("Строит алгоритм с ветвлением", "Тармақталуы бар алгоритм құрады"),
        descriptors: [{ id: "d3", text: t("программа выбирает ответ по условию в обоих случаях", "бағдарлама екі жағдайда да шарт бойынша жауап таңдайды"), points: 2, task: "g3-43-sor-day" }],
      },
      {
        objective: "3.4.3.1",
        criterion: t("Создаёт персонажа", "Кейіпкер құрады"),
        descriptors: [{ id: "d4", text: t("добавляет персонажа, задаёт имя и размер", "кейіпкер қосып, аты мен өлшемін береді"), points: 1, task: "g3-43-sor-hero" }],
      },
      {
        objective: "3.4.3.2",
        criterion: t("Организует управление с клавиатуры", "Пернетақтамен басқаруды ұйымдастырады"),
        descriptors: [{ id: "d5", text: t("персонаж двигается в нужную сторону по стрелкам", "кейіпкер көрсеткілер бойынша керекті жаққа жылжиды"), points: 1, task: "g3-43-sor-keys" }],
      },
      {
        objective: "3.4.3.3",
        criterion: t("Разрабатывает сценарий с ветвлением", "Тармақталуы бар сценарий әзірлейді"),
        descriptors: [
          { id: "d6", text: t("сценарий проверяет условие постоянно и выполняет нужную ветку", "сценарий шартты үнемі тексеріп, керекті тармақты орындайды"), points: 2, task: "g3-43-sor-space" },
          { id: "d7", text: t("объясняет свой сценарий словами (отмечает учитель)", "өз сценарийін сөзбен түсіндіреді (мұғалім белгілейді)"), points: 1 },
        ],
      },
      {
        objective: "3.4.4.1",
        criterion: t("Прогнозирует результат выполнения программы", "Бағдарламаның орындалу нәтижесін болжайды"),
        descriptors: [{ id: "d8", text: t("верно предсказывает результат программы с ветвлением", "тармақталуы бар бағдарламаның нәтижесін дұрыс болжайды"), points: 1, task: "g3-43-sor-predict" }],
      },
    ],
  },
  tasks: [
    choice(
      "g3-43-sor-which",
      "3.4.2.1",
      t("Какая ветка?", "Қай тармақ?"),
      t("«Если на улице меньше 0 градусов, то надень шапку, иначе — кепку». Сегодня +5. Что выполнится?", "«Егер далада 0 градустан төмен болса, онда бөрік ки, әйтпесе — кепка». Бүгін +5. Не орындалады?"),
      [
        ["then", t("Надеть шапку", "Бөрік кию")],
        ["else", t("Надеть кепку", "Кепка кию")],
        ["both", t("И то, и другое", "Екеуі де")],
      ],
      "else",
      t("", ""),
    ),
    match(
      "g3-43-sor-life",
      "3.4.2.2",
      t("Условие и действие", "Шарт және әрекет"),
      t("Соедини условие с действием.", "Шартты әрекетпен сәйкестендір."),
      [
        ["bell", t("Если прозвенел звонок", "Егер қоңырау соғылса"), t("иди на урок", "сабаққа бар"), { emoji: "🔔" }],
        ["hungry", t("Если проголодался", "Егер қарның ашса"), t("поешь", "тамақ іш"), { emoji: "🍎" }],
        ["dirty", t("Если руки грязные", "Егер қолың лас болса"), t("вымой их", "оларды жу"), { emoji: "🧼" }],
      ],
      t("", ""),
    ),
    weekday,
    hero,
    keys,
    scenario,
    choice(
      "g3-43-sor-predict",
      "3.4.4.1",
      t("Предскажи", "Болжа"),
      t("Ввели 5. Что скажет кот?", "5 енгізді. Мысық не дейді?"),
      [
        ["weekend", t("«Выходной!»", "«Демалыс!»")],
        ["study", t("«Учимся!»", "«Оқимыз!»")],
        ["none", t("Ничего", "Ештеңе")],
      ],
      "study",
      t("", ""),
      {
        code: t(
          "если <(ответ) > [5]> , то\n  сказать [Выходной!]\nиначе\n  сказать [Учимся!]\nконец",
          "если <(ответ) > [5]> , то\n  сказать [Демалыс!]\nиначе\n  сказать [Оқимыз!]\nконец",
        ),
      },
    ),
  ],
};
