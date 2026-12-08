import {
  LIBRARY_COSTUMES as C, art, goTo, move, pointIn, repeat, repeatUntil, sayFor, sprite, touching, turnLeft, whenFlag, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice, emoji, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot, wall } from "./scenes";

/**
 * 3 класс, КТП 49–50, 09.03.2027 — «Повторение» (the same row as СОР2).
 * Section 3.3В on the virtual robot, hints on: a child who lost a point in
 * the СОР gets the same skill again with the help switched back on.
 */

const F = {
  conePlace: t("Конус стоит на x: -40, y: 60.", "Конус x: -40, y: 60-та тұрады."),
  coneSize: t("Размер конуса — 40.", "Конустың өлшемі — 40."),
  motor: t("Робот едет мотором: «повторить … раз» с «идти … шагов» внутри.", "Робот мотормен жүреді: ішінде «… қадамға жылжу» бар «… рет қайталау»."),
  leg1: t("Сначала робот едет вверх 160 шагов — до y: 60.", "Алдымен робот 160 қадам жоғары жүреді — y: 60-қа дейін."),
  turn: t("Потом поворачивает налево — к конусу.", "Содан кейін солға — конусқа қарай бұрылады."),
  leg2: t("После поворота робот едет до конуса: x: -40.", "Бұрылғаннан кейін робот конусқа дейін жүреді: x: -40."),
  sensor: t("Пусть робот едет, пока датчик не почувствует стену: «повторять, пока не <касается [Стена]?>».", "Робот датчик қабырғаны сезгенше жүрсін: «<[Стена]ге тиді ме?> болғанға дейін қайталау»."),
  beep: t("У стены робот говорит «Бип!».", "Қабырғаның жанында робот «Бип!» дейді."),
};

const coneSprite = (props: Partial<SpriteSpec>) => sprite("Конус", { x: 0, y: 0, size: 100, costumes: [art("pad-yellow")], ...props });

const cone: ScratchTask = {
  id: "g3-49-cone",
  kind: "scratch",
  objective: "3.4.1.2",
  title: t("Модель конуса", "Конус моделі"),
  prompt: t("На поле ставят конус-ориентир. Его свойства: x: -40, y: 60, размер 40. Задай их спрайту «Конус».", "Алаңға бағдар-конус қояды. Оның қасиеттері: x: -40, y: 60, өлшемі 40. Оларды «Конус» спрайтына бер."),
  starter: { sprites: [robot(150, -100), coneSprite({})] },
  reference: { sprites: [robot(150, -100), coneSprite({ x: -40, y: 60, size: 40 })] },
  wrong: [
    { project: { sprites: [robot(150, -100), coneSprite({ x: -40, y: 60 })] }, feedback: F.coneSize.ru },
    { project: { sprites: [robot(150, -100), coneSprite({ size: 40 })] }, feedback: F.conePlace.ru },
  ],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Конус"),
    { kind: "position", scenario: "now", sprite: "Конус", x: { min: -45, max: -35 }, y: { min: 55, max: 65 }, feedback: F.conePlace },
    { kind: "position", scenario: "now", sprite: "Конус", size: { min: 35, max: 45 }, feedback: F.coneSize },
  ],
};

const lap = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(150, -100, [[whenFlag(), goTo(150, -100), pointIn(0), ...script]], { rotationStyle: "all around" }), coneSprite({ x: -40, y: 60, size: 40 })],
});

const route: ScratchTask = {
  id: "g3-49-route",
  kind: "scratch",
  objective: "3.7.2.1",
  title: t("К конусу", "Конусқа"),
  prompt: t(
    "Робот смотрит вверх. Он едет вверх 160 шагов, поворачивает налево на 90 градусов и едет 190 шагов к конусу. Используй мотор: по 10 шагов за раз.",
    "Робот жоғары қарап тұр. Ол 160 қадам жоғары жүріп, солға 90 градусқа бұрылады да, конусқа қарай 190 қадам жүреді. Моторды қолдан: бір ретте 10 қадам.",
  ),
  starter: lap([]),
  reference: lap([repeat(16, [move(10)]), turnLeft(90), repeat(19, [move(10)])]),
  wrong: [
    { project: lap([move(160), turnLeft(90), move(190)]), feedback: F.motor.ru },
    { project: lap([repeat(10, [move(10)]), turnLeft(90), repeat(19, [move(10)])]), feedback: F.leg1.ru },
    { project: lap([repeat(16, [move(10)]), repeat(19, [move(10)])]), feedback: F.turn.ru },
    { project: lap([repeat(16, [move(10)]), turnLeft(90), repeat(10, [move(10)])]), feedback: F.leg2.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 45 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 150, y: 60, radius: 8, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: -95, max: -85 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -50, max: -30 }, y: { min: 50, max: 70 }, feedback: F.leg2 },
  ],
};

const toWall = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), ...script]]), wall(60, 0)] });
const BEEP = ["Бип!", "Бип"];

const bumper: ScratchTask = {
  id: "g3-49-beep",
  kind: "scratch",
  objective: "3.7.2.3",
  title: t("Бип у стены", "Қабырғадағы бип"),
  prompt: t("Робот едет по 5 шагов, пока не почувствует стену, и говорит «Бип!».", "Робот қабырғаны сезгенше 5 қадамнан жүреді де, «Бип!» дейді."),
  starter: toWall([]),
  reference: toWall([repeatUntil(touching("Стена"), [move(5)]), sayFor("Бип!", 1)]),
  wrong: [
    { project: toWall([repeat(36, [move(5)]), sayFor("Бип!", 1)]), feedback: F.sensor.ru },
    { project: toWall([repeatUntil(touching("Стена"), [move(5)])]), feedback: F.beep.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_touchingobject", sprite: "Робот", feedback: F.sensor },
    { kind: "said", scenario: "run", sprite: "Робот", text: BEEP, where: { x: { min: -10 } }, feedback: F.beep },
  ],
};

export const g3_49: PrimaryLesson = {
  id: "g3-49",
  grade: 3,
  ktp: [49, 50],
  date: "2027-03-09",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: робот и его программы", "Қайталау: робот және оның бағдарламалары"),
  objectives: ["3.4.1.1", "3.4.1.2", "3.7.1.1", "3.7.1.2", "3.7.2.1", "3.7.2.2", "3.7.2.3"],
  status: "published",
  tasks: [
    match(
      "g3-49-sensors",
      "3.4.1.1",
      t("Какой датчик нужен", "Қай датчик керек"),
      t("Соедини задачу робота с датчиком, который ему нужен.", "Роботтың міндетін оған керекті датчикпен сәйкестендір."),
      [
        ["line", t("Ехать по линии", "Сызықпен жүру"), t("датчик цвета", "түс датчигі"), emoji("🎨")],
        ["wall", t("Остановиться, упёршись в стену", "Қабырғаға тіреліп тоқтау"), t("датчик касания", "жанасу датчигі"), emoji("👆")],
        ["near", t("Остановиться, не доезжая до стены", "Қабырғаға жетпей тоқтау"), t("датчик расстояния", "қашықтық датчигі"), emoji("📏")],
      ],
      t("Что роботу нужно «почувствовать» в каждой задаче: цвет, касание или расстояние?", "Әр міндетте робот нені «сезуі» керек: түсті ме, тиюді ме, әлде қашықтықты ма?"),
    ),
    cone,
    choice(
      "g3-49-ready",
      "3.7.1.1",
      t("Готовая модель", "Дайын модель"),
      t("Робот на x: -100, гараж на x: 100. Какая программа доведёт робота до гаража?", "Робот x: -100-де, гараж x: 100-де. Қай бағдарлама роботты гаражға жеткізеді?"),
      [
        ["20x10", t("повторить 20 раз: идти 10 шагов", "20 рет қайталау: 10 қадамға жылжу")],
        ["10x10", t("повторить 10 раз: идти 10 шагов", "10 рет қайталау: 10 қадамға жылжу")],
        ["100x10", t("повторить 100 раз: идти 10 шагов", "100 рет қайталау: 10 қадамға жылжу")],
      ],
      "20x10",
      t("От -100 до 100 — сколько шагов? Раздели на 10.", "-100-ден 100-ге дейін — неше қадам? 10-ға бөл."),
    ),
    choice(
      "g3-49-change",
      "3.7.1.2",
      t("Изменить программу", "Бағдарламаны өзгерту"),
      t("Робот должен проехать в 3 раза дальше с той же скоростью. Было: повторить 5 раз, идти 10 шагов. Что изменить?", "Робот сол жылдамдықпен 3 есе алыс жүруі керек. Болды: 5 рет қайталау, 10 қадамға жылжу. Нені өзгерту керек?"),
      [
        ["times", t("Повторить 15 раз", "15 рет қайталау")],
        ["steps", t("Идти 30 шагов", "30 қадамға жылжу")],
        ["both", t("Повторить 15 раз и идти 30 шагов", "15 рет қайталау және 30 қадамға жылжу")],
      ],
      "times",
      t("Скорость — шаги за раз — не меняется. Что остаётся менять?", "Жылдамдық — бір реттегі қадам — өзгермейді. Енді нені өзгерту қалды?"),
    ),
    route,
    choice(
      "g3-49-time",
      "3.7.2.2",
      t("Кто быстрее", "Кім жылдам"),
      t("Робот А: 10 раз по 20 шагов. Робот Б: 20 раз по 10 шагов. Что верно?", "А роботы: 10 рет 20 қадамнан. Б роботы: 20 рет 10 қадамнан. Қайсысы дұрыс?"),
      [
        ["a", t("Оба проедут 200 шагов, но А приедет раньше", "Екеуі де 200 қадам жүреді, бірақ А ертерек жетеді")],
        ["b", t("Б проедет дальше", "Б алысырақ жүреді")],
        ["same", t("Они приедут одновременно", "Олар бір уақытта жетеді")],
      ],
      "a",
      t("Путь = раз × шаги. А время — это сколько раз.", "Жол = рет × қадам. Ал уақыт — неше рет."),
    ),
    bumper,
  ],
};
