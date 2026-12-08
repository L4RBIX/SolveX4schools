import {
  distanceTo, goTo, lt, move, pointIn, repeat, repeatUntil, say, sayFor, touching, touchingColor, turnLeft, turnRight, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, emoji, learn, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, line, robot, star, wall } from "./scenes";

/**
 * 5 класс, КТП 45–46, 23.02.2027 — «Моделирование и программирование в Робототехнике».
 *   5.7.2.1 использовать циклы для организации движения робота
 *   5.7.2.2 использовать датчик цвета для управления роботом
 *   5.7.2.3 создавать программу для робота с использованием нескольких датчиков
 *
 * The colour sensor is «касается цвета [ ]?» against a painted line; the
 * grader samples real pixels, so the robot stops where its body meets the
 * paint, not at a coordinate the child could hard-code without the sensor.
 */

const O1 = "5.7.2.1";
const O2 = "5.7.2.2";
const O3 = "5.7.2.3";
const RED = "#e5322d";
const YELLOW = "#f5c400";

const F = {
  colour: t("Нужен датчик цвета: «касается цвета [красный]?» из «Сенсорлер».", "Түс датчигі керек: «Сенсорлер» бөліміндегі «[қызыл] түсіне тиді ме?»."),
  stopRed: t("Робот должен остановиться на красной линии, а не раньше и не дальше.", "Робот қызыл сызықта тоқтауы керек, одан ерте де, әрі де емес."),
  stairs: t("Ступенька — вперёд 60, налево, вверх 40, направо. Она повторяется 3 раза — положи её в цикл.", "Баспалдақ — алға 60, солға, жоғары 40, оңға. Ол 3 рет қайталанады — оны циклге сал."),
  step1: t("Первая ступенька: робот едет вперёд 60 шагов — до x: -90.", "Бірінші баспалдақ: робот алға 60 қадам жүреді — x: -90-ға дейін."),
  top: t("После трёх ступенек робот должен быть наверху: x: 30, y: 20, и смотреть вправо.", "Үш баспалдақтан кейін робот жоғарыда болуы керек: x: 30, y: 20, және оңға қарауы керек."),
  both: t("Здесь нужны два датчика: цвета (жёлтая линия) и ультразвук (стена).", "Мұнда екі датчик керек: түс (сары сызық) және ультрадыбыс (қабырға)."),
  slow: t("На жёлтой линии робот говорит «Медленно».", "Сары сызықта робот «Баяу» дейді."),
  stop: t("Робот должен встать, когда до стены меньше 60 шагов, — около x: 90.", "Қабырғаға дейін 60 қадамнан аз қалғанда робот тоқтауы керек — шамамен x: 90-да."),
};

const toRed = (script: Block[]) => ({
  sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), line("red", 100, "Линия")],
});

const redLine: ScratchTask = {
  id: "g5-45-red",
  kind: "scratch",
  objective: O2,
  title: t("Стоп на красной", "Қызылда тоқта"),
  prompt: t(
    "Робот едет по 5 шагов, пока датчик цвета не увидит красную линию, и останавливается на ней. Линию могут передвинуть — работай датчиком, а не числом шагов.",
    "Робот түс датчигі қызыл сызықты көргенше 5 қадамнан жүріп, оның үстінде тоқтайды. Сызықты жылжытуы мүмкін — қадам санымен емес, датчикпен жұмыс істе.",
  ),
  starter: toRed([]),
  reference: toRed([repeatUntil(touchingColor(RED), [move(5)])]),
  also: [toRed([repeatUntil(touching("Линия"), [move(5)]), say("Стоп")]), toRed([repeatUntil(touchingColor(RED), [move(3)])])],
  wrong: [
    { project: toRed([repeat(44, [move(5)])]), feedback: F.colour.ru },
    { project: toRed([repeatUntil(touchingColor(YELLOW), [move(5)])]), feedback: F.stopRed.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.colour },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 35, max: 65 }, feedback: F.stopRed },
  ],
};

const forward = (n: number) => repeat(n, [move(10)]);
const step = [forward(6), turnLeft(90), forward(4), turnRight(90)];
const climb = (script: Block[]) => ({
  sprites: [robot(-150, -100, [[whenFlag(), goTo(-150, -100), pointIn(90), ...script]], { rotationStyle: "all around" }), star(30, 60)],
});

const stairs: ScratchTask = {
  id: "g5-45-stairs",
  kind: "scratch",
  objective: O1,
  title: t("Лестница", "Баспалдақ"),
  prompt: t(
    "Робот поднимается по лестнице из 3 ступенек. Одна ступенька: вперёд 60 шагов, налево на 90, вверх 40 шагов, направо на 90. Используй цикл — и мотор внутри него.",
    "Робот 3 баспалдақты сатымен көтеріледі. Бір баспалдақ: алға 60 қадам, солға 90, жоғары 40 қадам, оңға 90. Цикл қолдан — және оның ішінде мотор.",
  ),
  starter: climb([]),
  reference: climb([repeat(3, step)]),
  also: [climb([repeat(3, [repeat(3, [move(20)]), turnLeft(90), repeat(2, [move(20)]), turnRight(90)])])],
  wrong: [
    { project: climb([...step, ...step, ...step]), feedback: F.stairs.ru },
    { project: climb([repeat(3, [forward(4), turnLeft(90), forward(4), turnRight(90)])]), feedback: F.step1.ru },
    { project: climb([repeat(2, step)]), feedback: F.top.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Робот"),
    { kind: "maxBlocks", max: 10, sprite: "Робот", feedback: F.stairs },
    { kind: "reached", scenario: "run", sprite: "Робот", x: -90, y: -100, radius: 6, feedback: F.step1 },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 24, max: 36 }, y: { min: 14, max: 26 }, direction: { min: 85, max: 95 }, feedback: F.top },
  ],
};

const SLOW = ["Медленно", "Баяу"];
const twoSensors = (script: Block[]) => ({
  sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), line("yellow", -20, "Линия"), wall(150, 0)],
});

const both: ScratchTask = {
  id: "g5-45-both",
  kind: "scratch",
  objective: O3,
  title: t("Два датчика", "Екі датчик"),
  prompt: t(
    "Робот едет быстро (10 шагов), пока датчик цвета не увидит жёлтую линию. Там он говорит «Медленно» и дальше едет по 2 шага, пока ультразвук не покажет меньше 60 до стены.",
    "Робот түс датчигі сары сызықты көргенше жылдам (10 қадам) жүреді. Онда «Баяу» деп, ультрадыбыс қабырғаға дейін 60-тан аз көрсеткенше 2 қадамнан жүреді.",
  ),
  starter: twoSensors([]),
  reference: twoSensors([
    repeatUntil(touchingColor(YELLOW), [move(10)]),
    say("Медленно"),
    repeatUntil(lt(distanceTo("Стена"), 60), [move(2)]),
  ]),
  also: [
    twoSensors([
      repeatUntil(touchingColor(YELLOW), [move(10)]),
      sayFor("Баяу", 1),
      repeatUntil(lt(distanceTo("Стена"), 60), [move(2)]),
    ]),
  ],
  wrong: [
    { project: twoSensors([repeatUntil(lt(distanceTo("Стена"), 60), [move(2)])]), feedback: F.both.ru },
    { project: twoSensors([repeatUntil(touchingColor(YELLOW), [move(10)]), repeatUntil(lt(distanceTo("Стена"), 60), [move(2)])]), feedback: F.slow.ru },
    { project: twoSensors([repeatUntil(touchingColor(YELLOW), [move(10)]), say("Медленно"), repeat(10, [move(2)])]), feedback: F.both.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_touchingcolor", sprite: "Робот", feedback: F.both },
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.both },
    { kind: "said", scenario: "run", sprite: "Робот", text: SLOW, where: { x: { min: -90, max: 10 } }, feedback: F.slow },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 85, max: 95 }, feedback: F.stop },
  ],
};

export const g5_45: PrimaryLesson = {
  id: "g5-45",
  grade: 5,
  ktp: [45, 46],
  date: "2027-02-23",
  icon: "🎨",
  title: t("Циклы, датчик цвета и два датчика сразу", "Циклдер, түс датчигі және бірден екі датчик"),
  objectives: [O1, O2, O3],
  status: "published",
  tasks: [
    learn(
      "g5-45-learn",
      O2,
      t("Датчик цвета", "Түс датчигі"),
      [
        t("Датчик цвета смотрит в пол и отвечает: видит он нужный цвет или нет. В Scratch это «касается цвета [ ]?».", "Түс датчигі еденге қарап, керекті түсті көріп тұр ма, жоқ па — соны айтады. Scratch-та бұл «[ ] түсіне тиді ме?»."),
        t("Цвет выбирают пипеткой: щёлкни по цвету в блоке, потом — по линии на сцене.", "Түсті тамызғышпен таңдайды: блоктағы түсті шерт, содан кейін — сахнадағы сызықты."),
        t("Несколько датчиков — несколько условий: цвет говорит «где я», ультразвук — «что впереди».", "Бірнеше датчик — бірнеше шарт: түс «мен қайдамын» дейді, ультрадыбыс — «алда не бар»."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторять пока не <касается цвета [#e5322d]?>\n  идти (5) шагов\nконец") },
    ),
    choice(
      "g5-45-colour-q",
      O2,
      t("Зачем датчик цвета?", "Түс датчигі не үшін керек?"),
      t("Для какой задачи роботу нужен именно датчик цвета?", "Қай міндет үшін роботқа дәл түс датчигі керек?"),
      [
        ["line", t("Ехать по чёрной линии на белом полу", "Ақ едендегі қара сызықпен жүру")],
        ["wall", t("Не врезаться в стену в темноте", "Қараңғыда қабырғаға соқпау")],
        ["button", t("Узнать, что нажали кнопку", "Түйменің басылғанын білу")],
      ],
      "line",
      t("Датчик цвета различает цвета под собой. Где в задаче нужен цвет?", "Түс датчигі астындағы түстерді ажыратады. Міндетте түс қай жерде керек?"),
    ),
    redLine,
    stairs,
    match(
      "g5-45-sensors",
      O3,
      t("Какие датчики нужны?", "Қай датчиктер керек?"),
      t("Соедини задачу с набором датчиков.", "Міндетті датчиктер жиынымен сәйкестендір."),
      [
        ["follow", t("Ехать по линии и остановиться перед препятствием", "Сызықпен жүріп, кедергі алдында тоқтау"), t("цвета + ультразвук", "түс + ультрадыбыс"), emoji("🚦")],
        ["bump", t("Ехать по линии и остановиться, упёршись в стену", "Сызықпен жүріп, қабырғаға тірелгенде тоқтау"), t("цвета + касания", "түс + жанасу"), emoji("🧱")],
        ["park", t("Подъехать к стене и встать, когда нажали кнопку", "Қабырғаға жақындап, түйме басылғанда тоқтау"), t("ультразвук + касания", "ультрадыбыс + жанасу"), emoji("🚗")],
      ],
      t("Разбери каждую задачу на две части: что робот должен «увидеть» и что «почувствовать».", "Әр міндетті екі бөлікке бөл: робот нені «көруі» және нені «сезуі» керек."),
    ),
    both,
  ],
};
