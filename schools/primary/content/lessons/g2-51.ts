import { LIBRARY_COSTUMES as C, glide, move, sayFor, sprite, turnLeft, wait, whenFlag, type Block } from "../../grader/build-project";
import { choice, order, emoji } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, apple, cat, dog, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 51–52, 16.03.2027 — пробный СОЧ (the KTP's СОЧ row).
 * The quarter's seven objectives with tasks not seen before. Practice for the
 * school's own СОЧ, not the СОЧ: hints, retries, and a review at the end.
 */

const WHITE = ["backdrop1", "фон1", "фон 1"];

const F = {
  apple: t("Сначала кот плывёт к яблоку: x: 0, y: 60.", "Алдымен мысық алмаға сырғиды: x: 0, y: 60."),
  star: t("От яблока кот плывёт к звезде: x: 160, y: -60. Это второй блок «плыть».", "Алмадан мысық жұлдызға сырғиды: x: 160, y: -60. Бұл екінші «сырғу» блогы."),
  glide: t("Кот плывёт плавно: блок «плыть … секунд в точку x: y:».", "Мысық баяу сырғиды: «… секунд ішінде x: y: нүктесіне сырғу» блогы."),
  backdrop: t("Выбери фон: кнопка с картинкой справа внизу.", "Фон таңда: оң жақ төмендегі суретті түйме."),
  hero: t("Добавь второго героя из библиотеки — не кота.", "Кітапханадан екінші кейіпкер қос — мысық емес."),
  talk: t("Кот говорит первым, новый герой отвечает, когда кот договорил: поставь ему «ждать».", "Мысық бірінші сөйлейді, жаңа кейіпкер мысық сөзін аяқтаған соң жауап береді: оған «күту» қой."),
  dogFirst: t("Разговор начинает собака. Кот сначала ждёт.", "Әңгімені ит бастайды. Мысық алдымен күтеді."),
  catWaits: t("Кот перебивает собаку. Пусть кот ждёт 2 секунды, пока собака говорит.", "Мысық иттің сөзін бөледі. Ит сөйлеп тұрғанда мысық 2 секунд күтсін."),
  turn: t("Звезда прямо над котом. Сначала поверни кота вверх: «повернуть налево на 90».", "Жұлдыз тура мысықтың үстінде. Алдымен мысықты жоғары бұр: «солға 90 бұрылу»."),
  reach: t("Кот повернул, но не дошёл. До звезды 200 шагов.", "Мысық бұрылды, бірақ жетпеді. Жұлдызға дейін 200 қадам."),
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
  kind: "mock",
  icon: "🏁",
  title: t("Пробный СОЧ: 3 четверть", "Сынақ ТЖБ: 3-тоқсан"),
  objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"],
  status: "published",
  prep: { for: "soch", number: null, section: t("Алгоритмы. Программирование. Тестирование", "Алгоритмдер. Бағдарламалау. Тестілеу") },
  tasks: [
    choice(
      "g2-51-break",
      "2.4.2.1",
      t("Что не на месте?", "Не орнында емес?"),
      t("Алгоритм «Отправить письмо». Какой шаг стоит не на своём месте?", "«Хат жіберу» алгоритмі. Қай қадам өз орнында тұрған жоқ?"),
      [
        ["write", t("1. Написать письмо", "1. Хат жазу"), emoji("✍️")],
        ["post", t("2. Опустить конверт в почтовый ящик", "2. Конвертті пошта жәшігіне салу"), emoji("📮")],
        ["fold", t("3. Положить письмо в конверт", "3. Хатты конвертке салу"), emoji("✉️")],
      ],
      "fold",
      t("Расставь шаги в голове: что нужно сделать, прежде чем опустить конверт?", "Қадамдарды ойша орналастыр: конвертті салмас бұрын не істеу керек?"),
    ),
    order(
      "g2-51-words",
      "2.4.2.2",
      t("Из слов — в блоки", "Сөзден — блоктарға"),
      t("«Кот сказал «Начинаем!», прошёл 80 шагов, повернулся и прошёл ещё 40 шагов». Расставь блоки.", "«Мысық «Бастаймыз!» деді, 80 қадам жүрді, бұрылды да, тағы 40 қадам жүрді». Блоктарды ретімен қой."),
      [
        ["say", t("сказать [Начинаем!]", "сказать [Бастаймыз!]")],
        ["m80", t("идти (80) шагов", "идти (80) шагов")],
        ["turn", t("повернуть вправо на (90) градусов", "повернуть вправо на (90) градусов")],
        ["m40", t("идти (40) шагов", "идти (40) шагов")],
      ],
      t("Читай описание по словам: что кот сделал сначала, что потом?", "Сипаттаманы сөзбе-сөз оқы: мысық алдымен не істеді, содан кейін не?"),
      { blocks: true },
    ),
    order(
      "g2-51-plant",
      "2.4.2.3",
      t("Посадить цветок", "Гүл отырғызу"),
      t("Цель: посадить цветок. Составь алгоритм.", "Мақсат: гүл отырғызу. Алгоритм құрастыр."),
      [
        ["soil", t("Насыпать землю в горшок", "Құмыраға топырақ салу"), emoji("🟫")],
        ["hole", t("Сделать ямку", "Шұңқыр жасау"), emoji("🕳️")],
        ["seed", t("Положить семечко", "Тұқым салу"), emoji("🌰")],
        ["water", t("Полить", "Суару"), emoji("💦")],
      ],
      t("Куда сажать семечко, если в горшке ещё нет земли?", "Құмырада әлі топырақ болмаса, тұқымды қайда отырғызасың?"),
    ),
    path,
    story,
    dialogue,
    fix,
  ],
};
