import { LIBRARY_COSTUMES as C, glide, move, sayFor, wait, whenFlag, type Block } from "../../grader/build-project";
import { choice, emoji, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, dog, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 49–50, 09.03.2027 — «Повторение».
 * All seven objectives of the section, each once, with hints on — the lesson
 * after the СОР is where a child gets back the points they missed. The class
 * view in the teacher's cabinet shows per objective who still needs it.
 */

const F = {
  star: t("Кот должен доплыть до звезды: x: 120, y: 80.", "Мысық жұлдызға дейін сырғуы керек: x: 120, y: 80."),
  glide: t("Кот плывёт плавно — блок «плыть … секунд в точку x: y:».", "Мысық баяу сырғиды — «… секунд ішінде x: y: нүктесіне сырғу» блогы."),
  wow: t("У звезды кот говорит «Вот она!».", "Жұлдыздың жанында мысық «Міне, ол!» дейді."),
  dogFirst: t("Первой говорит собака. Кот ждёт, пока она договорит.", "Алдымен ит сөйлейді. Мысық оның сөзін аяқтағанын күтеді."),
  overlap: t("Кот перебивает собаку. Добавь коту «ждать» перед репликой.", "Мысық иттің сөзін бөледі. Мысыққа сөз алдында «күту» қос."),
  back: t("Звезду перевесили на x: 120. Кот должен остановиться у неё, а не проходить мимо.", "Жұлдызды x: 120-ға ауыстырды. Мысық одан өтіп кетпей, жанында тоқтауы керек."),
};
const WOW = ["Вот она!", "Міне, ол!"];

const flight = (script: Block[]) => ({
  backdrops: [C.blueSky],
  sprites: [cat(-160, -100, [[whenFlag(), ...script]]), star(120, 80)],
});

const toStar: ScratchTask = {
  id: "g2-49-star",
  kind: "scratch",
  objective: "2.4.3.1",
  title: t("К звезде", "Жұлдызға"),
  prompt: t(
    "Условие: кот за 2 секунды плавно плывёт к звезде (x: 120, y: 80) и говорит «Вот она!».",
    "Шарт: мысық 2 секунд ішінде жұлдызға (x: 120, y: 80) баяу сырғиды да, «Міне, ол!» дейді.",
  ),
  showMe: [
    { picture: emoji("🐱"), text: t("x: -160  y: -100", "x: -160  y: -100") },
    { picture: emoji("⭐"), text: t("x: 120  y: 80", "x: 120  y: 80") },
  ],
  starter: flight([]),
  reference: flight([glide(2, 120, 80), sayFor("Вот она!", 2)]),
  wrong: [
    { project: flight([glide(2, 120, -100), sayFor("Вот она!", 2)]), feedback: F.star.ru },
    { project: flight([sayFor("Вот она!", 2)]), feedback: F.star.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(4) }] }],
  checks: [
    keepName("Кот"),
    { kind: "reached", scenario: "run", sprite: "Кот", x: 120, y: 80, radius: 25, feedback: F.star },
    { kind: "usesBlock", opcode: "motion_glidesecstoxy", sprite: "Кот", feedback: F.glide },
    { kind: "said", scenario: "run", sprite: "Кот", text: WOW, where: { x: { min: 95 } }, feedback: F.wow },
  ],
};

const talk = (dogScript: Block[], catScript: Block[]) => ({
  sprites: [dog(120, -60, [[whenFlag(), ...dogScript]]), cat(-120, -60, [[whenFlag(), ...catScript]])],
});

const reply: ScratchTask = {
  id: "g2-49-reply",
  kind: "scratch",
  objective: "2.4.3.3",
  title: t("Собака начинает", "Ит бастайды"),
  prompt: t(
    "Теперь разговор начинает собака: она спрашивает, а кот отвечает. Слова придумай сам. Кот не перебивает собаку.",
    "Енді әңгімені ит бастайды: ол сұрайды, ал мысық жауап береді. Сөздерді өзің ойлап тап. Мысық иттің сөзін бөлмейді.",
  ),
  starter: talk([], []),
  reference: talk([sayFor("Пойдём гулять?", 2)], [wait(2), sayFor("Пойдём!", 2)]),
  wrong: [
    { project: talk([wait(2), sayFor("Пойдём гулять?", 2)], [sayFor("Пойдём!", 2)]), feedback: F.dogFirst.ru },
    { project: talk([sayFor("Пойдём гулять?", 2)], [wait(0.5), sayFor("Пойдём!", 2)]), feedback: F.overlap.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    keepName("Кот"),
    keepName("Собака"),
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Собака" }], strict: true, feedback: F.dogFirst },
    { kind: "dialogue", scenario: "run", lines: [{ sprite: "Собака" }, { sprite: "Кот" }], minGap: 45, feedback: F.overlap },
  ],
};

const walk = (script: Block[]) => ({ sprites: [cat(-180, -60, [[whenFlag(), ...script]]), star(120, -60)] });

const moved: ScratchTask = {
  id: "g2-49-moved",
  kind: "scratch",
  objective: "2.4.4.1",
  title: t("Звезду перевесили", "Жұлдызды ауыстырды"),
  prompt: t(
    "Раньше звезда висела на x: 220, и кот шёл 400 шагов. Теперь звезда на x: 120. Запусти, посмотри и исправь.",
    "Бұрын жұлдыз x: 220-да ілулі тұрды, мысық 400 қадам жүрді. Енді жұлдыз x: 120-да. Іске қосып, қарап, түзет.",
  ),
  starter: walk([move(400)]),
  reference: walk([move(300)]),
  wrong: [{ project: walk([move(150)]), feedback: F.back.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(1) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 95, max: 145 }, feedback: F.back },
  ],
};

export const g2_49: PrimaryLesson = {
  id: "g2-49",
  grade: 2,
  ktp: [49, 50],
  date: "2027-03-09",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: линейные алгоритмы в Scratch", "Қайталау: Scratch-тағы сызықтық алгоритмдер"),
  objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"],
  status: "published",
  tasks: [
    choice(
      "g2-49-linear",
      "2.4.2.1",
      t("Что такое линейный", "Сызықтық деген не"),
      t("Почему этот алгоритм линейный?", "Бұл алгоритм неге сызықтық?"),
      [
        ["order", t("Все шаги выполняются один за другим, ни один не пропускается", "Барлық қадам бірінен кейін бірі орындалады, ешқайсысы өткізілмейді")],
        ["short", t("Потому что в нём мало шагов", "Өйткені онда қадамдар аз")],
        ["cat", t("Потому что его выполняет кот", "Өйткені оны мысық орындайды")],
      ],
      "order",
      t("Линейный — как линия: шаги идут друг за другом, без выбора и повторов.", "Сызықтық — сызық сияқты: қадамдар таңдаусыз, қайталаусыз бірінен соң бірі жүреді."),
      { code: t("когда щёлкнут по зелёному флагу\nговорить [Привет!] (1) секунд\nидти (100) шагов\nговорить [Пока!] (1) секунд", "когда щёлкнут по зелёному флагу\nговорить [Сәлем!] (1) секунд\nидти (100) шагов\nговорить [Сау бол!] (1) секунд") },
    ),
    order(
      "g2-49-words",
      "2.4.2.2",
      t("Слова → блоки", "Сөз → блоктар"),
      t("Алгоритм: «Кот прошёл 50 шагов, повернулся, сказал «Мяу!» и подождал 2 секунды». Расставь блоки.", "Алгоритм: «Мысық 50 қадам жүрді, бұрылды, «Мяу!» деді де, 2 секунд күтті». Блоктарды ретімен қой."),
      [
        ["move", t("идти (50) шагов", "идти (50) шагов")],
        ["turn", t("повернуть вправо на (90) градусов", "повернуть вправо на (90) градусов")],
        ["meow", t("сказать [Мяу!]", "сказать [Мяу!]")],
        ["wait", t("ждать (2) секунд", "ждать (2) секунд")],
      ],
      t("Читай описание по словам: что кот сделал первым?", "Сипаттаманы сөзбе-сөз оқы: мысық бірінші не істеді?"),
      { blocks: true },
    ),
    order(
      "g2-49-tea",
      "2.4.2.3",
      t("Чай для бабушки", "Әжеге шай"),
      t("Цель: налить бабушке чай. Составь алгоритм.", "Мақсат: әжеге шай құю. Алгоритм құрастыр."),
      [
        ["kettle", t("Вскипятить чайник", "Шәйнекті қайнату"), emoji("🔥")],
        ["leaves", t("Положить заварку в чашку", "Кесеге шай салу"), emoji("🍃")],
        ["water", t("Налить кипяток", "Қайнаған су құю"), emoji("🫖")],
        ["give", t("Подать чашку бабушке", "Кесені әжеге беру"), emoji("👵")],
      ],
      t("Чем заливать заварку, если чайник ещё не вскипел?", "Шәйнек әлі қайнамаса, шайды немен құясың?"),
    ),
    toStar,
    choice(
      "g2-49-save",
      "2.4.3.2",
      t("Сохранить проект", "Жобаны сақтау"),
      t("Ты хочешь показать проект дома. Что сделать в классе?", "Жобаңды үйде көрсеткің келеді. Сыныпта не істеу керек?"),
      [
        ["save", t("«💾 Сохранить на компьютер» и взять файл .sb3", "«💾 Компьютерге сақтау» және .sb3 файлын алу"), emoji("💾")],
        ["flag", t("Нажать флажок ещё раз", "Жалаушаны тағы басу"), emoji("🟢")],
        ["close", t("Закрыть вкладку", "Бетті жабу"), emoji("❌")],
      ],
      "save",
      t("Проект можно унести с собой только файлом.", "Жобаны өзіңмен тек файл ретінде алып кетуге болады."),
    ),
    reply,
    moved,
  ],
};
