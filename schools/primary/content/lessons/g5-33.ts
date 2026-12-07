import {
  LIBRARY_COSTUMES as C, add, answer, ask, changeX, join, move, multiply, repeat, say, setVar, sprite, variable,
  whenFlag, type ProjectSpec,
} from "../../grader/build-project";
import type { PrimaryLesson } from "../types";
import { t } from "../text";

/**
 * 5 класс, КТП 33–34, 12.01.2027 — «Алгоритмы в Scratch».
 *   5.4.1.1 использовать математическую модель для решения практических задач
 *           (расчёт скорости, времени, расстояния)
 */

const askSpeed = [ask("Какая скорость (км/ч)?"), setVar("скорость", answer())];
const askTime = [ask("Сколько часов в пути?"), setVar("время", answer())];

const calculator = (scripts: Parameters<typeof sprite>[2]): ProjectSpec => ({
  variables: { скорость: 0, время: 0 },
  sprites: [sprite("Кот", { x: -100, y: -40, costumes: [C.cat] }, scripts)],
});

const ball = (body: Parameters<typeof repeat>[1] | null, times: Parameters<typeof repeat>[0] = variable("время")): ProjectSpec => ({
  variables: { скорость: 0, время: 0 },
  backdrops: [C.blueSky],
  sprites: [
    sprite("Мяч", { x: -150, y: -100, costumes: [C.ball] }, [
      [whenFlag(), setVar("скорость", 5), setVar("время", 20), ...(body ? [repeat(times, body)] : [])],
    ]),
  ],
});

export const g5_33: PrimaryLesson = {
  id: "g5-33",
  grade: 5,
  ktp: [33, 34],
  date: "2027-01-12",
  title: t("Скорость, время, расстояние в Scratch"),
  objectives: ["5.4.1.1"],
  status: "published",
  tasks: [
    {
      id: "g5-33-distance",
      kind: "choice",
      objective: "5.4.1.1",
      title: t("Сколько проехал автобус?"),
      prompt: t("Автобус едет со скоростью 60 км/ч. Какое расстояние он проедет за 3 часа?"),
      options: [
        { id: "63", label: t("63 км") },
        { id: "20", label: t("20 км") },
        { id: "180", label: t("180 км") },
        { id: "57", label: t("57 км") },
      ],
      correct: "180",
      hint: t("Расстояние = скорость × время. Каждый час автобус проезжает 60 км."),
    },
    {
      id: "g5-33-speed",
      kind: "choice",
      objective: "5.4.1.1",
      title: t("Какая скорость?"),
      prompt: t("Поезд проехал 240 км за 4 часа. С какой скоростью он ехал?"),
      options: [
        { id: "60", label: t("60 км/ч") },
        { id: "960", label: t("960 км/ч") },
        { id: "244", label: t("244 км/ч") },
        { id: "236", label: t("236 км/ч") },
      ],
      correct: "60",
      hint: t("Скорость = расстояние : время. Раздели путь на число часов."),
    },
    {
      id: "g5-33-calculator",
      kind: "scratch",
      objective: "5.4.1.1",
      title: t("Калькулятор пути"),
      prompt: t(
        "Кот уже спрашивает скорость и запоминает её в переменной «скорость». Допиши программу: пусть кот спросит, сколько часов в пути, запомнит ответ в переменной «время» и скажет расстояние. Расстояние = скорость × время.",
      ),
      starter: calculator([[whenFlag(), ...askSpeed]]),
      reference: calculator([
        [whenFlag(), ...askSpeed, ...askTime, say(join("Расстояние: ", join(multiply(variable("скорость"), variable("время")), " км")))],
      ]),
      wrong: [
        {
          project: calculator([[whenFlag(), ...askSpeed, say(join("Расстояние: ", multiply(variable("скорость"), 3)))]]),
          feedback: "Кот должен задать два вопроса: про скорость и про время.",
        },
        {
          project: calculator([[whenFlag(), ...askSpeed, ...askTime, say(add(variable("скорость"), variable("время")))]]),
          feedback: "Чтобы найти расстояние, скорость надо умножить на время. Найди блок «×» в «Операторах».",
        },
        {
          project: calculator([[whenFlag(), ...askSpeed, ...askTime, say(multiply(variable("скорость"), variable("скорость")))]]),
          feedback: "При скорости 60 км/ч и 3 часах в пути кот должен сказать 180. Проверь, какие переменные ты умножаешь.",
        },
      ],
      scenarios: [
        { id: "bus", answers: [60, 3], steps: [{ op: "flag" }, { op: "frames", count: 90 }] },
        { id: "walk", answers: [5, 4], steps: [{ op: "flag" }, { op: "frames", count: 90 }] },
      ],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».") },
        {
          kind: "usesBlock",
          opcode: "sensing_askandwait",
          min: 2,
          sprite: "Кот",
          feedback: t("Кот должен задать два вопроса: про скорость и про время."),
        },
        {
          kind: "usesBlock",
          opcode: "operator_multiply",
          sprite: "Кот",
          feedback: t("Чтобы найти расстояние, скорость надо умножить на время. Найди блок «×» в «Операторах»."),
        },
        {
          kind: "said",
          scenario: "bus",
          sprite: "Кот",
          text: "180",
          match: "number",
          feedback: t("При скорости 60 км/ч и 3 часах в пути кот должен сказать 180. Проверь, какие переменные ты умножаешь."),
        },
        {
          kind: "said",
          scenario: "walk",
          sprite: "Кот",
          text: "20",
          match: "number",
          feedback: t("Попробуй скорость 5 и время 4. Кот должен сказать 20 — проверь программу на этих числах."),
        },
      ],
    },
    {
      id: "g5-33-ball",
      kind: "scratch",
      objective: "5.4.1.1",
      title: t("Мяч катится"),
      prompt: t(
        "Мяч катится со скоростью 5 шагов за такт, 20 тактов. Эти числа уже лежат в переменных «скорость» и «время». Добавь цикл: «повторить (время) раз» и внутри «изменить x на (скорость)». Используй переменные, а не числа — тогда программа будет работать с любой скоростью.",
      ),
      starter: ball(null),
      reference: ball([changeX(variable("скорость"))]),
      wrong: [
        {
          project: ball([changeX(5)], 20),
          feedback: "Мяч доехал, но в программе числа. Вставь переменные «скорость» и «время» вместо чисел.",
        },
        {
          project: ball([move(variable("время"))]),
          feedback: "Мяч должен проехать скорость × время = 100 шагов. Проверь, какая переменная где стоит.",
        },
      ],
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 90 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Мяч", feedback: t("Не переименовывай мяч — верни ему имя «Мяч».") },
        {
          kind: "blockInside",
          outer: "control_repeat",
          inner: ["motion_changexby", "motion_movesteps"],
          sprite: "Мяч",
          feedback: t("Положи «изменить x на …» внутрь «повторить»."),
        },
        {
          // setVar does not count: its opcode is data_setvariableto.
          kind: "usesBlock",
          opcode: "data_variable",
          min: 2,
          sprite: "Мяч",
          feedback: t("Мяч доехал, но в программе числа. Вставь переменные «скорость» и «время» вместо чисел."),
        },
        {
          kind: "position",
          scenario: "run",
          sprite: "Мяч",
          x: { min: -51, max: -49 },
          feedback: t("Мяч должен проехать скорость × время = 100 шагов. Проверь, какая переменная где стоит."),
        },
      ],
    },
    {
      id: "g5-33-time",
      kind: "choice",
      objective: "5.4.1.1",
      title: t("Сколько часов?"),
      prompt: t("Велосипедист едет со скоростью 15 км/ч. За сколько часов он проедет 45 км?"),
      options: [
        { id: "3", label: t("3 часа") },
        { id: "30", label: t("30 часов") },
        { id: "60", label: t("60 часов") },
        { id: "675", label: t("675 часов") },
      ],
      correct: "3",
      hint: t("Время = расстояние : скорость. Сколько раз по 15 км помещается в 45 км?"),
    },
  ],
};
