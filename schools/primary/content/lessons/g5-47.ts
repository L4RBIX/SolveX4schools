import {
  distanceTo, goTo, lt, move, pointIn, repeat, repeatUntil, say, sayFor, touching, touchingColor, turnLeft, turnRight, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, match, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, line, robot, wall } from "./scenes";

/**
 * 5 класс, КТП 47–48, 02.03.2027 — «Повторение» по разделу 5.3В
 * «Моделирование и программирование в Робототехнике». The five robotics
 * objectives again, in new settings: a square patrol, a blue strip to ignore
 * before the green finish, and a trip to the wall and back home.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const GREEN = "#22a845";
const BLUE = "#2f6fe0";
const RED = "#e5322d";

const F = {
  square: t("Квадрат — 4 одинаковые стороны. Сторона: мотор на 100 шагов и поворот налево. Положи её в «повторить 4 раза».", "Шаршы — 4 бірдей қабырға. Қабырға: 100 қадамға мотор және солға бұрылу. Оны «4 рет қайталау» ішіне сал."),
  corner: t("Первая сторона — 100 шагов вправо, потом налево: робот должен побывать в x: 0, y: 50.", "Бірінші қабырға — оңға 100 қадам, содан кейін солға: робот x: 0, y: 50-де болуы керек."),
  back: t("Обойдя квадрат, робот возвращается на старт (x: -100, y: -50) и смотрит вправо.", "Шаршыны айналып шыққан соң робот бастауға (x: -100, y: -50) оралып, оңға қарайды."),
  colour: t("Нужен датчик цвета: «касается цвета [зелёный]?».", "Түс датчигі керек: «[жасыл] түсіне тиді ме?»."),
  green: t("Синяя полоса — это вода, не финиш. Робот едет дальше и останавливается на зелёной линии.", "Көк жолақ — бұл су, мәре емес. Робот әрі қарай жүріп, жасыл сызықта тоқтайды."),
  finish: t("На финише робот говорит «Финиш!».", "Мәреде робот «Мәре!» дейді."),
  sensors: t("Здесь два датчика: ультразвук до стены и датчик цвета для красной линии дома.", "Мұнда екі датчик: қабырғаға дейін ультрадыбыс және үйдегі қызыл сызыққа түс датчигі."),
  toWall: t("Сначала робот едет к стене, пока до неё не меньше 60 шагов, — до x: 110.", "Алдымен робот қабырғаға дейін 60 қадамнан аз қалғанша жүреді — x: 110-ға дейін."),
  home: t("Потом разворот и обратно, пока датчик цвета не увидит красную линию, — робот встаёт около x: -100.", "Содан кейін бұрылып, түс датчигі қызыл сызықты көргенше кері — робот шамамен x: -100-де тоқтайды."),
  said: t("Дома робот говорит «Дома».", "Үйде робот «Үйде» дейді."),
};

const square = (script: Block[]) => ({
  sprites: [robot(-100, -50, [[whenFlag(), goTo(-100, -50), pointIn(90), ...script]], { rotationStyle: "all around" })],
});
const side = [repeat(10, [move(10)]), turnLeft(90)];

const patrol: ScratchTask = {
  id: "g5-47-patrol",
  kind: "scratch",
  objective: "5.7.2.1",
  title: t("Патруль по квадрату", "Шаршымен күзет"),
  prompt: t(
    "Робот-охранник обходит квадрат со стороной 100 шагов против часовой стрелки и возвращается на старт. Используй цикл, а сторону — мотором.",
    "Күзетші робот қабырғасы 100 қадам шаршыны сағат тіліне қарсы айналып, бастауға оралады. Цикл қолдан, ал қабырғаны — мотормен.",
  ),
  starter: square([]),
  reference: square([repeat(4, side)]),
  also: [square([repeat(4, [repeat(4, [move(25)]), turnRight(-90)])])],
  wrong: [
    { project: square([...side, ...side, ...side, ...side]), feedback: F.square.ru },
    { project: square([repeat(4, [repeat(10, [move(10)]), turnRight(90)])]), feedback: F.corner.ru },
    { project: square([repeat(3, side)]), feedback: F.back.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Робот"),
    { kind: "maxBlocks", max: 9, sprite: "Робот", feedback: F.square },
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.square },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 0, y: 50, radius: 6, feedback: F.corner },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -106, max: -94 }, y: { min: -56, max: -44 }, direction: { min: 85, max: 95 }, feedback: F.back },
  ],
};

const FINISH = ["Финиш!", "Мәре!"];
const race = (script: Block[]) => ({
  sprites: [robot(-180, 0, [[whenFlag(), goTo(-180, 0), pointIn(90), ...script]]), line("blue", -60, "Вода"), line("green", 100, "Финиш")],
});

const finish: ScratchTask = {
  id: "g5-47-finish",
  kind: "scratch",
  objective: "5.7.2.2",
  title: t("До зелёного финиша", "Жасыл мәреге дейін"),
  prompt: t(
    "На пути робота синяя полоса воды, а за ней зелёная линия финиша. Робот едет по 5 шагов, пока датчик цвета не увидит зелёный, и говорит «Финиш!».",
    "Робот жолында көк су жолағы, ал одан кейін жасыл мәре сызығы бар. Робот түс датчигі жасылды көргенше 5 қадамнан жүріп, «Мәре!» дейді.",
  ),
  starter: race([]),
  reference: race([repeatUntil(touchingColor(GREEN), [move(5)]), say("Финиш!")]),
  also: [race([repeatUntil(touching("Финиш"), [move(4)]), sayFor("Мәре!", 2)])],
  wrong: [
    { project: race([repeat(46, [move(5)]), say("Финиш!")]), feedback: F.colour.ru },
    { project: race([repeatUntil(touchingColor(BLUE), [move(5)]), say("Финиш!")]), feedback: F.green.ru },
    { project: race([repeatUntil(touchingColor(GREEN), [move(5)])]), feedback: F.finish.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.colour },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 35, max: 65 }, feedback: F.green },
    { kind: "said", scenario: "run", sprite: "Робот", text: FINISH, feedback: F.finish },
  ],
};

const HOME = ["Дома", "Үйде"];
const trip = (script: Block[]) => ({
  sprites: [robot(-30, -40, [[whenFlag(), goTo(-30, -40), pointIn(90), ...script]]), line("red", -150, "Дом"), wall(170, -40)],
});
const there = repeatUntil(lt(distanceTo("Стена"), 60), [move(5)]);

const roundTrip: ScratchTask = {
  id: "g5-47-trip",
  kind: "scratch",
  objective: "5.7.2.3",
  title: t("К стене и домой", "Қабырғаға және үйге"),
  prompt: t(
    "Робот едет к стене, пока ультразвук не покажет меньше 60. Потом разворачивается (налево на 180) и едет назад, пока датчик цвета не увидит красную линию дома. Дома говорит «Дома».",
    "Робот ультрадыбыс 60-тан аз көрсеткенше қабырғаға қарай жүреді. Содан кейін бұрылып (солға 180), түс датчигі үйдегі қызыл сызықты көргенше кері жүреді. Үйде «Үйде» дейді.",
  ),
  starter: trip([]),
  reference: trip([there, turnLeft(180), repeatUntil(touchingColor(RED), [move(5)]), say("Дома")]),
  also: [trip([there, pointIn(-90), repeatUntil(touching("Дом"), [move(5)]), sayFor("Үйде", 2)])],
  wrong: [
    { project: trip([repeat(28, [move(5)]), turnLeft(180), repeatUntil(touchingColor(RED), [move(5)]), say("Дома")]), feedback: F.sensors.ru },
    { project: trip([repeatUntil(lt(distanceTo("Стена"), 150), [move(5)]), turnLeft(180), repeatUntil(touchingColor(RED), [move(5)]), say("Дома")]), feedback: F.toWall.ru },
    { project: trip([there, turnLeft(180), repeat(10, [move(5)]), say("Дома")]), feedback: F.sensors.ru },
    { project: trip([there, turnLeft(180), repeatUntil(touchingColor(RED), [move(5)])]), feedback: F.said.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.sensors },
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.sensors },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 112, y: -40, radius: 8, feedback: F.toWall },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -115, max: -85 }, feedback: F.home },
    { kind: "said", scenario: "run", sprite: "Робот", text: HOME, feedback: F.said },
  ],
};

export const g5_47: PrimaryLesson = {
  id: "g5-47",
  grade: 5,
  ktp: [47, 48],
  date: "2027-03-02",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: свой робот, циклы, датчики", "Қайталау: өз роботың, циклдер, датчиктер"),
  objectives: ["5.7.1.1", "5.7.1.2", "5.7.2.1", "5.7.2.2", "5.7.2.3"],
  status: "published",
  tasks: [
    match(
      "g5-47-robots",
      "5.7.1.1",
      t("Задача → робот", "Есеп → робот"),
      t("Соедини задачу с роботом, которого для неё стоит собрать.", "Есепті оған құрастыруға тұрарлық роботпен сәйкестендір."),
      [
        ["guard", t("Обходить школьный коридор по кругу", "Мектеп дәлізін айналып жүру"), t("моторы + цикл", "моторлар + цикл")],
        ["sorter", t("Раскладывать красные и синие кубики", "Қызыл және көк текшелерді сұрыптау"), t("датчик цвета", "түс датчигі")],
        ["parking", t("Парковаться, не касаясь стены", "Қабырғаға тимей тұраққа қою"), t("ультразвуковой датчик", "ультрадыбыс датчигі")],
      ],
      t("Что роботу надо делать: просто повторять движение, различать цвета или чувствовать расстояние?", "Роботқа не істеу керек: қозғалысты жай қайталау, түстерді ажырату ма, әлде қашықтықты сезу ме?"),
    ),
    patrol,
    finish,
    choice(
      "g5-47-explain",
      "5.7.1.2",
      t("Объясни принцип", "Принципті түсіндір"),
      t("Как робот из прошлого задания понимает, что доехал до финиша?", "Алдыңғы тапсырмадағы робот мәреге жеткенін қалай түсінеді?"),
      [
        ["sensor", t("Датчик цвета видит зелёный — цикл «пока не» заканчивается, мотор останавливается", "Түс датчигі жасылды көреді — «болғанға дейін» циклі бітеді, мотор тоқтайды")],
        ["count", t("Он считает шаги", "Ол қадамдарды санайды")],
        ["blue", t("Он останавливается на любой линии", "Ол кез келген сызықта тоқтайды")],
      ],
      "sensor",
      t("Какой блок решает, когда остановиться? Что он проверяет?", "Қай блок қашан тоқтауды шешеді? Ол нені тексереді?"),
    ),
    roundTrip,
    order(
      "g5-47-present",
      "5.7.1.2",
      t("Рассказ о роботе", "Робот туралы әңгіме"),
      t("Ты представляешь робота «К стене и домой». Расставь части рассказа по порядку.", "Сен «Қабырғаға және үйге» роботын таныстырасың. Әңгіме бөліктерін ретімен қой."),
      [
        ["task", t("Задача: доехать до стены и вернуться домой", "Есеп: қабырғаға жетіп, үйге оралу")],
        ["parts", t("Детали: моторы, ультразвук, датчик цвета", "Бөлшектер: моторлар, ультрадыбыс, түс датчигі")],
        ["program", t("Программа: два цикла «пока не» и разворот между ними", "Бағдарлама: екі «болғанға дейін» циклі және олардың арасында бұрылыс")],
        ["demo", t("Запуск и показ", "Іске қосу және көрсету")],
      ],
      t("Зачем → из чего → как → покажи.", "Не үшін → неден → қалай → көрсет."),
    ),
  ],
};
