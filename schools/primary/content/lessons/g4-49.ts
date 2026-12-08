import {
  art, distanceTo, goTo, lt, move, pointIn, repeat, repeatUntil, say, sayFor, sprite, turnLeft, turnRight, whenFlag, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot, star, wall } from "./scenes";

/**
 * 4 класс, КТП 49–50, 09.03.2027 — тренировка к СОР 2 по разделу
 * «4.3В Робототехника» (the KTP row reads "СОР2. Повторение"; the review
 * itself is g4-47). Practice on the virtual robot, not the school's СОР:
 * hints, retries, a review per objective at the end.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const TURN = 30;

const F = {
  under: t("Датчик цвета смотрит в пол: поставь его под робота — x: -100, y: -100.", "Түс датчигі еденге қарайды: оны роботтың астына қой — x: -100, y: -100."),
  motor: t("Робот едет мотором: «повторить … раз» и внутри «идти … шагов».", "Робот мотормен жүреді: «… рет қайталау» және ішінде «… қадамға жылжу»."),
  leg1: t("Сначала 150 шагов вправо — до x: 0.", "Алдымен оңға 150 қадам — x: 0-ге дейін."),
  turn: t("Потом поворот налево — вверх.", "Содан кейін солға — жоғары бұрылу."),
  leg2: t("После поворота 90 шагов вверх — до звезды (y: 30).", "Бұрылғаннан кейін жоғары 90 қадам — жұлдызға дейін (y: 30)."),
  sonar: t("Нужен ультразвуковой датчик: «расстояние до [Стена]».", "Ультрадыбыс датчигі керек: «[Стена] дейінгі қашықтық»."),
  stop80: t("Робот должен встать, когда до стены меньше 80 шагов, — около x: 70.", "Қабырғаға дейін 80 қадамнан аз қалғанда робот тоқтауы керек — шамамен x: 70-те."),
  six: t("6 оборотов по 30 шагов: робот должен проехать от x: -150 до x: 30.", "30 қадамнан 6 айналым: робот x: -150-ден x: 30-ға дейін жүруі керек."),
  say180: t("Робот должен сказать, сколько шагов проехал: 6 × 30.", "Робот неше қадам жүргенін айтуы керек: 6 × 30."),
};

const colourSensor = (props: Partial<SpriteSpec>) => sprite("Датчик", { x: 100, y: 100, size: 40, costumes: [art("pad-yellow")], ...props });
const model = (props: Partial<SpriteSpec>) => ({ sprites: [robot(-100, -60), colourSensor(props)] });

const mount: ScratchTask = {
  id: "g4-49-sensor",
  kind: "scratch",
  objective: "4.4.1.1",
  title: t("Датчик цвета", "Түс датчигі"),
  prompt: t("Роботу для езды по линии нужен датчик цвета. Он смотрит в пол — поставь спрайт «Датчик» под робота: x: -100, y: -100.", "Сызықпен жүретін роботқа түс датчигі керек. Ол еденге қарайды — «Датчик» спрайтын роботтың астына қой: x: -100, y: -100."),
  starter: model({}),
  reference: model({ x: -100, y: -100 }),
  wrong: [{ project: model({ x: -50, y: -60 }), feedback: F.under.ru }],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Датчик"),
    { kind: "position", scenario: "now", sprite: "Датчик", x: { min: -106, max: -94 }, y: { min: -106, max: -94 }, feedback: F.under },
  ],
};

const lap = (script: Block[]) => ({
  sprites: [robot(-150, -60, [[whenFlag(), goTo(-150, -60), pointIn(90), ...script]], { rotationStyle: "all around" }), star(0, 30)],
});

const route: ScratchTask = {
  id: "g4-49-route",
  kind: "scratch",
  objective: "4.7.1.1",
  title: t("К звезде", "Жұлдызға"),
  prompt: t("Робот едет 150 шагов вправо, поворачивает налево на 90 градусов и едет 90 шагов вверх, к звезде. Используй мотор.", "Робот оңға 150 қадам жүріп, солға 90 градусқа бұрылады да, жоғары 90 қадам — жұлдызға дейін жүреді. Моторды қолдан."),
  starter: lap([]),
  reference: lap([repeat(15, [move(10)]), turnLeft(90), repeat(9, [move(10)])]),
  also: [lap([repeat(5, [move(TURN)]), turnLeft(90), repeat(3, [move(TURN)])])],
  wrong: [
    { project: lap([move(150), turnLeft(90), move(90)]), feedback: F.motor.ru },
    { project: lap([repeat(10, [move(10)]), turnLeft(90), repeat(9, [move(10)])]), feedback: F.leg1.ru },
    { project: lap([repeat(15, [move(10)]), turnRight(90), repeat(9, [move(10)])]), feedback: F.turn.ru },
    { project: lap([repeat(15, [move(10)]), turnLeft(90), repeat(5, [move(10)])]), feedback: F.leg2.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 0, y: -60, radius: 6, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: -5, max: 5 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -6, max: 6 }, y: { min: 24, max: 36 }, feedback: F.leg2 },
  ],
};

const toWall = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), wall(150, 0)] });

const sonar: ScratchTask = {
  id: "g4-49-sonar",
  kind: "scratch",
  objective: "4.7.2.1",
  title: t("Стоп за 80 шагов", "80 қадам бұрын тоқта"),
  prompt: t("Робот едет по 5 шагов и останавливается, когда до стены меньше 80 шагов. Касаться стены нельзя.", "Робот 5 қадамнан жүріп, қабырғаға дейін 80 қадамнан аз қалғанда тоқтайды. Қабырғаға тиюге болмайды."),
  starter: toWall([]),
  reference: toWall([repeatUntil(lt(distanceTo("Стена"), 80), [move(5)])]),
  wrong: [
    { project: toWall([repeat(48, [move(5)])]), feedback: F.sonar.ru },
    { project: toWall([repeatUntil(lt(distanceTo("Стена"), 20), [move(5)])]), feedback: F.stop80.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.sonar },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 65, max: 80 }, feedback: F.stop80 },
  ],
};

const six = (script: Block[]) => ({ sprites: [robot(-150, -40, [[whenFlag(), goTo(-150, -40), pointIn(90), ...script]])] });

const rotations: ScratchTask = {
  id: "g4-49-turns",
  kind: "scratch",
  objective: "4.7.2.2",
  title: t("6 оборотов", "6 айналым"),
  prompt: t("Колесо за оборот проезжает 30 шагов. Пусть робот сделает 6 оборотов и скажет, сколько шагов проехал.", "Дөңгелек бір айналымда 30 қадам жүреді. Робот 6 айналым жасап, неше қадам жүргенін айтсын."),
  starter: six([]),
  reference: six([repeat(6, [move(TURN)]), sayFor("180", 2)]),
  also: [six([repeat(18, [move(10)]), say("180 қадам")])],
  wrong: [
    { project: six([repeat(6, [move(10)]), sayFor("60", 2)]), feedback: F.six.ru },
    { project: six([repeat(6, [move(TURN)]), sayFor("6", 2)]), feedback: F.say180.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 25, max: 35 }, feedback: F.six },
    { kind: "said", scenario: "run", sprite: "Робот", text: "180", match: "number", feedback: F.say180 },
  ],
};

export const g4_49: PrimaryLesson = {
  id: "g4-49",
  grade: 4,
  ktp: [49, 50],
  date: "2027-03-09",
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР 2: робототехника", "2-БЖБ-ға дайындық: робототехника"),
  objectives: ["4.4.1.1", "4.7.1.1", "4.7.2.1", "4.7.2.2"],
  status: "published",
  prep: { for: "sor", number: 2, section: t("4.3В Робототехника", "4.3В Робототехника") },
  tasks: [
    choice(
      "g4-49-extra",
      "4.4.1.1",
      t("Лишняя деталь", "Артық бөлшек"),
      t("Робот должен ехать по линии и остановиться у стены, не касаясь её. Какая деталь его модели НЕ нужна?", "Робот сызықпен жүріп, қабырғаға тимей тоқтауы керек. Оның моделіне қай бөлшек КЕРЕК ЕМЕС?"),
      [
        ["touch", t("Датчик касания", "Жанасу датчигі")],
        ["colour", t("Датчик цвета", "Түс датчигі")],
        ["sonar", t("Ультразвуковой датчик", "Ультрадыбыс датчигі")],
      ],
      "touch",
      t("Линию видит датчик цвета, стену издалека — ультразвук. А чему нужен удар?", "Сызықты түс датчигі көреді, қабырғаны алыстан — ультрадыбыс. Ал соқтығысу кімге керек?"),
    ),
    mount,
    route,
    choice(
      "g4-49-sonar-q",
      "4.7.2.1",
      t("Как работает ультразвук", "Ультрадыбыс қалай жұмыс істейді"),
      t("Как ультразвуковой датчик узнаёт расстояние?", "Ультрадыбыс датчигі қашықтықты қалай біледі?"),
      [
        ["echo", t("Посылает звук и ждёт эхо", "Дыбыс жіберіп, жаңғырықты күтеді")],
        ["colour", t("Смотрит на цвет стены", "Қабырғаның түсіне қарайды")],
        ["press", t("Ждёт, пока его нажмут", "Басылғанын күтеді")],
      ],
      "echo",
      t("Летучая мышь находит дорогу в темноте так же. Чем она «смотрит»?", "Жарқанат қараңғыда жолды осылай табады. Ол немен «қарайды»?"),
    ),
    sonar,
    rotations,
  ],
};
