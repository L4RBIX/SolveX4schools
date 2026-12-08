import { LIBRARY_COSTUMES as C, glide, goTo, sayFor, sprite, whenFlag, type Block } from "../../grader/build-project";
import { choice, emoji, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { apple, cat, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 39–40, 02.02.2027 — «Программирование».
 *   2.4.3.1 разрабатывать линейный алгоритм в среде программирования Scratch по условию задачи
 */

const O = "2.4.3.1";

const F = {
  apple: t("Кот должен сначала заглянуть к яблоку.", "Мысық алдымен алмаға соғуы керек."),
  star: t("Потом кот идёт к звезде.", "Содан кейін мысық жұлдызға барады."),
  home: t("В конце кот возвращается домой — туда, откуда начал.", "Соңында мысық үйге — бастаған жеріне қайтады."),
  glide: t("Кот должен идти плавно. Используй блок «плыть … секунд в точку x: y:».", "Мысық баяу жүруі керек. «… секунд ішінде x: y: нүктесіне сырғу» блогын қолдан."),
  hello: t("У звезды кот говорит «Ура!».", "Жұлдыздың жанында мысық «Ура!» дейді."),
};
const URA = ["Ура!", "Ура"];

const scene = (script: Block[]) => ({
  backdrops: [C.blueSky],
  sprites: [cat(-170, -110, [[whenFlag(), goTo(-170, -110), ...script]]), apple(-40, 90), star(150, -20)],
});

const tour: ScratchTask = {
  id: "g2-39-tour",
  kind: "scratch",
  objective: O,
  title: t("Экскурсия кота", "Мысықтың саяхаты"),
  prompt: t(
    "Условие: кот плавно плывёт к яблоку, потом к звезде, говорит у звезды «Ура!» и возвращается туда, откуда начал (x: -170, y: -110).",
    "Шарт: мысық алмаға, содан кейін жұлдызға баяу сырғиды, жұлдыздың жанында «Ура!» дейді де, бастаған жеріне (x: -170, y: -110) қайтады.",
  ),
  showMe: [
    { picture: emoji("🍎"), text: t("x: -40  y: 90", "x: -40  y: 90") },
    { picture: emoji("⭐"), text: t("x: 150  y: -20", "x: 150  y: -20") },
    { picture: emoji("🏠"), text: t("x: -170  y: -110", "x: -170  y: -110") },
  ],
  starter: scene([]),
  reference: scene([glide(1, -40, 90), glide(1, 150, -20), sayFor("Ура!", 1), glide(1, -170, -110)]),
  wrong: [
    { project: scene([glide(1, 150, -20), sayFor("Ура!", 1), glide(1, -170, -110)]), feedback: F.apple.ru },
    { project: scene([glide(1, -40, 90), glide(1, -170, -110)]), feedback: F.star.ru },
    { project: scene([glide(1, -40, 90), glide(1, 150, -20), sayFor("Ура!", 1)]), feedback: F.home.ru },
    { project: scene([goTo(-40, 90), goTo(150, -20), sayFor("Ура!", 1), goTo(-170, -110)]), feedback: F.glide.ru },
    { project: scene([glide(1, -40, 90), glide(1, 150, -20), glide(1, -170, -110)]), feedback: F.hello.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    keepName("Кот"),
    // First: a teleport (goTo) skips past the apple within one frame, and
    // "visit the apple" would be the wrong thing to tell that child.
    { kind: "usesBlock", opcode: "motion_glidesecstoxy", sprite: "Кот", min: 2, feedback: F.glide },
    { kind: "reached", scenario: "run", sprite: "Кот", x: -40, y: 90, radius: 20, feedback: F.apple },
    { kind: "reached", scenario: "run", sprite: "Кот", x: 150, y: -20, radius: 20, feedback: F.star },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: -180, max: -160 }, y: { min: -120, max: -100 }, feedback: F.home },
    { kind: "said", scenario: "run", sprite: "Кот", text: URA, where: { x: { min: 130, max: 170 } }, feedback: F.hello },
  ],
};

const DOG = sprite("Собака", { x: 160, y: -60, costumes: [C.dog], direction: -90, rotationStyle: "left-right" });
const meet = (script: Block[]) => ({ sprites: [cat(-170, -60, [[whenFlag(), ...script]]), DOG] });
const MEET = { min: 60, max: 120 };

const meetUp: ScratchTask = {
  id: "g2-39-meet",
  kind: "scratch",
  objective: O,
  title: t("Встреча с собакой", "Итпен кездесу"),
  prompt: t(
    "Условие: за 2 секунды кот подходит к собаке (остановись рядом, не заходи на неё) и говорит «Давай играть!».",
    "Шарт: мысық 2 секунд ішінде итке жақындайды (жанында тоқта, үстіне шықпа) да, «Ойнайық!» дейді.",
  ),
  starter: meet([]),
  reference: meet([glide(2, 80, -60), sayFor("Давай играть!", 2)]),
  wrong: [
    { project: meet([glide(2, -20, -60), sayFor("Давай играть!", 2)]), feedback: "Кот остановился далеко от собаки. Подойди ближе." },
    { project: meet([glide(2, 160, -60), sayFor("Давай играть!", 2)]), feedback: "Кот зашёл прямо на собаку. Остановись рядом с ней." },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(4) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: MEET.min }, feedback: t("Кот остановился далеко от собаки. Подойди ближе.", "Мысық иттен алыс тоқтады. Жақынырақ кел.") },
    { kind: "position", scenario: "run", sprite: "Кот", x: { max: MEET.max }, feedback: t("Кот зашёл прямо на собаку. Остановись рядом с ней.", "Мысық тура иттің үстіне шықты. Оның жанында тоқта.") },
    { kind: "said", scenario: "run", sprite: "Кот", text: ["Давай играть!", "Ойнайық!"], feedback: t("Кот должен сказать «Давай играть!».", "Мысық «Ойнайық!» деуі керек.") },
  ],
};

export const g2_39: PrimaryLesson = {
  id: "g2-39",
  grade: 2,
  ktp: [39, 40],
  date: "2027-02-02",
  icon: "🧭",
  title: t("Линейный алгоритм в Scratch", "Scratch-тағы сызықтық алгоритм"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g2-39-learn",
      O,
      t("Координаты: где находится герой", "Координаттар: кейіпкер қайда тұр"),
      [
        t("Каждое место на сцене имеет адрес: x — насколько вправо или влево, y — насколько вверх или вниз.", "Сахнадағы әр орынның мекенжайы бар: x — қаншалықты оңға не солға, y — қаншалықты жоғары не төмен."),
        t("Центр сцены — x: 0, y: 0. Правее — x больше, выше — y больше.", "Сахнаның ортасы — x: 0, y: 0. Оңға қарай x үлкейеді, жоғары қарай y үлкейеді."),
        t("Блок «плыть … секунд в точку x: y:» плавно ведёт героя по адресу. Несколько таких блоков подряд — это линейный алгоритм.", "«… секунд ішінде x: y: нүктесіне сырғу» блогы кейіпкерді мекенжайға баяу апарады. Осындай бірнеше блок қатарынан — сызықтық алгоритм."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nплыть (1) секунд в точку x: (-40) y: (90)\nплыть (1) секунд в точку x: (150) y: (-20)") },
    ),
    choice(
      "g2-39-where",
      O,
      t("Где кот?", "Мысық қайда?"),
      t("Кот стоит в точке x: 100, y: 0. Где он на сцене?", "Мысық x: 100, y: 0 нүктесінде тұр. Ол сахнаның қай жерінде?"),
      [
        ["right", t("Правее центра", "Ортадан оңырақ"), emoji("➡️")],
        ["left", t("Левее центра", "Ортадан солырақ"), emoji("⬅️")],
        ["up", t("Выше центра", "Ортадан жоғарырақ"), emoji("⬆️")],
      ],
      "right",
      t("x отвечает за право-лево. x больше нуля — это где?", "x оң-солға жауап береді. x нөлден үлкен — бұл қай жақ?"),
    ),
    tour,
    meetUp,
  ],
};
