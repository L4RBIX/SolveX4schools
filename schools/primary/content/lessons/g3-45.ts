import { LIBRARY_COSTUMES as C, glide, goTo, move, repeat, whenFlag, type Block } from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { garage, keepName, robot } from "./scenes";

/**
 * 3 класс, КТП 45–46, 23.02.2027 — «Моделирование и программирование в Робототехнике».
 *   3.7.1.1 использовать готовую модель конструктора для написания кода программы
 *   3.7.1.2 изменять простую программу для робота по заданным параметрам
 *
 * The virtual robot's motor is a loop: «повторить N раз · идти S шагов» —
 * N is how long the motor runs, S is how fast. Scratch shows one loop turn
 * per frame, so speed is visible on the stage and gradable: after 10 frames
 * a robot at speed 20 is twice as far as one at speed 10.
 */

const O1 = "3.7.1.1";
const O2 = "3.7.1.2";

const F = {
  motor: t("У робота мотор: «повторить … раз» и внутри «идти … шагов». Телепорт роботы не умеют.", "Роботтың моторы бар: «… рет қайталау» және ішінде «… қадамға жылжу». Роботтар телепорттай алмайды."),
  garage: t("Робот не заехал в гараж (x: 150). Посчитай: раз × шаги = путь.", "Робот гаражға (x: 150) кірмеді. Есепте: рет × қадам = жол."),
  far: t("Робот проехал 200 шагов? Он стартует на x: -150, значит должен остановиться на x: 50.", "Робот 200 қадам жүрді ме? Ол x: -150-ден бастайды, демек x: 50-де тоқтауы керек."),
  same: t("Скорость должна остаться прежней: 10 шагов за раз. Меняй число повторов.", "Жылдамдық бұрынғыдай қалуы керек: бір ретте 10 қадам. Қайталау санын өзгерт."),
  fast: t("Скорость не изменилась. Скорость — это шаги за один раз: поставь 20.", "Жылдамдық өзгермеді. Жылдамдық — бір реттегі қадам: 20 қой."),
};

const toGarage = (script: Block[]) => ({
  backdrops: [C.backdrop],
  sprites: [robot(-170, -50, [[whenFlag(), goTo(-170, -50), ...script]]), garage(150, -50)],
});

const park: ScratchTask = {
  id: "g3-45-park",
  kind: "scratch",
  objective: O1,
  title: t("Робот едет в гараж", "Робот гаражға барады"),
  prompt: t(
    "Модель готова: робот на x: -170, гараж на x: 150. Напиши программу: мотор крутится, робот заезжает в гараж и останавливается.",
    "Модель дайын: робот x: -170-де, гараж x: 150-де. Бағдарлама жаз: мотор айналады, робот гаражға кіріп, тоқтайды.",
  ),
  starter: toGarage([]),
  reference: toGarage([repeat(32, [move(10)])]),
  wrong: [
    { project: toGarage([move(320)]), feedback: F.motor.ru },
    { project: toGarage([glide(2, 150, -50)]), feedback: F.motor.ru },
    { project: toGarage([repeat(20, [move(10)])]), feedback: F.garage.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 130, max: 170 }, feedback: F.garage },
  ],
};

const drive = (times: number, steps: number) => ({ sprites: [robot(-150, 0, [[whenFlag(), goTo(-150, 0), repeat(times, [move(steps)])]])] });

const longer: ScratchTask = {
  id: "g3-45-longer",
  kind: "scratch",
  objective: O2,
  title: t("Дальше в 2 раза", "2 есе алысқа"),
  prompt: t(
    "Сейчас робот проезжает 100 шагов: 10 раз по 10. Измени программу: пусть проедет 200 шагов с той же скоростью.",
    "Қазір робот 100 қадам жүреді: 10 рет 10-нан. Бағдарламаны өзгерт: сол жылдамдықпен 200 қадам жүрсін.",
  ),
  starter: drive(10, 10),
  reference: drive(20, 10),
  wrong: [
    { project: drive(10, 30), feedback: F.far.ru },
    { project: drive(10, 20), feedback: F.same.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 5 }, { op: "mark", label: "early" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 45, max: 55 }, feedback: F.far },
    { kind: "position", scenario: "run", sprite: "Робот", at: "early", x: { max: -95 }, feedback: F.same },
  ],
};

const faster: ScratchTask = {
  id: "g3-45-faster",
  kind: "scratch",
  objective: O2,
  title: t("Быстрее, но туда же", "Жылдамырақ, бірақ сол жерге"),
  prompt: t(
    "Робот проезжает 200 шагов: 20 раз по 10. Сделай его в 2 раза быстрее (20 шагов за раз), но чтобы он остановился там же.",
    "Робот 200 қадам жүреді: 20 рет 10-нан. Оны 2 есе жылдам ет (бір ретте 20 қадам), бірақ сол жерде тоқтасын.",
  ),
  starter: drive(20, 10),
  reference: drive(10, 20),
  wrong: [{ project: drive(20, 20), feedback: F.far.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 6 }, { op: "mark", label: "early" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 45, max: 55 }, feedback: F.far },
    { kind: "position", scenario: "run", sprite: "Робот", at: "early", x: { min: -60 }, feedback: F.fast },
  ],
};

export const g3_45: PrimaryLesson = {
  id: "g3-45",
  grade: 3,
  ktp: [45, 46],
  date: "2027-02-23",
  icon: "🚗",
  title: t("Программа для готовой модели", "Дайын модельге бағдарлама"),
  objectives: [O1, O2],
  status: "published",
  tasks: [
    learn(
      "g3-45-learn",
      O1,
      t("Мотор робота в Scratch", "Scratch-тағы робот моторы"),
      [
        t("Настоящий робот едет, пока крутится мотор. У нашего робота мотор — это цикл: «повторить N раз» и внутри «идти S шагов».", "Нағыз робот мотор айналғанша жүреді. Біздің роботтың моторы — цикл: «N рет қайталау» және ішінде «S қадамға жылжу»."),
        t("S — скорость: сколько шагов за один раз. N — время: сколько раз крутится мотор.", "S — жылдамдық: бір реттегі қадам саны. N — уақыт: мотор неше рет айналады."),
        t("Путь = N × S. 10 раз по 10 шагов — 100 шагов.", "Жол = N × S. 10 рет 10 қадамнан — 100 қадам."),
        t("Готовая модель — это когда робот и поле уже собраны. Наша работа — написать для них программу.", "Дайын модель — робот пен алаң құрастырылып қойған кез. Біздің жұмысымыз — оларға бағдарлама жазу."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторить (10) раз\n  идти (10) шагов\nконец") },
    ),
    choice(
      "g3-45-path",
      O2,
      t("Сколько проедет?", "Қанша жүреді?"),
      t("Робот: повторить 8 раз — идти 5 шагов. Какой путь он проедет?", "Робот: 8 рет қайталау — 5 қадамға жылжу. Ол қанша жол жүреді?"),
      [
        ["40", t("40 шагов", "40 қадам")],
        ["13", t("13 шагов", "13 қадам")],
        ["85", t("85 шагов", "85 қадам")],
      ],
      "40",
      t("Путь = раз × шаги.", "Жол = рет × қадам."),
    ),
    park,
    order(
      "g3-45-steps",
      O1,
      t("Работа с готовой моделью", "Дайын модельмен жұмыс"),
      t("Расставь шаги работы по порядку.", "Жұмыс қадамдарын ретімен қой."),
      [
        ["look", t("Рассмотреть модель: где робот, где цель", "Модельді қарау: робот қайда, мақсат қайда")],
        ["count", t("Посчитать путь", "Жолды есептеу")],
        ["code", t("Написать программу", "Бағдарлама жазу")],
        ["test", t("Запустить и проверить", "Іске қосып, тексеру")],
      ],
      t("Нельзя посчитать путь, не зная, где цель.", "Мақсаттың қайда екенін білмей, жолды есептеу мүмкін емес."),
    ),
    longer,
    faster,
  ],
};
