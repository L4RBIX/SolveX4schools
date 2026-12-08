import {
  LIBRARY_COSTUMES as C, art, goTo, move, pointIn, repeat, repeatUntil, sprite, touching, turnRight, whenFlag, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot, star, wall } from "./scenes";

/**
 * 3 класс, КТП 49–50, 09.03.2027 — СОР2 по разделу «3.3В Моделирование и
 * программирование в Робототехнике» (the KTP row reads "СОР2. Повторение";
 * the review is g3-49). Twelve points: ten scored by the platform on the
 * virtual robot, two by the teacher — building the robot from a kit where the
 * school has one, and explaining what its sensor does.
 */

const F = {
  garageX: t("Гараж не на x: 140.", "Гараж x: 140-та емес."),
  garageSize: t("Размер гаража не 80.", "Гараждың өлшемі 80 емес."),
  motor: t("Нет мотора: «повторить» с «идти» внутри.", "Мотор жоқ: ішінде «жүру» бар «қайталау»."),
  star: t("Робот не доехал до звезды (x: 100).", "Робот жұлдызға (x: 100) жетпеді."),
  params: t("Робот проехал не 6 раз по 20 шагов (до x: -30).", "Робот 6 рет 20 қадамнан (x: -30-ға дейін) жүрмеді."),
  speed: t("Скорость не 20 шагов за раз.", "Жылдамдық бір ретте 20 қадам емес."),
  leg1: t("Робот не проехал первый отрезок (до x: 50).", "Робот бірінші кесіндіні (x: 50-ге дейін) жүрмеді."),
  down: t("Робот не повернул направо (вниз).", "Робот оңға (төмен) бұрылмады."),
  leg2: t("После поворота робот не доехал до y: -50.", "Бұрылғаннан кейін робот y: -50-ге жетпеді."),
  sensor: t("Нет датчика касания.", "Жанасу датчигі жоқ."),
  crash: t("Робот въехал в стену.", "Робот қабырғаға кіріп кетті."),
  away: t("Почувствовав стену, робот не развернулся и не отъехал на 50 шагов.", "Қабырғаны сезгенде робот бұрылып, 50 қадам кері жүрмеді."),
};

const garageSprite = (props: Partial<SpriteSpec>) => sprite("Гараж", { x: 0, y: -50, size: 100, costumes: [art("garage")], ...props });

const model: ScratchTask = {
  id: "g3-49-sor-model",
  kind: "scratch",
  objective: "3.4.1.2",
  title: t("Модель гаража", "Гараж моделі"),
  prompt: t("Свойства гаража: x: 140, y: -50, размер 80. Задай их спрайту «Гараж».", "Гараждың қасиеттері: x: 140, y: -50, өлшемі 80. Оларды «Гараж» спрайтына бер."),
  starter: { sprites: [robot(-170, -50), garageSprite({})] },
  reference: { sprites: [robot(-170, -50), garageSprite({ x: 140, size: 80 })] },
  wrong: [
    { project: { sprites: [robot(-170, -50), garageSprite({ x: 140 })] }, feedback: F.garageSize.ru },
    { project: { sprites: [robot(-170, -50), garageSprite({ size: 80 })] }, feedback: F.garageX.ru },
  ],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Гараж"),
    { kind: "position", scenario: "now", sprite: "Гараж", x: { min: 135, max: 145 }, y: { min: -55, max: -45 }, feedback: F.garageX },
    { kind: "position", scenario: "now", sprite: "Гараж", size: { min: 75, max: 85 }, feedback: F.garageSize },
  ],
};

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const toStar = (script: Block[]) => ({ backdrops: [C.backdrop], sprites: [robot(-150, 0, [[whenFlag(), goTo(-150, 0), ...script]]), star(100, 0)] });

const code: ScratchTask = {
  id: "g3-49-sor-code",
  kind: "scratch",
  objective: "3.7.1.1",
  title: t("Программа для модели", "Модельге бағдарлама"),
  prompt: t("Модель готова: робот на x: -150, звезда на x: 100. Напиши программу с мотором, чтобы робот остановился у звезды.", "Модель дайын: робот x: -150-де, жұлдыз x: 100-де. Робот жұлдыздың жанында тоқтайтындай мотормен бағдарлама жаз."),
  starter: toStar([]),
  reference: toStar([repeat(25, [move(10)])]),
  wrong: [
    { project: toStar([move(250)]), feedback: F.motor.ru },
    { project: toStar([repeat(10, [move(10)])]), feedback: F.star.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 85, max: 115 }, feedback: F.star },
  ],
};

const drive = (times: number, steps: number) => ({ sprites: [robot(-150, 0, [[whenFlag(), goTo(-150, 0), repeat(times, [move(steps)])]])] });

const params: ScratchTask = {
  id: "g3-49-sor-params",
  kind: "scratch",
  objective: "3.7.1.2",
  title: t("Новые параметры", "Жаңа параметрлер"),
  prompt: t("Сейчас робот едет 10 раз по 10 шагов. Новые параметры: 6 раз по 20 шагов. Измени программу.", "Қазір робот 10 рет 10 қадамнан жүреді. Жаңа параметрлер: 6 рет 20 қадамнан. Бағдарламаны өзгерт."),
  starter: drive(10, 10),
  reference: drive(6, 20),
  wrong: [
    { project: drive(12, 10), feedback: F.speed.ru },
    { project: drive(10, 20), feedback: F.params.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 3 }, { op: "mark", label: "early" }, { op: "frames", count: 20 }] }],
  checks: [
    keepName("Робот"),
    { kind: "position", scenario: "run", sprite: "Робот", at: "early", x: { min: -95 }, feedback: F.speed },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -35, max: -25 }, feedback: F.params },
  ],
};

const path = (script: Block[]) => ({
  sprites: [robot(-150, 100, [[whenFlag(), goTo(-150, 100), pointIn(90), ...script]], { rotationStyle: "all around" })],
});

const turn: ScratchTask = {
  id: "g3-49-sor-turn",
  kind: "scratch",
  objective: "3.7.2.1",
  title: t("Вперёд и направо", "Алға және оңға"),
  prompt: t("Робот едет вперёд 200 шагов, поворачивает направо на 90 градусов и едет ещё 150 шагов.", "Робот 200 қадам алға жүреді, оңға 90 градусқа бұрылып, тағы 150 қадам жүреді."),
  starter: path([]),
  reference: path([repeat(20, [move(10)]), turnRight(90), repeat(15, [move(10)])]),
  wrong: [
    { project: path([repeat(20, [move(10)]), repeat(15, [move(10)])]), feedback: F.down.ru },
    { project: path([repeat(20, [move(10)]), turnRight(90), repeat(5, [move(10)])]), feedback: F.leg2.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 45 }] }],
  checks: [
    keepName("Робот"),
    { kind: "reached", scenario: "run", sprite: "Робот", x: 50, y: 100, radius: 8, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: 175 }, feedback: F.down },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 40, max: 60 }, y: { min: -60, max: -40 }, feedback: F.leg2 },
  ],
};

const bump = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), wall(120, 0)] });
const wallNear = () => touching("Стена");

const sensor: ScratchTask = {
  id: "g3-49-sor-sensor",
  kind: "scratch",
  objective: "3.7.2.3",
  title: t("Развернуться у стены", "Қабырғада бұрылу"),
  prompt: t("Робот едет по 5 шагов, пока датчик касания не почувствует стену. Тогда он разворачивается (180 градусов) и отъезжает на 50 шагов.", "Робот жанасу датчигі қабырғаны сезгенше 5 қадамнан жүреді. Сонда ол бұрылып (180 градус), 50 қадам кері жүреді."),
  starter: bump([]),
  reference: bump([repeatUntil(wallNear(), [move(5)]), turnRight(180), repeat(10, [move(5)])]),
  wrong: [
    { project: bump([repeat(47, [move(5)]), turnRight(180), repeat(10, [move(5)])]), feedback: F.sensor.ru },
    { project: bump([repeatUntil(wallNear(), [move(5)])]), feedback: F.away.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 80 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_touchingobject", sprite: "Робот", feedback: F.sensor },
    { kind: "visits", scenario: "run", sprite: "Робот", x: { min: 80 }, max: 0, feedback: F.crash },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 5, max: 25 }, feedback: F.away },
  ],
};

export const g3_49_sor: PrimaryLesson = {
  id: "g3-49-sor",
  grade: 3,
  ktp: [49, 50],
  date: "2027-03-09",
  kind: "sor",
  icon: "📝",
  title: t("СОР 2: робототехника", "2-БЖБ: робототехника"),
  objectives: ["3.4.1.1", "3.4.1.2", "3.7.1.1", "3.7.1.2", "3.7.2.1", "3.7.2.2", "3.7.2.3"],
  status: "published",
  sor: {
    number: 2,
    section: t("3.3В Моделирование и программирование в Робототехнике", "3.3В Робототехникадағы модельдеу және бағдарламалау"),
    criteria: [
      {
        objective: "3.4.1.1",
        criterion: t("Выделяет ключевые свойства объекта для робота", "Робот үшін нысанның негізгі қасиеттерін анықтайды"),
        descriptors: [{ id: "d1", text: t("называет свойство трассы, важное для робота", "робот үшін маңызды жол қасиетін атайды"), points: 1, task: "g3-49-sor-track" }],
      },
      {
        objective: "3.4.1.2",
        criterion: t("Создаёт модель объекта по свойствам", "Қасиеттер бойынша нысан моделін құрады"),
        descriptors: [
          { id: "d2", text: t("задаёт модели положение и размер по условию", "модельге шарт бойынша орны мен өлшемін береді"), points: 1, task: "g3-49-sor-model" },
          { id: "d3", text: t("собирает модель робота из конструктора (отмечает учитель; если в школе есть набор)", "конструктордан робот моделін құрастырады (мұғалім белгілейді; мектепте жинақ болса)"), points: 1 },
        ],
      },
      {
        objective: "3.7.1.1",
        criterion: t("Пишет программу для готовой модели", "Дайын модельге бағдарлама жазады"),
        descriptors: [{ id: "d4", text: t("программа с мотором доводит робота до цели", "моторлы бағдарлама роботты мақсатқа жеткізеді"), points: 2, task: "g3-49-sor-code" }],
      },
      {
        objective: "3.7.1.2",
        criterion: t("Изменяет программу по параметрам", "Бағдарламаны параметрлер бойынша өзгертеді"),
        descriptors: [{ id: "d5", text: t("меняет число повторов и шагов по новым параметрам", "жаңа параметрлер бойынша қайталау мен қадам санын өзгертеді"), points: 1, task: "g3-49-sor-params" }],
      },
      {
        objective: "3.7.2.1",
        criterion: t("Программирует движение вперёд и повороты", "Алға қозғалыс пен бұрылыстарды бағдарламалайды"),
        descriptors: [{ id: "d6", text: t("робот проходит маршрут с поворотом", "робот бұрылысы бар бағдарды жүріп өтеді"), points: 2, task: "g3-49-sor-turn" }],
      },
      {
        objective: "3.7.2.2",
        criterion: t("Изменяет параметры движения", "Қозғалыс параметрлерін өзгертеді"),
        descriptors: [{ id: "d7", text: t("понимает связь скорости, времени и пути", "жылдамдық, уақыт және жол байланысын түсінеді"), points: 1, task: "g3-49-sor-speed" }],
      },
      {
        objective: "3.7.2.3",
        criterion: t("Использует датчик касания", "Жанасу датчигін қолданады"),
        descriptors: [
          { id: "d8", text: t("робот реагирует на касание стены", "робот қабырғаға тиюге әрекет етеді"), points: 2, task: "g3-49-sor-sensor" },
          { id: "d9", text: t("объясняет, зачем роботу датчик касания (отмечает учитель)", "роботқа жанасу датчигі не үшін керек екенін түсіндіреді (мұғалім белгілейді)"), points: 1 },
        ],
      },
    ],
  },
  tasks: [
    choice(
      "g3-49-sor-track",
      "3.4.1.1",
      t("Робот на линии", "Сызықтағы робот"),
      t("Робот едет по чёрной линии на белом поле. Какое свойство поля для него главное?", "Робот ақ алаңдағы қара сызықпен жүреді. Ол үшін алаңның қай қасиеті ең маңызды?"),
      [
        ["colour", t("Цвет линии и поля", "Сызық пен алаңның түсі")],
        ["material", t("Из чего сделано поле", "Алаң неден жасалған")],
        ["price", t("Сколько стоит поле", "Алаң қанша тұрады")],
      ],
      "colour",
      t("", ""),
    ),
    model,
    code,
    params,
    turn,
    choice(
      "g3-49-sor-speed",
      "3.7.2.2",
      t("Скорость и время", "Жылдамдық және уақыт"),
      t("Робот проезжал 20 раз по 10 шагов. Скорость уменьшили до 5 шагов. Сколько раз повторить, чтобы проехать столько же?", "Робот 20 рет 10 қадамнан жүрді. Жылдамдықты 5 қадамға дейін азайтты. Сонша жүру үшін неше рет қайталау керек?"),
      [
        ["40", t("40 раз", "40 рет")],
        ["10", t("10 раз", "10 рет")],
        ["20", t("20 раз", "20 рет")],
      ],
      "40",
      t("", ""),
    ),
    sensor,
  ],
};
