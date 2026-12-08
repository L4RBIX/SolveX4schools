import {
  art, distanceTo, goTo, lt, move, pointIn, repeat, repeatUntil, sayFor, sprite, turnLeft, turnRight, whenFlag, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice, emoji, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot, star, wall } from "./scenes";

/**
 * 4 класс, КТП 47–48, 02.03.2027 — «Повторение» по разделу 4.3В Робототехника.
 * The four robotics objectives again, in new settings: a cone instead of a
 * garage, a wall on the left, turns counted in wheel turns.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const TURN = 30;

const F = {
  conePlace: t("Конус стоит на x: 100, y: 80.", "Конус x: 100, y: 80-де тұрады."),
  coneSize: t("Размер конуса — 50.", "Конустың өлшемі — 50."),
  motor: t("Робот едет мотором: «повторить … раз» и внутри «идти … шагов».", "Робот мотормен жүреді: «… рет қайталау» және ішінде «… қадамға жылжу»."),
  leg1: t("Сначала 4 оборота вправо: 120 шагов, до x: -30.", "Алдымен оңға 4 айналым: 120 қадам, x: -30-ға дейін."),
  turn: t("Потом поворот направо — вниз.", "Содан кейін оңға — төмен бұрылу."),
  leg2: t("После поворота — 3 оборота вниз: 90 шагов, до y: -60.", "Бұрылғаннан кейін — төмен 3 айналым: 90 қадам, y: -60-қа дейін."),
  sonar: t("Остановиться без касания поможет ультразвуковой датчик: «расстояние до [Стена]».", "Тимей тоқтауға ультрадыбыс датчигі көмектеседі: «[Стена] дейінгі қашықтық»."),
  stop60: t("Робот должен встать, когда до стены меньше 60 шагов, и не коснуться её.", "Қабырғаға дейін 60 қадамнан аз қалғанда робот тоқтап, оған тимеуі керек."),
  warn: t("Остановившись, робот говорит «Препятствие!».", "Тоқтаған соң робот «Кедергі!» дейді."),
};

const coneSprite = (props: Partial<SpriteSpec>) => sprite("Конус", { x: -100, y: -100, size: 100, costumes: [art("pad-red")], ...props });
const coneScene = (props: Partial<SpriteSpec>) => ({ sprites: [robot(-150, 0), coneSprite(props)] });

const cone: ScratchTask = {
  id: "g4-47-cone",
  kind: "scratch",
  objective: "4.4.1.1",
  title: t("Модель трассы", "Трасса моделі"),
  prompt: t("Для заезда нужен конус-финиш: x: 100, y: 80, размер 50. Задай эти свойства спрайту «Конус».", "Жарысқа мәре-конус керек: x: 100, y: 80, өлшемі 50. Осы қасиеттерді «Конус» спрайтына бер."),
  starter: coneScene({}),
  reference: coneScene({ x: 100, y: 80, size: 50 }),
  wrong: [
    { project: coneScene({ size: 50 }), feedback: F.conePlace.ru },
    { project: coneScene({ x: 100, y: 80 }), feedback: F.coneSize.ru },
  ],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Конус"),
    { kind: "position", scenario: "now", sprite: "Конус", x: { min: 95, max: 105 }, y: { min: 75, max: 85 }, feedback: F.conePlace },
    { kind: "position", scenario: "now", sprite: "Конус", size: { min: 45, max: 55 }, feedback: F.coneSize },
  ],
};

const lap = (script: Block[]) => ({
  sprites: [robot(-150, 30, [[whenFlag(), goTo(-150, 30), pointIn(90), ...script]], { rotationStyle: "all around" }), star(-30, -60)],
});

const turns: ScratchTask = {
  id: "g4-47-turns",
  kind: "scratch",
  objective: "4.7.2.2",
  title: t("Маршрут в оборотах", "Айналыммен маршрут"),
  prompt: t(
    "Маршрут к звезде записан в оборотах колеса (1 оборот = 30 шагов): 4 оборота вправо, поворот направо на 90 градусов, 3 оборота вниз.",
    "Жұлдызға баратын маршрут дөңгелек айналымымен жазылған (1 айналым = 30 қадам): оңға 4 айналым, оңға 90 градусқа бұрылу, төмен 3 айналым.",
  ),
  starter: lap([]),
  reference: lap([repeat(4, [move(TURN)]), turnRight(90), repeat(3, [move(TURN)])]),
  also: [lap([repeat(12, [move(10)]), turnLeft(270), repeat(9, [move(10)])])],
  wrong: [
    { project: lap([move(120), turnRight(90), move(90)]), feedback: F.motor.ru },
    { project: lap([repeat(3, [move(TURN)]), turnRight(90), repeat(3, [move(TURN)])]), feedback: F.leg1.ru },
    { project: lap([repeat(4, [move(TURN)]), turnLeft(90), repeat(3, [move(TURN)])]), feedback: F.turn.ru },
    { project: lap([repeat(4, [move(TURN)]), turnRight(90), repeat(2, [move(TURN)])]), feedback: F.leg2.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "reached", scenario: "run", sprite: "Робот", x: -30, y: 30, radius: 6, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: 175 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -36, max: -24 }, y: { min: -66, max: -54 }, feedback: F.leg2 },
  ],
};

const WARN = ["Препятствие!", "Кедергі!"];
const leftWall = (script: Block[]) => ({
  sprites: [robot(150, 0, [[whenFlag(), goTo(150, 0), pointIn(-90), ...script]]), wall(-170, 0)],
});

const reverse: ScratchTask = {
  id: "g4-47-sonar",
  kind: "scratch",
  objective: "4.7.2.1",
  title: t("Стена слева", "Сол жақтағы қабырға"),
  prompt: t(
    "Теперь стена слева, и робот едет влево. Пусть он едет по 5 шагов, пока ультразвук не покажет меньше 60, и скажет «Препятствие!».",
    "Енді қабырға сол жақта, робот солға жүреді. Ультрадыбыс 60-тан аз көрсеткенше ол 5 қадамнан жүріп, «Кедергі!» десін.",
  ),
  starter: leftWall([]),
  reference: leftWall([repeatUntil(lt(distanceTo("Стена"), 60), [move(5)]), sayFor("Препятствие!", 1)]),
  also: [leftWall([repeatUntil(lt(distanceTo("Стена"), 60), [move(4)]), sayFor("Кедергі!", 1)])],
  wrong: [
    { project: leftWall([repeat(55, [move(5)]), sayFor("Препятствие!", 1)]), feedback: F.sonar.ru },
    { project: leftWall([repeatUntil(lt(distanceTo("Стена"), 10), [move(5)]), sayFor("Препятствие!", 1)]), feedback: F.stop60.ru },
    { project: leftWall([repeatUntil(lt(distanceTo("Стена"), 60), [move(5)])]), feedback: F.warn.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.sonar },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -115, max: -100 }, feedback: F.stop60 },
    { kind: "said", scenario: "run", sprite: "Робот", text: WARN, feedback: F.warn },
  ],
};

export const g4_47: PrimaryLesson = {
  id: "g4-47",
  grade: 4,
  ktp: [47, 48],
  date: "2027-03-02",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: робот, датчики, обороты", "Қайталау: робот, датчиктер, айналымдар"),
  objectives: ["4.4.1.1", "4.7.1.1", "4.7.2.1", "4.7.2.2"],
  status: "published",
  tasks: [
    match(
      "g4-47-task",
      "4.4.1.1",
      t("Модель под задачу", "Міндетке сай модель"),
      t("Какую деталь добавить в модель робота для каждой задачи?", "Әр міндет үшін робот моделіне қай бөлшекті қосу керек?"),
      [
        ["line", t("Ехать по чёрной линии", "Қара сызықпен жүру"), t("датчик цвета", "түс датчигі"), emoji("🎨")],
        ["park", t("Встать за 10 см до стены", "Қабырғаға 10 см жетпей тоқтау"), t("ультразвуковой датчик", "ультрадыбыс датчигі"), emoji("📡")],
        ["button", t("Ехать после нажатия кнопки", "Түйме басылғаннан кейін жүру"), t("датчик касания", "жанасу датчигі"), emoji("👆")],
      ],
      t("Что роботу нужно «почувствовать»: цвет, расстояние или нажатие?", "Роботқа нені «сезу» керек: түсті ме, қашықтықты ма, басуды ма?"),
    ),
    cone,
    choice(
      "g4-47-control",
      "4.7.1.1",
      t("Программа или пульт?", "Бағдарлама ма, пульт пе?"),
      t("Робот должен сам проехать по одному и тому же маршруту 10 раз подряд. Как лучше им управлять?", "Робот бір маршрутпен қатарынан 10 рет өзі жүруі керек. Оны қалай басқарған дұрыс?"),
      [
        ["program", t("Программой с циклом «повторить 10 раз»", "«10 рет қайталау» циклі бар бағдарламамен")],
        ["remote", t("Пультом: нажимать стрелки 10 раз", "Пультпен: нұсқарларды 10 рет басу")],
        ["hand", t("Толкать рукой", "Қолмен итеру")],
      ],
      "program",
      t("«Сам» и «10 раз подряд» — какой способ не требует человека?", "«Өзі» және «қатарынан 10 рет» — қай тәсілге адам керек емес?"),
    ),
    turns,
    reverse,
    choice(
      "g4-47-turns-q",
      "4.7.2.2",
      t("Сколько оборотов?", "Неше айналым?"),
      t("До финиша 210 шагов. Колесо проезжает 30 шагов за оборот. Сколько оборотов нужно?", "Мәреге дейін 210 қадам. Дөңгелек бір айналымда 30 қадам жүреді. Неше айналым керек?"),
      [
        ["7", t("7", "7")],
        ["6", t("6", "6")],
        ["240", t("240", "240")],
      ],
      "7",
      t("Сколько раз по 30 помещается в 210?", "210-ға 30 неше рет сыяды?"),
    ),
  ],
};
