import { LIBRARY_COSTUMES as C, glide, move, sayFor, sprite, wait, whenFlag, type Block } from "../../grader/build-project";
import { choice, order, emoji } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, cat, dog, gift, keepName, seconds } from "./scenes";

/**
 * 2 класс, КТП 47–48, 02.03.2027 — тренировка к СОР (the KTP's СОР row).
 * ЦО 2.4.2.1–2.4.4.1, all seven, one task each, new situations rather than
 * repeats of the lessons. Practice, not the school's СОР: hints, retries and
 * a review at the end that points back to the lesson for each objective.
 */

const WHITE = ["backdrop1", "фон1", "фон 1"];
const GO = ["Я иду к подарку!", "Мен сыйлыққа барамын!"];
const FOUND = ["Нашёл!", "Таптым!"];

const F = {
  go: t("Начни с того, что кот говорит «Я иду к подарку!» 2 секунды — ещё на месте.", "Мысық орнында тұрып, 2 секунд «Мен сыйлыққа барамын!» деуден баста."),
  reach: t("Кот не доплыл до подарка. Проверь числа в блоке «плыть»: x: 140, y: -80.", "Мысық сыйлыққа жетпеді. «Сырғу» блогындағы сандарды тексер: x: 140, y: -80."),
  found: t("У подарка кот говорит «Нашёл!». Этот блок идёт после «плыть».", "Сыйлықтың жанында мысық «Таптым!» дейді. Бұл блок «сырғудан» кейін тұрады."),
  backdrop: t("Выбери фон: кнопка с картинкой справа внизу.", "Фон таңда: оң жақ төмендегі суретті түйме."),
  hero: t("Добавь нового героя из библиотеки — не кота.", "Кітапханадан жаңа кейіпкер қос — мысық емес."),
  talk: t("Пусть кто-нибудь что-нибудь скажет, когда нажмут флажок.", "Жалауша басылғанда біреу бірдеңе айтсын."),
  dialogue: t("Нужно три реплики по очереди: кот, собака, снова кот. Каждый ждёт, пока другой договорит.", "Кезекпен үш сөз керек: мысық, ит, қайтадан мысық. Әрқайсысы екіншісі сөзін аяқтағанша күтеді."),
  fix: t("Подарок теперь на x: 150. Кот стартует с x: -150 — сколько шагов до подарка?", "Сыйлық енді x: 150-де. Мысық x: -150-ден бастайды — сыйлыққа дейін неше қадам?"),
};

const structure = choice(
  "g2-47-structure",
  "2.4.2.1",
  t("Линейный алгоритм", "Сызықтық алгоритм"),
  t("Какой алгоритм линейный?", "Қай алгоритм сызықтық?"),
  [
    ["a", t("Встать → умыться → одеться → позавтракать", "Тұру → жуыну → киіну → таңғы ас ішу"), emoji("🌅")],
    ["b", t("Если идёт дождь — взять зонт, иначе — кепку", "Жаңбыр жауса — қолшатыр алу, әйтпесе — кепка"), emoji("☔")],
    ["c", t("Пока не прозвенит звонок — читать книгу", "Қоңырау соғылғанша — кітап оқу")],
  ],
  "a",
  t("Линейный — шаги идут один за другим, без «если» и без «пока».", "Сызықтық — қадамдар «егер»-сіз және «әзірге»-сіз бірінен соң бірі жүреді."),
);

const fromWords = order(
  "g2-47-words",
  "2.4.2.2",
  t("Алгоритм из слов", "Сөзден алгоритм"),
  t("Алгоритм: «Кот поздоровался, подождал 1 секунду, прошёл 100 шагов и сказал «Пока!»». Расставь блоки.", "Алгоритм: «Мысық амандасты, 1 секунд күтті, 100 қадам жүрді де, «Сау бол!» деді». Блоктарды ретімен қой."),
  [
    ["hi", t("сказать [Привет!]", "сказать [Сәлем!]")],
    ["wait", t("ждать (1) секунд", "ждать (1) секунд")],
    ["move", t("идти (100) шагов", "идти (100) шагов")],
    ["bye", t("сказать [Пока!]", "сказать [Сау бол!]")],
  ],
  t("Читай описание слово за словом: что кот сделал сначала, что потом?", "Сипаттаманы сөзбе-сөз оқы: мысық алдымен не істеді, содан кейін не?"),
  { blocks: true },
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
  t("Можно ли полить, пока в лейке нет воды?", "Суқұйғышта су болмаса, суаруға бола ма?"),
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
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР: алгоритмы и программирование", "БЖБ-ға дайындық: алгоритмдер және бағдарламалау"),
  objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"],
  status: "published",
  prep: { for: "sor", number: null, section: t("Алгоритмы. Программирование. Тестирование", "Алгоритмдер. Бағдарламалау. Тестілеу") },
  tasks: [structure, fromWords, compose, build, project, dialogue, fix],
};
