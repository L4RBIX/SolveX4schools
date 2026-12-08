import {
  LIBRARY_COSTUMES as C, distanceTo, forever, goTo, gt, ifThen, lt, move, pointIn, repeat, repeatUntil, say, sayFor, touching, variable, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { garage, keepName, robot, star, wall } from "./scenes";

/**
 * 4 класс, КТП 45–46, 23.02.2027 — «Робототехника».
 *   4.7.2.1 использовать датчик ультразвука для управления роботом
 *   4.7.2.2 организовать движение робота на заданное количество оборотов колеса
 *
 * The ultrasonic sensor is Scratch's «расстояние до [Стена]»: it measures
 * without touching, so the robot can stop short of the wall — a touch
 * sensor cannot. A wheel turn of the virtual robot is 30 steps; the lesson
 * says so up front, as a kit's manual gives the wheel's circumference.
 */

const O1 = "4.7.2.1";
const O2 = "4.7.2.2";
const TURN = 30;

const F = {
  sonar: t("Нужен ультразвуковой датчик: «расстояние до [Стена]» из «Сенсорлер».", "Ультрадыбыс датчигі керек: «Сенсорлер» бөліміндегі «[Стена] дейінгі қашықтық»."),
  stop100: t("Робот должен остановиться, когда до стены меньше 100 шагов, — около x: 50.", "Қабырғаға дейін 100 қадамнан аз қалғанда робот тоқтауы керек — шамамен x: 50-де."),
  crash: t("Робот подъехал к стене слишком близко. Датчик касания ждёт удара — а ультразвук видит издалека.", "Робот қабырғаға тым жақын келді. Жанасу датчигі соқтығысуды күтеді — ал ультрадыбыс алыстан көреді."),
  motor: t("Колёса крутит мотор: «повторить … раз» и внутри «идти … шагов».", "Дөңгелекті мотор айналдырады: «… рет қайталау» және ішінде «… қадамға жылжу»."),
  five: t("Один оборот колеса — 30 шагов. Робот должен проехать 5 оборотов: от x: -150 до x: 0.", "Дөңгелектің бір айналымы — 30 қадам. Робот 5 айналым жүруі керек: x: -150-ден x: 0-ге дейін."),
  park: t("До гаража 240 шагов. Сколько это оборотов по 30 шагов? Робот должен встать в гараж (x: 90).", "Гаражға дейін 240 қадам. Бұл 30 қадамнан неше айналым? Робот гаражға (x: 90) тұруы керек."),
  say8: t("Робот должен сказать, сколько оборотов он сделал: 8.", "Робот неше айналым жасағанын айтуы керек: 8."),
};

const toWall = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), wall(150, 0)],
});

const sonar: ScratchTask = {
  id: "g4-45-sonar",
  kind: "scratch",
  objective: O1,
  title: t("Стоп за 100 шагов", "100 қадам бұрын тоқта"),
  prompt: t(
    "Робот едет к стене по 5 шагов и останавливается, когда ультразвуковой датчик покажет меньше 100 шагов до стены. Стену касаться нельзя!",
    "Робот қабырғаға қарай 5 қадамнан жүреді және ультрадыбыс датчигі қабырғаға дейін 100 қадамнан аз көрсеткенде тоқтайды. Қабырғаға тиюге болмайды!",
  ),
  starter: toWall([]),
  reference: toWall([repeatUntil(lt(distanceTo("Стена"), 100), [move(5)])]),
  also: [
    toWall([forever([ifThen(gt(distanceTo("Стена"), 100), [move(5)])])]),
    toWall([repeatUntil(lt(distanceTo("Стена"), 100), [move(2)]), say("Стоп")]),
  ],
  wrong: [
    { project: toWall([repeatUntil(touching("Стена"), [move(5)])]), feedback: F.sonar.ru },
    { project: toWall([repeatUntil(lt(distanceTo("Стена"), 30), [move(5)])]), feedback: F.crash.ru },
    { project: toWall([repeatUntil(lt(distanceTo("Стена"), 200), [move(5)])]), feedback: F.stop100.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.sonar },
    { kind: "visits", scenario: "run", sprite: "Робот", x: { min: 80 }, max: 0, feedback: F.crash },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 45, max: 60 }, feedback: F.stop100 },
  ],
};

const line = (script: Block[], variables: Record<string, number> = { обороты: 5 }) => ({
  variables,
  sprites: [robot(-150, -40, [[whenFlag(), goTo(-150, -40), pointIn(90), ...script]]), star(0, 60)],
});

const fiveTurns: ScratchTask = {
  id: "g4-45-turns",
  kind: "scratch",
  objective: O2,
  title: t("5 оборотов колеса", "Дөңгелектің 5 айналымы"),
  prompt: t(
    "Один оборот колеса — 30 шагов. Пусть робот проедет ровно 5 оборотов (в переменной «обороты» уже лежит 5) и остановится под звездой.",
    "Дөңгелектің бір айналымы — 30 қадам. Робот дәл 5 айналым жүріп («обороты» айнымалысында 5 тұр), жұлдыздың астында тоқтасын.",
  ),
  starter: line([]),
  reference: line([repeat(variable("обороты"), [move(TURN)])]),
  also: [line([repeat(5, [move(TURN)])]), line([repeat(15, [move(10)])])],
  wrong: [
    { project: line([move(150)]), feedback: F.motor.ru },
    { project: line([repeat(5, [move(10)])]), feedback: F.five.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -5, max: 5 }, feedback: F.five },
  ],
};

const toGarage = (script: Block[]) => ({
  sprites: [robot(-150, -50, [[whenFlag(), goTo(-150, -50), pointIn(90), ...script]]), garage(90, -50)],
});

const howMany: ScratchTask = {
  id: "g4-45-garage",
  kind: "scratch",
  objective: O2,
  title: t("Сколько оборотов до гаража?", "Гаражға дейін неше айналым?"),
  prompt: t(
    "Робот на x: -150, гараж на x: 90. Посчитай, сколько оборотов колеса (по 30 шагов) нужно до гаража. Пусть робот проедет их и скажет число оборотов.",
    "Робот x: -150-де, гараж x: 90-да. Гаражға дейін дөңгелектің неше айналымы (30 қадамнан) керек екенін есепте. Робот соларды жүріп, айналым санын айтсын.",
  ),
  starter: toGarage([]),
  reference: toGarage([repeat(8, [move(TURN)]), sayFor("8", 2)]),
  also: [toGarage([repeat(8, [move(TURN)]), say("8 оборотов")]), toGarage([repeat(24, [move(10)]), say("8 айналым")])],
  wrong: [
    { project: toGarage([repeat(6, [move(TURN)]), sayFor("6", 2)]), feedback: F.park.ru },
    { project: toGarage([repeat(8, [move(TURN)])]), feedback: F.say8.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 85, max: 95 }, feedback: F.park },
    { kind: "said", scenario: "run", sprite: "Робот", text: "8", match: "number", feedback: F.say8 },
  ],
};

export const g4_45: PrimaryLesson = {
  id: "g4-45",
  grade: 4,
  ktp: [45, 46],
  date: "2027-02-23",
  icon: "📡",
  title: t("Ультразвук и обороты колеса", "Ультрадыбыс және дөңгелек айналымы"),
  objectives: [O1, O2],
  status: "published",
  tasks: [
    learn(
      "g4-45-learn",
      O1,
      t("Датчик ультразвука и колесо", "Ультрадыбыс датчигі және дөңгелек"),
      [
        t("Ультразвуковой датчик посылает звук и ловит эхо — так он узнаёт расстояние до препятствия, не касаясь его.", "Ультрадыбыс датчигі дыбыс жіберіп, жаңғырықты ұстайды — осылай ол кедергіге тимей-ақ қашықтықты біледі."),
        t("В Scratch это блок «расстояние до [Стена]». «Ехать, пока расстояние не станет меньше 100» — и робот остановится заранее.", "Scratch-та бұл «[Стена] дейінгі қашықтық» блогы. «Қашықтық 100-ден аз болғанға дейін жүру» — сонда робот алдын ала тоқтайды."),
        t("За один оборот колесо проезжает свою длину окружности. У нашего робота это 30 шагов: 4 оборота — 120 шагов.", "Бір айналымда дөңгелек өз шеңберінің ұзындығындай жүреді. Біздің роботта бұл 30 қадам: 4 айналым — 120 қадам."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторять пока не <(расстояние до [Стена v]) < [100]>\n  идти (5) шагов\nконец") },
    ),
    choice(
      "g4-45-where",
      O1,
      t("Где остановится?", "Қайда тоқтайды?"),
      t("Робот едет, пока расстояние до стены больше 50. Стена на расстоянии 200. Сколько он проедет?", "Робот қабырғаға дейінгі қашықтық 50-ден көп болғанша жүреді. Қабырға 200 қашықтықта. Ол қанша жүреді?"),
      [
        ["150", t("Около 150 шагов", "Шамамен 150 қадам")],
        ["200", t("200 шагов, до самой стены", "200 қадам, қабырғаның өзіне дейін")],
        ["50", t("50 шагов", "50 қадам")],
      ],
      "150",
      t("Робот останавливается, когда до стены остаётся 50. Сколько он проехал из 200?", "Қабырғаға 50 қалғанда робот тоқтайды. 200-дің қаншасын жүрді?"),
    ),
    sonar,
    choice(
      "g4-45-count",
      O2,
      t("Обороты в шаги", "Айналымды қадамға"),
      t("Колесо за оборот проезжает 30 шагов. Сколько шагов робот проедет за 6 оборотов?", "Дөңгелек бір айналымда 30 қадам жүреді. 6 айналымда робот неше қадам жүреді?"),
      [
        ["180", t("180 шагов", "180 қадам")],
        ["36", t("36 шагов", "36 қадам")],
        ["5", t("5 шагов", "5 қадам")],
      ],
      "180",
      t("Каждый оборот — ещё 30 шагов. Сложи 6 раз по 30 — или умножь.", "Әр айналым — тағы 30 қадам. 30-ды 6 рет қос — немесе көбейт."),
    ),
    fiveTurns,
    howMany,
  ],
};
