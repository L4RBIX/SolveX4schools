import {
  LIBRARY_COSTUMES as C, goTo, move, pointIn, repeat, repeatUntil, sayFor, touching, turnLeft, turnRight, whenFlag, type Block,
} from "../../grader/build-project";
import { choice, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot, seconds, star, wall } from "./scenes";

/**
 * 3 класс, КТП 47–48, 02.03.2027 — «Моделирование и программирование в Робототехнике».
 *   3.7.2.1 создавать программу для управления движением робота (движение вперёд, повороты)
 *   3.7.2.2 изменять параметры движения (скорость, время)
 *   3.7.2.3 использовать датчик касания для управления роботом
 *
 * The touch sensor is «касается [Стена]?»: the robot drives until it feels
 * the wall, never through it. The grader checks it never entered the wall's
 * side of the field, so a robot that stops by counting steps passes only if
 * it was never in the wall — and the task's prompt asks for the sensor.
 */

const O1 = "3.7.2.1";
const O2 = "3.7.2.2";
const O3 = "3.7.2.3";

const F = {
  first: t("Сначала робот едет вперёд 150 шагов: до x: 0.", "Алдымен робот 150 қадам алға жүреді: x: 0-ге дейін."),
  turn: t("Потом робот поворачивает налево — вверх, к звезде. Поворот на 90 градусов.", "Содан кейін робот солға — жоғары, жұлдызға қарай бұрылады. 90 градусқа бұрылу."),
  up: t("После поворота робот едет 120 шагов вверх, до звезды.", "Бұрылғаннан кейін робот жұлдызға дейін 120 қадам жоғары жүреді."),
  slow: t("Робот должен ехать медленнее: 5 шагов за раз.", "Робот баяуырақ жүруі керек: бір ретте 5 қадам."),
  same: t("Робот медленнее, но доехать должен туда же — до x: 150. Сколько раз по 5 шагов нужно?", "Робот баяуырақ, бірақ сол жерге — x: 150-ге жетуі керек. 5 қадамнан неше рет керек?"),
  sensor: t("Робот должен ехать, пока датчик не почувствует стену: «повторять, пока не <касается [Стена]?>».", "Робот датчик қабырғаны сезгенше жүруі керек: «<[Стена]ге тиді ме?> болғанға дейін қайталау»."),
  crash: t("Робот въехал в стену! Пусть едет маленькими шагами и проверяет датчик каждый шаг.", "Робот қабырғаға кіріп кетті! Кішкене қадаммен жүріп, әр қадамда датчикті тексерсін."),
  say: t("Почувствовав стену, робот говорит «Стена!».", "Қабырғаны сезгенде робот «Қабырға!» дейді."),
  back: t("После «Стена!» робот отъезжает назад на 30 шагов: «идти -30 шагов».", "«Қабырға!» деген соң робот 30 қадам артқа шегінеді: «-30 қадамға жылжу»."),
};

const route = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(-150, -100, [[whenFlag(), goTo(-150, -100), pointIn(90), ...script]], { rotationStyle: "all around" }), star(0, 20)],
});

const corner: ScratchTask = {
  id: "g3-47-corner",
  kind: "scratch",
  objective: O1,
  title: t("Вперёд и поворот", "Алға және бұрылыс"),
  prompt: t(
    "Робот едет вперёд 150 шагов, поворачивает налево на 90 градусов и едет ещё 120 шагов — к звезде.",
    "Робот 150 қадам алға жүреді, солға 90 градусқа бұрылып, тағы 120 қадам жүреді — жұлдызға дейін.",
  ),
  starter: route([]),
  reference: route([repeat(15, [move(10)]), turnLeft(90), repeat(12, [move(10)])]),
  wrong: [
    { project: route([repeat(10, [move(10)]), turnLeft(90), repeat(12, [move(10)])]), feedback: F.first.ru },
    { project: route([repeat(15, [move(10)]), turnRight(90), repeat(12, [move(10)])]), feedback: F.turn.ru },
    { project: route([repeat(15, [move(10)]), turnLeft(90), repeat(6, [move(10)])]), feedback: F.up.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 45 }] }],
  checks: [
    keepName("Робот"),
    { kind: "reached", scenario: "run", sprite: "Робот", x: 0, y: -100, radius: 8, feedback: F.first },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: -5, max: 5 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -10, max: 10 }, y: { min: 10, max: 30 }, feedback: F.up },
  ],
};

const line = (times: number, steps: number) => ({ sprites: [robot(-150, 0, [[whenFlag(), goTo(-150, 0), repeat(times, [move(steps)])]])] });

const slower: ScratchTask = {
  id: "g3-47-slower",
  kind: "scratch",
  objective: O2,
  title: t("Медленнее, но до конца", "Баяуырақ, бірақ соңына дейін"),
  prompt: t(
    "Робот едет 30 раз по 10 шагов — слишком быстро для поворота. Сделай скорость 5 шагов за раз, но чтобы он доехал до того же места (x: 150).",
    "Робот 30 рет 10 қадамнан жүреді — бұрылу үшін тым жылдам. Жылдамдықты бір ретте 5 қадам ет, бірақ сол жерге (x: 150) жетсін.",
  ),
  starter: line(30, 10),
  reference: line(60, 5),
  wrong: [
    { project: line(30, 5), feedback: F.same.ru },
    { project: line(15, 20), feedback: F.slow.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 10 }, { op: "mark", label: "early" }, { op: "frames", count: 70 }] }],
  checks: [
    keepName("Робот"),
    { kind: "position", scenario: "run", sprite: "Робот", at: "early", x: { max: -95 }, feedback: F.slow },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 145, max: 155 }, feedback: F.same },
  ],
};

const toWall = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), ...script]]), wall(120, 0)],
});
const feelsWall = () => touching("Стена");
const WALL = ["Стена!", "Қабырға!"];

const bumper: ScratchTask = {
  id: "g3-47-bumper",
  kind: "scratch",
  objective: O3,
  title: t("Датчик касания", "Жанасу датчигі"),
  prompt: t(
    "Робот едет вперёд по 5 шагов, пока датчик касания не почувствует стену. Тогда он говорит «Стена!» и отъезжает назад на 30 шагов.",
    "Робот жанасу датчигі қабырғаны сезгенше 5 қадамнан алға жүреді. Сонда ол «Қабырға!» деп, 30 қадам артқа шегінеді.",
  ),
  starter: toWall([]),
  reference: toWall([repeatUntil(feelsWall(), [move(5)]), sayFor("Стена!", 1), move(-30)]),
  wrong: [
    { project: toWall([move(400), sayFor("Стена!", 1), move(-30)]), feedback: F.sensor.ru },
    { project: toWall([repeatUntil(feelsWall(), [move(100)]), sayFor("Стена!", 1), move(-30)]), feedback: F.crash.ru },
    { project: toWall([repeatUntil(feelsWall(), [move(5)]), move(-30)]), feedback: F.say.ru },
    { project: toWall([repeatUntil(feelsWall(), [move(5)]), sayFor("Стена!", 1)]), feedback: F.back.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: ["sensing_touchingobject"], sprite: "Робот", feedback: F.sensor },
    { kind: "visits", scenario: "run", sprite: "Робот", x: { min: 80 }, max: 0, feedback: F.crash },
    { kind: "said", scenario: "run", sprite: "Робот", text: WALL, feedback: F.say },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 25, max: 45 }, feedback: F.back },
  ],
};

export const g3_47: PrimaryLesson = {
  id: "g3-47",
  grade: 3,
  ktp: [47, 48],
  date: "2027-03-02",
  icon: "🚧",
  title: t("Движение, скорость и датчик касания", "Қозғалыс, жылдамдық және жанасу датчигі"),
  objectives: [O1, O2, O3],
  status: "published",
  tasks: [
    learn(
      "g3-47-learn",
      O1,
      t("Как робот ездит и чувствует", "Робот қалай жүреді және сезеді"),
      [
        t("Вперёд: мотор крутится — «повторить N раз · идти S шагов». Поворот: «повернуть налево / направо на 90 градусов».", "Алға: мотор айналады — «N рет қайталау · S қадамға жылжу». Бұрылыс: «солға / оңға 90 градусқа бұрылу»."),
        t("Скорость — шагов за раз, время — сколько раз. Медленнее, но так же далеко: шагов меньше, раз больше.", "Жылдамдық — бір реттегі қадам, уақыт — неше рет. Баяуырақ, бірақ сондай алыс: қадам аз, рет көп."),
        t("Датчик касания отвечает «да» или «нет». «Повторять, пока не <касается [Стена]?>» — едем, пока не почувствуем стену.", "Жанасу датчигі «иә» не «жоқ» деп жауап береді. «<[Стена]ге тиді ме?> болғанға дейін қайталау» — қабырғаны сезгенше жүреміз."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторять пока не <касается [Стена v]?>\n  идти (5) шагов\nконец\nговорить [Стена!] (1) секунд\nидти (-30) шагов", "когда щёлкнут по зелёному флагу\nповторять пока не <касается [Стена v]?>\n  идти (5) шагов\nконец\nговорить [Қабырға!] (1) секунд\nидти (-30) шагов") },
    ),
    choice(
      "g3-47-turn",
      O1,
      t("Куда повернуть?", "Қайда бұрылу керек?"),
      t("Робот едет вправо. Звезда прямо над ним. Как повернуть, чтобы ехать к ней?", "Робот оңға жүріп келеді. Жұлдыз тура оның үстінде. Оған қарай жүру үшін қалай бұрылу керек?"),
      [
        ["left", t("Налево на 90 градусов", "Солға 90 градусқа")],
        ["right", t("Направо на 90 градусов", "Оңға 90 градусқа")],
        ["back", t("На 180 градусов", "180 градусқа")],
      ],
      "left",
      t("Встань лицом вправо и подними руку вверх — это слева или справа от тебя?", "Оңға қарап тұрып, қолыңды жоғары көтер — бұл сенің сол жағың ба, оң жағың ба?"),
    ),
    corner,
    slower,
    choice(
      "g3-47-why",
      O3,
      t("Зачем датчик?", "Датчик не үшін керек?"),
      t("Стену передвинули ближе. Какой робот всё равно остановится перед ней?", "Қабырғаны жақынырақ жылжытты. Қай робот бәрібір оның алдында тоқтайды?"),
      [
        ["sensor", t("Тот, что едет «пока не касается стены»", "«Қабырғаға тигенше» жүретіні")],
        ["count", t("Тот, что едет ровно 300 шагов", "Дәл 300 қадам жүретіні")],
        ["fast", t("Тот, что едет быстрее", "Жылдамырақ жүретіні")],
      ],
      "sensor",
      t("Кто из них «смотрит» на стену, а кто просто считает шаги?", "Олардың қайсысы қабырғаға «қарайды», ал қайсысы жай қадам санайды?"),
    ),
    bumper,
  ],
};

