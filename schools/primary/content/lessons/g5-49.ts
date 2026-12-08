import {
  distanceTo, goTo, ifThen, lt, move, playSound, playSoundUntilDone, pointIn, repeat, repeatUntil, say, touching, touchingColor, turnLeft,
  turnRight, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, line, robot, wall } from "./scenes";

/**
 * 5 класс, КТП 49–50, 09.03.2027 — тренировка к СОР 2 по разделу
 * «5.3В Моделирование и программирование в Робототехнике» (the KTP row reads
 * "СОР2. Повторение"; the review itself is g5-47). Practice on the virtual
 * robot, not the school's СОР: hints, retries, a review per objective.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const BLACK = "#1b1b1b";
const YELLOW = "#f5c400";

const F = {
  triangle: t("Треугольник — 3 одинаковые стороны: мотор на 90 шагов и поворот налево на 120. Положи сторону в «повторить 3 раза».", "Үшбұрыш — 3 бірдей қабырға: 90 қадамға мотор және солға 120-ға бұрылу. Қабырғаны «3 рет қайталау» ішіне сал."),
  first: t("Первая сторона — 90 шагов вправо, до x: 30.", "Бірінші қабырға — оңға 90 қадам, x: 30-ға дейін."),
  turn: t("Поворот у треугольника — 120 градусов налево: робот должен побывать в x: -15, y: 18.", "Үшбұрыштың бұрылысы — солға 120 градус: робот x: -15, y: 18-де болуы керек."),
  closed: t("Робот должен вернуться на старт и смотреть вправо.", "Робот бастауға оралып, оңға қарауы керек."),
  black: t("Нужен датчик цвета: «касается цвета [чёрный]?».", "Түс датчигі керек: «[қара] түсіне тиді ме?»."),
  stopBlack: t("Робот должен остановиться на чёрной линии.", "Робот қара сызықта тоқтауы керек."),
  beep: t("Остановившись, робот подаёт сигнал: «включить звук [Бип]».", "Тоқтаған соң робот белгі береді: «[Бип] дыбысын баста»."),
  two: t("Нужны два датчика: ультразвук до стены и датчик цвета для жёлтой полосы.", "Екі датчик керек: қабырғаға дейін ультрадыбыс және сары жолаққа түс датчигі."),
  careful: t("Проезжая жёлтую полосу, робот говорит «Осторожно». Проверку цвета положи внутрь цикла езды.", "Сары жолақтан өтіп бара жатқанда робот «Абайла» дейді. Түсті тексеруді жүру циклінің ішіне сал."),
  stop70: t("Робот встаёт, когда до стены меньше 70 шагов, — около x: 80.", "Қабырғаға дейін 70 қадамнан аз қалғанда робот тоқтайды — шамамен x: 80-де."),
};

const tri = (script: Block[]) => ({
  sprites: [robot(-60, -60, [[whenFlag(), goTo(-60, -60), pointIn(90), ...script]], { rotationStyle: "all around" })],
});
const triSide = [repeat(9, [move(10)]), turnLeft(120)];

const triangle: ScratchTask = {
  id: "g5-49-triangle",
  kind: "scratch",
  objective: "5.7.2.1",
  title: t("Треугольный маршрут", "Үшбұрышты маршрут"),
  prompt: t(
    "Робот объезжает треугольник со сторонами по 90 шагов (поворот налево на 120) и возвращается на старт. Цикл и мотор.",
    "Робот қабырғалары 90 қадамнан үшбұрышты айналып (солға 120-ға бұрылыс), бастауға оралады. Цикл және мотор.",
  ),
  starter: tri([]),
  reference: tri([repeat(3, triSide)]),
  also: [tri([repeat(3, [repeat(3, [move(30)]), turnRight(-120)])])],
  wrong: [
    { project: tri([...triSide, ...triSide, ...triSide]), feedback: F.triangle.ru },
    { project: tri([repeat(3, [repeat(9, [move(10)]), turnLeft(90)])]), feedback: F.turn.ru },
    { project: tri([repeat(3, [repeat(6, [move(10)]), turnLeft(120)])]), feedback: F.first.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 50 }] }],
  checks: [
    keepName("Робот"),
    { kind: "maxBlocks", max: 9, sprite: "Робот", feedback: F.triangle },
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.triangle },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 30, y: -60, radius: 6, feedback: F.first },
    { kind: "reached", scenario: "run", sprite: "Робот", x: -15, y: 18, radius: 6, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -66, max: -54 }, y: { min: -66, max: -54 }, direction: { min: 85, max: 95 }, feedback: F.closed },
  ],
};

const toBlack = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), line("black", 60, "Линия")] });

const blackLine: ScratchTask = {
  id: "g5-49-black",
  kind: "scratch",
  objective: "5.7.2.2",
  title: t("Чёрная линия и сигнал", "Қара сызық және белгі"),
  prompt: t("Робот едет по 5 шагов, пока датчик цвета не увидит чёрную линию, останавливается и подаёт сигнал «Бип».", "Робот түс датчигі қара сызықты көргенше 5 қадамнан жүріп, тоқтайды да, «Бип» белгісін береді."),
  starter: toBlack([]),
  reference: toBlack([repeatUntil(touchingColor(BLACK), [move(5)]), playSound("Бип")]),
  also: [toBlack([repeatUntil(touching("Линия"), [move(5)]), playSoundUntilDone("Бип")])],
  wrong: [
    { project: toBlack([repeat(35, [move(5)]), playSound("Бип")]), feedback: F.black.ru },
    { project: toBlack([repeatUntil(touchingColor(BLACK), [move(5)])]), feedback: F.beep.ru },
    { project: toBlack([playSound("Бип"), repeatUntil(touchingColor(BLACK), [move(5)])]), feedback: F.beep.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 100 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.black },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 0, max: 20 }, feedback: F.stopBlack },
    { kind: "sounds", scenario: "run", sprite: "Робот", min: 1, where: { x: { min: 0, max: 20 } }, feedback: F.beep },
  ],
};

const CAREFUL = ["Осторожно", "Абайла"];
const careful = (script: Block[]) => ({
  sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), line("yellow", -40, "Полоса"), wall(150, 0)],
});

const twoSensors: ScratchTask = {
  id: "g5-49-two",
  kind: "scratch",
  objective: "5.7.2.3",
  title: t("Осторожно, полоса!", "Абайла, жолақ!"),
  prompt: t(
    "Робот едет по 5 шагов, пока до стены не меньше 70. По дороге, если датчик цвета видит жёлтую полосу, робот говорит «Осторожно».",
    "Робот қабырғаға дейін 70-тен аз қалғанша 5 қадамнан жүреді. Жолда түс датчигі сары жолақты көрсе, робот «Абайла» дейді.",
  ),
  starter: careful([]),
  reference: careful([repeatUntil(lt(distanceTo("Стена"), 70), [move(5), ifThen(touchingColor(YELLOW), [say("Осторожно")])])]),
  also: [careful([repeatUntil(lt(distanceTo("Стена"), 70), [ifThen(touching("Полоса"), [say("Абайла")]), move(5)])])],
  wrong: [
    { project: careful([repeatUntil(lt(distanceTo("Стена"), 70), [move(5)])]), feedback: F.two.ru },
    { project: careful([ifThen(touchingColor(YELLOW), [say("Осторожно")]), repeatUntil(lt(distanceTo("Стена"), 70), [move(5)])]), feedback: F.careful.ru },
    { project: careful([repeatUntil(lt(distanceTo("Стена"), 20), [move(5), ifThen(touchingColor(YELLOW), [say("Осторожно")])])]), feedback: F.stop70.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.two },
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.two },
    { kind: "said", scenario: "run", sprite: "Робот", text: CAREFUL, where: { x: { min: -130, max: 10 } }, feedback: F.careful },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 78, max: 92 }, feedback: F.stop70 },
  ],
};

export const g5_49: PrimaryLesson = {
  id: "g5-49",
  grade: 5,
  ktp: [49, 50],
  date: "2027-03-09",
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР 2: робототехника", "2-БЖБ-ға дайындық: робототехника"),
  objectives: ["5.7.1.1", "5.7.1.2", "5.7.2.1", "5.7.2.2", "5.7.2.3"],
  status: "published",
  prep: { for: "sor", number: 2, section: t("5.3В Моделирование и программирование в Робототехнике", "5.3В Робототехникадағы модельдеу және бағдарламалау") },
  tasks: [
    choice(
      "g5-49-design",
      "5.7.1.1",
      t("Собери робота под задачу", "Есепке робот құрастыр"),
      t("Задача: робот-сортировщик откладывает красные кубики влево, а синие — вправо. Какой датчик для этого главный?", "Есеп: сұрыптаушы робот қызыл текшелерді солға, ал көктерін оңға қояды. Бұл үшін қай датчик басты?"),
      [
        ["colour", t("Датчик цвета", "Түс датчигі")],
        ["sonar", t("Ультразвуковой датчик", "Ультрадыбыс датчигі")],
        ["touch", t("Датчик касания", "Жанасу датчигі")],
      ],
      "colour",
      t("Чем красный кубик отличается от синего?", "Қызыл текше көктен немен ерекшеленеді?"),
    ),
    triangle,
    blackLine,
    twoSensors,
    choice(
      "g5-49-principle",
      "5.7.1.2",
      t("Как он работает", "Ол қалай жұмыс істейді"),
      t("Как объяснить, почему робот из задания «Осторожно, полоса!» говорит «Осторожно» именно на полосе?", "«Абайла, жолақ!» тапсырмасындағы робот неге «Абайла» дегенді дәл жолақта айтатынын қалай түсіндіруге болады?"),
      [
        ["check", t("В каждом шаге цикла он проверяет цвет под собой: «если касается жёлтого — сказать»", "Циклдің әр қадамында ол астындағы түсті тексереді: «сарыға тисе — айту»")],
        ["timer", t("Он говорит через 3 секунды после старта", "Ол бастаудан 3 секундтан кейін айтады")],
        ["wall", t("Он видит стену ультразвуком", "Ол қабырғаны ультрадыбыспен көреді")],
      ],
      "check",
      t("Где в программе стоит «если»? Что оно проверяет и как часто?", "Бағдарламада «егер» қай жерде тұр? Ол нені және қаншалықты жиі тексереді?"),
    ),
  ],
};
