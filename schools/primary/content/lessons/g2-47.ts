import { LIBRARY_COSTUMES as C, glide, move, sayFor, sprite, wait, whenFlag, type Block } from "../../grader/build-project";
import { choice, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, cat, dog, gift, keepName, seconds } from "./scenes";

/**
 * 2 класс, КТП 47–48, 02.03.2027 — СОР за четверть.
 * ЦО 2.4.2.1–2.4.4.1, all seven. Ten points: eight scored by the platform
 * from the tasks below, two marked by the teacher (opening a saved project
 * from a file, which happens at the class computer, not in the browser).
 *
 * In a СОР the child gets no hints and answers each question once; a Scratch
 * task may be checked again, without the hint.
 */

const WHITE = ["backdrop1", "фон1", "фон 1"];
const GO = ["Я иду к подарку!", "Мен сыйлыққа барамын!"];
const FOUND = ["Нашёл!", "Таптым!"];

/** The child never sees these in a СОР; the teacher does, next to a missed point. */
const F = {
  go: t("Кот не сказал «Я иду к подарку!» в начале.", "Мысық басында «Мен сыйлыққа барамын!» демеді."),
  reach: t("Кот не дошёл до подарка.", "Мысық сыйлыққа жетпеді."),
  found: t("У подарка кот не сказал «Нашёл!».", "Сыйлықтың жанында мысық «Таптым!» демеді."),
  backdrop: t("Фон не выбран.", "Фон таңдалмаған."),
  hero: t("Нет нового героя из библиотеки.", "Кітапханадан жаңа кейіпкер жоқ."),
  talk: t("По флажку никто ничего не говорит.", "Жалауша басылғанда ешкім ештеңе айтпайды."),
  dialogue: t("Нет трёх реплик по очереди (кот, собака, кот) без наложения.", "Кезекпен, бір-бірін баспайтын үш сөз жоқ (мысық, ит, мысық)."),
  fix: t("Кот не остановился у подарка на x: 150.", "Мысық x: 150-дегі сыйлықтың жанында тоқтамады."),
};

const structure = choice(
  "g2-47-structure",
  "2.4.2.1",
  t("Линейный алгоритм", "Сызықтық алгоритм"),
  t("Какой алгоритм линейный?", "Қай алгоритм сызықтық?"),
  [
    ["a", t("Встать → умыться → одеться → позавтракать", "Тұру → жуыну → киіну → таңғы ас ішу")],
    ["b", t("Если идёт дождь — взять зонт, иначе — кепку", "Жаңбыр жауса — қолшатыр алу, әйтпесе — кепка")],
    ["c", t("Пока не прозвенит звонок — читать книгу", "Қоңырау соғылғанша — кітап оқу")],
  ],
  "a",
  t("", ""),
);

const fromWords = order(
  "g2-47-words",
  "2.4.2.2",
  t("Алгоритм из слов", "Сөзден алгоритм"),
  t("Алгоритм: «Кот поздоровался, подождал 1 секунду, прошёл 100 шагов и сказал «Пока!»». Расставь блоки.", "Алгоритм: «Мысық амандасты, 1 секунд күтті, 100 қадам жүрді де, «Сау бол!» деді». Блоктарды ретімен қой."),
  [
    ["hi", t("говорить «Привет!»", "«Сәлем!» айту")],
    ["wait", t("ждать 1 секунду", "1 секунд күту")],
    ["move", t("идти 100 шагов", "100 қадам жүру")],
    ["bye", t("говорить «Пока!»", "«Сау бол!» айту")],
  ],
  t("", ""),
);

const compose = choice(
  "g2-47-compose",
  "2.4.2.3",
  t("Составь алгоритм", "Алгоритм құрастыр"),
  t("Цель: полить цветок. Какой алгоритм правильный?", "Мақсат: гүлді суару. Қай алгоритм дұрыс?"),
  [
    ["a", t("Налить воду в лейку → подойти к цветку → полить", "Суқұйғышқа су құю → гүлге бару → суару")],
    ["b", t("Полить → налить воду в лейку → подойти к цветку", "Суару → суқұйғышқа су құю → гүлге бару")],
    ["c", t("Подойти к цветку → полить → налить воду", "Гүлге бару → суару → су құю")],
  ],
  "a",
  t("", ""),
);

const toGift = (script: Block[]) => ({ backdrops: [C.woods], sprites: [cat(-160, -70, [[whenFlag(), ...script]]), gift(140, -80)] });

const build: ScratchTask = {
  id: "g2-47-build",
  kind: "scratch",
  objective: "2.4.3.1",
  title: t("Кот и подарок", "Мысық және сыйлық"),
  prompt: t(
    "Условие: кот говорит «Я иду к подарку!» 2 секунды, плавно плывёт к подарку (x: 140, y: -80) за 2 секунды и там говорит «Нашёл!».",
    "Шарт: мысық 2 секунд «Мен сыйлыққа барамын!» дейді, 2 секунд ішінде сыйлыққа (x: 140, y: -80) баяу сырғиды да, сол жерде «Таптым!» дейді.",
  ),
  starter: toGift([]),
  reference: toGift([sayFor("Я иду к подарку!", 2), glide(2, 140, -80), sayFor("Нашёл!", 2)]),
  wrong: [
    { project: toGift([glide(2, 140, -80), sayFor("Нашёл!", 2)]), feedback: F.go.ru },
    { project: toGift([sayFor("Я иду к подарку!", 2), glide(2, 60, -80), sayFor("Нашёл!", 2)]), feedback: F.reach.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(7) }] }],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "run", sprite: "Кот", text: GO, where: { x: { max: -150 } }, feedback: F.go },
    { kind: "reached", scenario: "run", sprite: "Кот", x: 140, y: -80, radius: 25, feedback: F.reach },
    { kind: "said", scenario: "run", sprite: "Кот", text: FOUND, where: { x: { min: 115 } }, feedback: F.found },
  ],
};

const project: ScratchTask = {
  id: "g2-47-project",
  kind: "scratch",
  objective: "2.4.3.2",
  title: t("Мой проект", "Менің жобам"),
  prompt: t(
    "Создай проект: выбери фон, добавь героя из библиотеки (не кота) и сделай, чтобы он что-нибудь сказал по флажку. Потом сохрани проект на компьютер кнопкой «💾».",
    "Жоба құр: фон таңда, кітапханадан кейіпкер қос (мысық емес) және жалауша басылғанда ол бірдеңе айтсын. Содан кейін жобаны «💾» түймесімен компьютерге сақта.",
  ),
  starter: { sprites: [cat(-120, -60)] },
  reference: {
    backdrops: [C.blueSky],
    sprites: [cat(-120, -60), sprite("Penguin 2", { x: 100, y: -60, costumes: [C.penguin] }, [[whenFlag(), sayFor("Привет!", 2)]])],
  },
  wrong: [
    { project: { sprites: [cat(-120, -60), sprite("Penguin 2", { x: 100, costumes: [C.penguin] }, [[whenFlag(), sayFor("Привет!", 2)]])] }, feedback: F.backdrop.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]])] }, feedback: F.hero.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    { kind: "backdrop", scenario: "run", name: WHITE, not: true, feedback: F.backdrop },
    { kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.hero },
    { kind: "said", scenario: "run", text: [], match: "any", feedback: F.talk },
  ],
};

const talk = (catScript: Block[], dogScript: Block[]) => ({
  sprites: [cat(-120, -60, [[whenFlag(), ...catScript]]), dog(120, -60, [[whenFlag(), ...dogScript]])],
});

const dialogue: ScratchTask = {
  id: "g2-47-dialogue",
  kind: "scratch",
  objective: "2.4.3.3",
  title: t("Разговор", "Әңгіме"),
  prompt: t(
    "Сделай диалог из трёх реплик: кот, потом собака, потом снова кот. Слова придумай сам. Никто никого не перебивает.",
    "Үш сөзден тұратын диалог жаса: мысық, содан кейін ит, содан кейін қайтадан мысық. Сөздерді өзің ойлап тап. Ешкім ешкімнің сөзін бөлмейді.",
  ),
  starter: talk([], []),
  reference: talk([sayFor("Привет!", 2), wait(2), sayFor("Пойдём гулять?", 2)], [wait(2), sayFor("Привет, кот!", 2)]),
  wrong: [{ project: talk([sayFor("Привет!", 2), sayFor("Пойдём гулять?", 2)], [sayFor("Привет, кот!", 2)]), feedback: F.dialogue.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(7) }] }],
  checks: [
    keepName("Кот"),
    keepName("Собака"),
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Кот" }, { sprite: "Собака" }, { sprite: "Кот" }], minGap: 45, feedback: F.dialogue },
  ],
};

const fixScene = (script: Block[]) => ({ sprites: [cat(-150, -60, [[whenFlag(), ...script]]), gift(150, -70)] });

const fix: ScratchTask = {
  id: "g2-47-fix",
  kind: "scratch",
  objective: "2.4.4.1",
  title: t("Новое условие", "Жаңа шарт"),
  prompt: t(
    "Раньше подарок лежал на x: 50, и кот шёл 200 шагов. Теперь подарок на x: 150. Проверь программу и исправь её.",
    "Бұрын сыйлық x: 50-де жатты, мысық 200 қадам жүрді. Енді сыйлық x: 150-де. Бағдарламаны тексеріп, түзет.",
  ),
  starter: fixScene([move(200)]),
  reference: fixScene([move(300)]),
  wrong: [{ project: fixScene([move(400)]), feedback: F.fix.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(1) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 125, max: 175 }, feedback: F.fix },
  ],
};

export const g2_47: PrimaryLesson = {
  id: "g2-47",
  grade: 2,
  ktp: [47, 48],
  date: "2027-03-02",
  kind: "sor",
  icon: "📝",
  title: t("СОР: алгоритмы и программирование", "БЖБ: алгоритмдер және бағдарламалау"),
  objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"],
  status: "published",
  sor: {
    number: null,
    section: t("Алгоритмы. Программирование. Тестирование", "Алгоритмдер. Бағдарламалау. Тестілеу"),
    criteria: [
      {
        objective: "2.4.2.1",
        criterion: t("Определяет линейный алгоритм", "Сызықтық алгоритмді анықтайды"),
        descriptors: [{ id: "d1", text: t("выбирает линейный алгоритм среди других", "басқалардың ішінен сызықтық алгоритмді таңдайды"), points: 1, task: "g2-47-structure" }],
      },
      {
        objective: "2.4.2.2",
        criterion: t("Реализует алгоритм, заданный словами", "Сөзбен берілген алгоритмді іске асырады"),
        descriptors: [{ id: "d2", text: t("располагает команды в порядке словесного описания", "командаларды сөзбен сипаттау ретімен орналастырады"), points: 1, task: "g2-47-words" }],
      },
      {
        objective: "2.4.2.3",
        criterion: t("Составляет линейный алгоритм для решения задачи", "Есепті шешу үшін сызықтық алгоритм құрастырады"),
        descriptors: [{ id: "d3", text: t("выбирает последовательность шагов, ведущую к цели", "мақсатқа жеткізетін қадамдар тізбегін таңдайды"), points: 1, task: "g2-47-compose" }],
      },
      {
        objective: "2.4.3.1",
        criterion: t("Разрабатывает линейный алгоритм в Scratch по условию", "Шарт бойынша Scratch-та сызықтық алгоритм әзірлейді"),
        descriptors: [{ id: "d4", text: t("составляет программу, выполняющую все шаги условия по порядку", "шарттың барлық қадамдарын ретімен орындайтын бағдарлама құрастырады"), points: 2, task: "g2-47-build" }],
      },
      {
        objective: "2.4.3.2",
        criterion: t("Создаёт, сохраняет и открывает проект", "Жобаны құрады, сақтайды және ашады"),
        descriptors: [
          { id: "d5", text: t("создаёт проект с фоном, героем и программой", "фоны, кейіпкері және бағдарламасы бар жоба құрады"), points: 1, task: "g2-47-project" },
          { id: "d6", text: t("сохраняет проект в файл и открывает его снова (отмечает учитель)", "жобаны файлға сақтап, қайта ашады (мұғалім белгілейді)"), points: 1 },
        ],
      },
      {
        objective: "2.4.3.3",
        criterion: t("Организует диалог персонажей", "Кейіпкерлердің диалогын ұйымдастырады"),
        descriptors: [{ id: "d7", text: t("реплики героев идут по очереди, без наложения", "кейіпкерлердің сөздері кезекпен, бір-бірін баспай айтылады"), points: 2, task: "g2-47-dialogue" }],
      },
      {
        objective: "2.4.4.1",
        criterion: t("Проверяет и исправляет алгоритм при изменении условия", "Шарт өзгергенде алгоритмді тексеріп, түзетеді"),
        descriptors: [{ id: "d8", text: t("находит и исправляет параметр под новое условие", "жаңа шартқа сай параметрді тауып, түзетеді"), points: 1, task: "g2-47-fix" }],
      },
    ],
  },
  tasks: [structure, fromWords, compose, build, project, dialogue, fix],
};
