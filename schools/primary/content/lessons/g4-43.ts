import {
  LIBRARY_COSTUMES as C, changeX, forever, goTo, ifThen, keyPressed, move, pointIn, repeat, turnLeft, turnRight, whenFlag, whenKey,
  type Block,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { garage, keepName, robot } from "./scenes";

/**
 * 4 класс, КТП 43–44, 16.02.2027 — «Робототехника».
 *   4.7.1.1 создавать программу для управления роботом
 *
 * Three ways to control a robot: a route it drives by itself, a remote
 * (keys), and a patrol made of loops inside a loop. The motor is the same
 * as in grade 3 — «повторить N · идти S» — so speed and distance stay visible.
 */

const O = "4.7.1.1";
const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];

const F = {
  motor: t("Робот едет мотором: «повторить … раз» и внутри «идти … шагов».", "Робот мотормен жүреді: «… рет қайталау» және ішінде «… қадамға жылжу»."),
  leg1: t("Сначала робот едет вправо 200 шагов — до x: 30.", "Алдымен робот оңға 200 қадам жүреді — x: 30-ға дейін."),
  turn: t("Потом робот поворачивает налево — вверх, к гаражу.", "Содан кейін робот солға — жоғары, гаражға қарай бұрылады."),
  park: t("После поворота робот едет 120 шагов вверх и заезжает в гараж (y: 20).", "Бұрылғаннан кейін робот 120 қадам жоғары жүріп, гаражға кіреді (y: 20)."),
  fwd: t("Стрелка вправо должна везти робота вперёд.", "Оң жақ нұсқар роботты алға апаруы керек."),
  back: t("Стрелка влево должна везти робота назад.", "Сол жақ нұсқар роботты артқа апаруы керек."),
  corner1: t("Робот не доехал до первого угла (x: 0, y: -100). Сторона квадрата — 100 шагов.", "Робот бірінші бұрышқа (x: 0, y: -100) жетпеді. Шаршының қабырғасы — 100 қадам."),
  corner2: t("После поворота робот должен доехать до второго угла (x: 0, y: 0). Поворот — налево на 90.", "Бұрылғаннан кейін робот екінші бұрышқа (x: 0, y: 0) жетуі керек. Бұрылыс — солға 90."),
  home: t("Робот должен объехать все 4 стороны и вернуться на старт (x: -100, y: -100).", "Робот 4 қабырғаны айналып, бастапқы орынға (x: -100, y: -100) оралуы керек."),
  nested: t("Здесь повторяется «сторона и поворот». Положи их в «повторить 4 раза».", "Мұнда «қабырға және бұрылыс» қайталанады. Оларды «4 рет қайталау» ішіне сал."),
};

const toGarage = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(-170, -100, [[whenFlag(), goTo(-170, -100), pointIn(90), ...script]], { rotationStyle: "all around" }), garage(30, 20)],
});

const route: ScratchTask = {
  id: "g4-43-route",
  kind: "scratch",
  objective: O,
  title: t("Маршрут в гараж", "Гаражға бару жолы"),
  prompt: t(
    "Робот стоит на x: -170 и смотрит вправо. Гараж — на x: 30, y: 20. Программа: проехать 200 шагов вправо, повернуть налево на 90 градусов и проехать 120 шагов вверх. Используй мотор.",
    "Робот x: -170-де тұр және оңға қарайды. Гараж — x: 30, y: 20-да. Бағдарлама: оңға 200 қадам жүру, солға 90 градусқа бұрылу және жоғары 120 қадам жүру. Моторды қолдан.",
  ),
  starter: toGarage([]),
  reference: toGarage([repeat(20, [move(10)]), turnLeft(90), repeat(12, [move(10)])]),
  also: [
    toGarage([repeat(10, [move(20)]), turnLeft(90), repeat(6, [move(20)])]),
    toGarage([repeat(20, [move(10)]), turnRight(270), repeat(12, [move(10)])]),
  ],
  wrong: [
    { project: toGarage([move(200), turnLeft(90), move(120)]), feedback: F.motor.ru },
    { project: toGarage([repeat(15, [move(10)]), turnLeft(90), repeat(12, [move(10)])]), feedback: F.leg1.ru },
    { project: toGarage([repeat(20, [move(10)]), turnRight(90), repeat(12, [move(10)])]), feedback: F.turn.ru },
    { project: toGarage([repeat(20, [move(10)]), turnLeft(90), repeat(6, [move(10)])]), feedback: F.park.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 50 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 30, y: -100, radius: 8, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: -5, max: 5 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 20, max: 40 }, y: { min: 10, max: 30 }, feedback: F.park },
  ],
};

const remoteBot = (scripts: Block[][]) => ({ sprites: [robot(0, -60, [[whenFlag(), goTo(0, -60), pointIn(90)], ...scripts])] });
const press = (key: "right arrow" | "left arrow", id: string) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 2 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: 5 }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 2 }],
});

const remote: ScratchTask = {
  id: "g4-43-remote",
  kind: "scratch",
  objective: O,
  title: t("Пульт управления", "Басқару пульті"),
  prompt: t(
    "Сделай пульт: стрелка вправо — робот едет вперёд на 10 шагов, стрелка влево — назад на 10 шагов.",
    "Пульт жаса: оң жақ нұсқар — робот 10 қадам алға жүреді, сол жақ нұсқар — 10 қадам артқа.",
  ),
  starter: remoteBot([]),
  reference: remoteBot([[whenKey("right arrow"), move(10)], [whenKey("left arrow"), move(-10)]]),
  also: [
    remoteBot([[whenKey("right arrow"), changeX(10)], [whenKey("left arrow"), changeX(-10)]]),
    remoteBot([[whenFlag(), forever([ifThen(keyPressed("right arrow"), [move(10)]), ifThen(keyPressed("left arrow"), [move(-10)])])]]),
  ],
  wrong: [
    { project: remoteBot([[whenKey("left arrow"), move(-10)]]), feedback: F.fwd.ru },
    { project: remoteBot([[whenKey("right arrow"), move(10)], [whenKey("left arrow"), move(10)]]), feedback: F.back.ru },
  ],
  scenarios: [press("right arrow", "right"), press("left arrow", "left")],
  checks: [
    keepName("Робот"),
    { kind: "moved", scenario: "right", sprite: "Робот", dx: { min: 5 }, feedback: F.fwd },
    { kind: "moved", scenario: "left", sprite: "Робот", dx: { max: -5 }, feedback: F.back },
  ],
};

const side = [repeat(10, [move(10)]), turnLeft(90)];
const room = (script: Block[]) => ({
  sprites: [robot(-100, -100, [[whenFlag(), goTo(-100, -100), pointIn(90), ...script]], { rotationStyle: "all around" })],
});

const patrol: ScratchTask = {
  id: "g4-43-patrol",
  kind: "scratch",
  objective: O,
  title: t("Робот-охранник", "Күзетші робот"),
  prompt: t(
    "Робот-охранник объезжает комнату по квадрату со стороной 100 шагов и возвращается на старт. Сторона — мотор «повторить 10 раз · идти 10 шагов», в углу — поворот налево на 90. Всё это повторяется 4 раза: цикл в цикле.",
    "Күзетші робот бөлмені қабырғасы 100 қадам шаршымен айналып, бастапқы орынға оралады. Қабырға — «10 рет қайталау · 10 қадамға жылжу» моторы, бұрышта — солға 90 бұрылу. Мұның бәрі 4 рет қайталанады: цикл ішіндегі цикл.",
  ),
  starter: room([]),
  reference: room([repeat(4, side)]),
  also: [room([repeat(4, [repeat(5, [move(20)]), turnLeft(90)])])],
  wrong: [
    { project: room([...side, ...side, ...side, ...side]), feedback: F.nested.ru },
    { project: room([repeat(4, [repeat(10, [move(10)]), turnRight(90)])]), feedback: F.corner2.ru },
    { project: room([repeat(3, side)]), feedback: F.home.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Робот"),
    { kind: "maxBlocks", max: 7, sprite: "Робот", feedback: F.nested },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 0, y: -100, radius: 6, feedback: F.corner1 },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 0, y: 0, radius: 6, feedback: F.corner2 },
    { kind: "reached", scenario: "run", sprite: "Робот", x: -100, y: 0, radius: 6, feedback: F.home },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -106, max: -94 }, y: { min: -106, max: -94 }, feedback: F.home },
  ],
};

export const g4_43: PrimaryLesson = {
  id: "g4-43",
  grade: 4,
  ktp: [43, 44],
  date: "2027-02-16",
  icon: "🎮",
  title: t("Программа управления роботом", "Роботты басқару бағдарламасы"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g4-43-learn",
      O,
      t("Как управлять роботом", "Роботты қалай басқаруға болады"),
      [
        t("Робот выполняет команды: ехать вперёд, повернуть, остановиться. Мотор — это цикл «повторить N раз · идти S шагов».", "Робот командаларды орындайды: алға жүру, бұрылу, тоқтау. Мотор — «N рет қайталау · S қадамға жылжу» циклі."),
        t("Маршрут — программа, по которой робот едет сам. Пульт — программа, которая ждёт нажатия клавиш.", "Маршрут — робот өзі жүретін бағдарлама. Пульт — пернелердің басылуын күтетін бағдарлама."),
        t("Если движение повторяется (4 стороны квадрата), положи его в цикл. Цикл внутри цикла — нормально!", "Қозғалыс қайталанса (шаршының 4 қабырғасы), оны циклге сал. Цикл ішіндегі цикл — қалыпты нәрсе!"),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторить (4) раз\n  повторить (10) раз\n    идти (10) шагов\n  конец\n  повернуть влево на (90) градусов\nконец") },
    ),
    order(
      "g4-43-plan",
      O,
      t("План программы", "Бағдарлама жоспары"),
      t("Робот едет в гараж за углом. Расставь команды по порядку.", "Робот бұрыштағы гаражға барады. Командаларды ретімен қой."),
      [
        ["flag", t("Когда нажали флажок", "Жалауша басылғанда")],
        ["start", t("Встать на старт, смотреть вправо", "Бастапқы орынға тұру, оңға қарау")],
        ["drive1", t("Проехать до угла", "Бұрышқа дейін жүру")],
        ["turn", t("Повернуть налево", "Солға бұрылу")],
        ["drive2", t("Проехать до гаража", "Гаражға дейін жүру")],
      ],
      t("Программа начинается с события. Сначала робот должен оказаться на старте.", "Бағдарлама оқиғадан басталады. Алдымен робот бастапқы орында болуы керек."),
    ),
    route,
    remote,
    choice(
      "g4-43-turn",
      O,
      t("Куда повернёт?", "Қайда бұрылады?"),
      t("Робот смотрит вправо и поворачивает налево на 90 градусов. Куда он теперь смотрит?", "Робот оңға қарап тұр және солға 90 градусқа бұрылады. Енді ол қайда қарайды?"),
      [
        ["up", t("Вверх", "Жоғары")],
        ["down", t("Вниз", "Төмен")],
        ["left", t("Влево", "Солға")],
      ],
      "up",
      t("Представь, что ты робот и смотришь вправо. Повернись налево на четверть круга.", "Өзіңді оңға қарап тұрған робот деп елестет. Солға шеңбердің төрттен біріне бұрыл."),
    ),
    patrol,
  ],
};
