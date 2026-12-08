import { LIBRARY_COSTUMES as C, glide, move, sayFor, sprite, turnLeft, wait, whenFlag, type Block } from "../../grader/build-project";
import { choice, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, apple, cat, dog, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 51–52, 16.03.2027 — СОЧ за 3 четверть.
 * The same seven objectives as the СОР, new tasks: 12 points, ten scored by
 * the platform, two by the teacher (the child explains the structure of their
 * algorithm out loud; opens their own saved file). Feedback strings are for
 * the teacher's view — the child sees none in a СОЧ.
 */

const WHITE = ["backdrop1", "фон1", "фон 1"];

const F = {
  apple: t("Кот не дошёл до яблока.", "Мысық алмаға жетпеді."),
  star: t("После яблока кот не дошёл до звезды.", "Алмадан кейін мысық жұлдызға жетпеді."),
  glide: t("Кот перемещался не плавно — без блока «плыть».", "Мысық баяу жылжымады — «сырғу» блогысыз."),
  backdrop: t("Фон не выбран.", "Фон таңдалмаған."),
  hero: t("Нет второго героя из библиотеки.", "Кітапханадан екінші кейіпкер жоқ."),
  talk: t("Герои не говорят по очереди: нужно минимум две реплики разных героев без наложения.", "Кейіпкерлер кезекпен сөйлемейді: әр түрлі кейіпкерлердің бір-бірін баспайтын кемінде екі сөзі керек."),
  dogFirst: t("Собака не начала разговор первой.", "Ит әңгімені бірінші бастамады."),
  catWaits: t("Кот ответил, не дождавшись собаки.", "Мысық итті күтпей жауап берді."),
  turn: t("Кот не повернулся к звезде над собой.", "Мысық үстіндегі жұлдызға бұрылмады."),
  reach: t("Кот не дошёл до звезды.", "Мысық жұлдызға жетпеді."),
};

const route = (script: Block[]) => ({
  backdrops: [C.woods],
  sprites: [cat(-170, -100, [[whenFlag(), ...script]]), apple(0, 60), star(160, -60)],
});

const path: ScratchTask = {
  id: "g2-51-path",
  kind: "scratch",
  objective: "2.4.3.1",
  title: t("Маршрут", "Бағдар"),
  prompt: t(
    "Условие: кот плавно плывёт к яблоку (x: 0, y: 60), потом к звезде (x: 160, y: -60).",
    "Шарт: мысық алмаға (x: 0, y: 60), содан кейін жұлдызға (x: 160, y: -60) баяу сырғиды.",
  ),
  starter: route([]),
  reference: route([glide(1, 0, 60), glide(1, 160, -60)]),
  wrong: [
    { project: route([glide(1, 160, -60)]), feedback: F.apple.ru },
    { project: route([glide(1, 0, 60)]), feedback: F.star.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: "motion_glidesecstoxy", sprite: "Кот", min: 1, feedback: F.glide },
    { kind: "reached", scenario: "run", sprite: "Кот", x: 0, y: 60, radius: 20, feedback: F.apple },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 140, max: 180 }, y: { min: -80, max: -40 }, feedback: F.star },
  ],
};

const story: ScratchTask = {
  id: "g2-51-story",
  kind: "scratch",
  objective: "2.4.3.2",
  title: t("Мой мини-мультфильм", "Менің шағын мультфильмім"),
  prompt: t(
    "Создай проект: выбери фон, добавь второго героя из библиотеки, и пусть кот и новый герой скажут по реплике по очереди. Сохрани проект на компьютер.",
    "Жоба құр: фон таңда, кітапханадан екінші кейіпкер қос, мысық пен жаңа кейіпкер кезекпен бір-бір сөз айтсын. Жобаны компьютерге сақта.",
  ),
  starter: { sprites: [cat(-120, -60)] },
  reference: {
    backdrops: [C.blueSky],
    sprites: [
      cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]]),
      sprite("Penguin 2", { x: 100, y: -60, costumes: [C.penguin] }, [[whenFlag(), wait(2), sayFor("Привет, кот!", 2)]]),
    ],
  },
  wrong: [
    { project: { sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]]), sprite("Penguin 2", { x: 100, costumes: [C.penguin] }, [[whenFlag(), wait(2), sayFor("Привет!", 2)]])] }, feedback: F.backdrop.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]])] }, feedback: F.hero.ru },
    {
      project: {
        backdrops: [C.blueSky],
        sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]]), sprite("Penguin 2", { x: 100, costumes: [C.penguin] }, [[whenFlag(), sayFor("Привет!", 2)]])],
      },
      feedback: F.talk.ru,
    },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    { kind: "backdrop", scenario: "run", name: WHITE, not: true, feedback: F.backdrop },
    { kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.hero },
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Кот" }, {}], minGap: 45, feedback: F.talk },
  ],
};

const call = (dogScript: Block[], catScript: Block[]) => ({
  sprites: [dog(120, -60, [[whenFlag(), ...dogScript]]), cat(-120, -60, [[whenFlag(), ...catScript]])],
});

const dialogue: ScratchTask = {
  id: "g2-51-dialogue",
  kind: "scratch",
  objective: "2.4.3.3",
  title: t("Собака зовёт", "Ит шақырады"),
  prompt: t(
    "Собака зовёт кота: «Иди сюда!» (2 секунды). Кот отвечает «Сейчас!», когда собака договорила.",
    "Ит мысықты шақырады: «Мұнда кел!» (2 секунд). Ит сөзін аяқтағанда мысық «Қазір!» деп жауап береді.",
  ),
  starter: call([], []),
  reference: call([sayFor("Иди сюда!", 2)], [wait(2), sayFor("Сейчас!", 2)]),
  wrong: [
    { project: call([wait(2), sayFor("Иди сюда!", 2)], [sayFor("Сейчас!", 2)]), feedback: F.dogFirst.ru },
    { project: call([sayFor("Иди сюда!", 2)], [sayFor("Сейчас!", 2)]), feedback: F.catWaits.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    keepName("Кот"),
    keepName("Собака"),
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Собака" }], strict: true, feedback: F.dogFirst },
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Собака" }, { sprite: "Кот" }], minGap: 45, feedback: F.catWaits },
  ],
};

const upScene = (script: Block[]) => ({ sprites: [cat(60, -120, [[whenFlag(), ...script]]), star(60, 80)] });

const fix: ScratchTask = {
  id: "g2-51-fix",
  kind: "scratch",
  objective: "2.4.4.1",
  title: t("Звезду подняли", "Жұлдызды көтерді"),
  prompt: t(
    "Программа вела кота вправо, к звезде. Теперь звезда прямо над котом, на 200 шагов выше. Исправь программу.",
    "Бағдарлама мысықты оңға, жұлдызға апаратын. Енді жұлдыз тура мысықтың үстінде, 200 қадам жоғары. Бағдарламаны түзет.",
  ),
  starter: upScene([move(200)]),
  reference: upScene([turnLeft(90), move(200)]),
  wrong: [{ project: upScene([turnLeft(90), move(100)]), feedback: F.reach.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(1) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 40, max: 80 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Кот", y: { min: 55, max: 105 }, feedback: F.reach },
  ],
};

export const g2_51: PrimaryLesson = {
  id: "g2-51",
  grade: 2,
  ktp: [51, 52],
  date: "2027-03-16",
  kind: "sor",
  icon: "🏁",
  title: t("СОЧ за 3 четверть", "3-тоқсанға арналған ТЖБ"),
  objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"],
  status: "published",
  sor: {
    number: null,
    term: true,
    section: t("Алгоритмы. Программирование. Тестирование", "Алгоритмдер. Бағдарламалау. Тестілеу"),
    criteria: [
      {
        objective: "2.4.2.1",
        criterion: t("Объясняет структуру линейного алгоритма", "Сызықтық алгоритмнің құрылымын түсіндіреді"),
        descriptors: [
          { id: "d1", text: t("находит команду, нарушающую порядок алгоритма", "алгоритм ретін бұзатын команданы табады"), points: 1, task: "g2-51-break" },
          { id: "d2", text: t("устно объясняет, почему шаги идут именно в таком порядке (отмечает учитель)", "қадамдардың неге дәл осы ретпен жүретінін ауызша түсіндіреді (мұғалім белгілейді)"), points: 1 },
        ],
      },
      {
        objective: "2.4.2.2",
        criterion: t("Реализует алгоритм, заданный словами", "Сөзбен берілген алгоритмді іске асырады"),
        descriptors: [{ id: "d3", text: t("переводит словесное описание в последовательность команд", "сөзбен сипаттауды командалар тізбегіне айналдырады"), points: 1, task: "g2-51-words" }],
      },
      {
        objective: "2.4.2.3",
        criterion: t("Составляет линейный алгоритм для задачи", "Есепке сызықтық алгоритм құрастырады"),
        descriptors: [{ id: "d4", text: t("располагает шаги так, чтобы достичь цели", "мақсатқа жету үшін қадамдарды орналастырады"), points: 1, task: "g2-51-plant" }],
      },
      {
        objective: "2.4.3.1",
        criterion: t("Разрабатывает линейный алгоритм в Scratch по условию", "Шарт бойынша Scratch-та сызықтық алгоритм әзірлейді"),
        descriptors: [{ id: "d5", text: t("программа проводит героя через все точки условия по порядку", "бағдарлама кейіпкерді шарттың барлық нүктелері арқылы ретімен өткізеді"), points: 2, task: "g2-51-path" }],
      },
      {
        objective: "2.4.3.2",
        criterion: t("Создаёт, сохраняет и открывает проект", "Жобаны құрады, сақтайды және ашады"),
        descriptors: [
          { id: "d6", text: t("создаёт проект с фоном, двумя героями и программами", "фоны, екі кейіпкері және бағдарламалары бар жоба құрады"), points: 2, task: "g2-51-story" },
          { id: "d7", text: t("открывает свой сохранённый файл проекта (отмечает учитель)", "өзі сақтаған жоба файлын ашады (мұғалім белгілейді)"), points: 1 },
        ],
      },
      {
        objective: "2.4.3.3",
        criterion: t("Организует диалог персонажей", "Кейіпкерлердің диалогын ұйымдастырады"),
        descriptors: [{ id: "d8", text: t("второй герой отвечает после того, как первый договорил", "екінші кейіпкер біріншісі сөзін аяқтағаннан кейін жауап береді"), points: 2, task: "g2-51-dialogue" }],
      },
      {
        objective: "2.4.4.1",
        criterion: t("Исправляет алгоритм при изменении условия", "Шарт өзгергенде алгоритмді түзетеді"),
        descriptors: [{ id: "d9", text: t("добавляет недостающую команду под новое условие", "жаңа шартқа жетіспейтін команданы қосады"), points: 1, task: "g2-51-fix" }],
      },
    ],
  },
  tasks: [
    choice(
      "g2-51-break",
      "2.4.2.1",
      t("Что не на месте?", "Не орнында емес?"),
      t("Алгоритм «Отправить письмо». Какой шаг стоит не на своём месте?", "«Хат жіберу» алгоритмі. Қай қадам өз орнында тұрған жоқ?"),
      [
        ["write", t("1. Написать письмо", "1. Хат жазу")],
        ["post", t("2. Опустить конверт в почтовый ящик", "2. Конвертті пошта жәшігіне салу")],
        ["fold", t("3. Положить письмо в конверт", "3. Хатты конвертке салу")],
      ],
      "fold",
      t("", ""),
    ),
    order(
      "g2-51-words",
      "2.4.2.2",
      t("Из слов — в блоки", "Сөзден — блоктарға"),
      t("«Кот сказал «Начинаем!», прошёл 80 шагов, повернулся и прошёл ещё 40 шагов». Расставь блоки.", "«Мысық «Бастаймыз!» деді, 80 қадам жүрді, бұрылды да, тағы 40 қадам жүрді». Блоктарды ретімен қой."),
      [
        ["say", t("говорить «Начинаем!»", "«Бастаймыз!» айту")],
        ["m80", t("идти 80 шагов", "80 қадам жүру")],
        ["turn", t("повернуть на 90 градусов", "90 градусқа бұрылу")],
        ["m40", t("идти 40 шагов", "40 қадам жүру")],
      ],
      t("", ""),
    ),
    order(
      "g2-51-plant",
      "2.4.2.3",
      t("Посадить цветок", "Гүл отырғызу"),
      t("Цель: посадить цветок. Составь алгоритм.", "Мақсат: гүл отырғызу. Алгоритм құрастыр."),
      [
        ["soil", t("Насыпать землю в горшок", "Құмыраға топырақ салу")],
        ["hole", t("Сделать ямку", "Шұңқыр жасау")],
        ["seed", t("Положить семечко", "Тұқым салу")],
        ["water", t("Полить", "Суару")],
      ],
      t("", ""),
    ),
    path,
    story,
    dialogue,
    fix,
  ],
};
