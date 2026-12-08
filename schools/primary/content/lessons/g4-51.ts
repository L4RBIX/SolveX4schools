import {
  changeVar, distanceTo, goTo, lt, move, penClear, penDown, penUp, pointIn, repeat, repeatUntil, sayFor, setVar, turnLeft, turnRight, variable, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, emoji, match, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, garage, keepName, robot, wall } from "./scenes";

/**
 * 4 класс, КТП 51–52, 16.03.2027 — пробный СОЧ за 3 четверть.
 * All eleven objectives of the quarter (4.3А Scratch and 4.3В Robotics):
 * five in real Scratch, six in short questions. Practice, not the school's
 * СОЧ: hints, retries, and a review per objective at the end.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];

const F = {
  pen: t("Кот ходит, но не рисует. Опусти перо.", "Мысық жүреді, бірақ сурет салмайды. Қауырсынды түсір."),
  eight: t("У восьмиугольника 8 сторон: повтори 8 раз.", "Сегізбұрыштың 8 қабырғасы бар: 8 рет қайтала."),
  closed: t("Фигура не замкнулась: 360 градусов на 8 поворотов — по 45.", "Фигура тұйықталмады: 360 градус 8 бұрылысқа — 45-тен."),
  total: t("В конце «сумма» должна быть 15 (1 + 2 + 3 + 4 + 5). Что прибавляется каждый раз — 1 или «шаг»?", "Соңында «сумма» 15 болуы керек (1 + 2 + 3 + 4 + 5). Әр рет не қосылады — 1 ме, әлде «шаг» па?"),
  motor: t("Робот едет мотором: «повторить … раз» и внутри «идти … шагов».", "Робот мотормен жүреді: «… рет қайталау» және ішінде «… қадамға жылжу»."),
  leg1: t("Сначала робот едет вверх 100 шагов — до y: 0.", "Алдымен робот жоғары 100 қадам жүреді — y: 0-ге дейін."),
  turn: t("Потом поворот направо — к гаражу.", "Содан кейін оңға — гаражға қарай бұрылу."),
  leg2: t("После поворота робот едет 200 шагов вправо — в гараж (x: 100).", "Бұрылғаннан кейін робот оңға 200 қадам жүреді — гаражға (x: 100)."),
  sonar: t("Нужен ультразвуковой датчик: «расстояние до [Стена]».", "Ультрадыбыс датчигі керек: «[Стена] дейінгі қашықтық»."),
  stop50: t("Робот должен встать, когда до стены меньше 50 шагов, — около x: 100.", "Қабырғаға дейін 50 қадамнан аз қалғанда робот тоқтауы керек — шамамен x: 100-де."),
  four: t("4 оборота по 30 шагов — 120 шагов: от x: -120 до x: 0.", "30 қадамнан 4 айналым — 120 қадам: x: -120-дан x: 0-ге дейін."),
};

const draw = (script: Block[]) => ({
  extensions: ["pen"],
  sprites: [cat(-30, -90, [[whenFlag(), penUp(), goTo(-30, -90), pointIn(90), penClear(), ...script]], { rotationStyle: "all around" })],
});

const octagon: ScratchTask = {
  id: "g4-51-octagon",
  kind: "scratch",
  objective: "4.4.3.1",
  title: t("Восьмиугольник", "Сегізбұрыш"),
  prompt: t("Кот рисует восьмиугольник: 8 сторон по 50 шагов, поворот на 45 градусов. Используй цикл.", "Мысық сегізбұрыш салады: 50 қадамнан 8 қабырға, 45 градусқа бұрылу. Цикл қолдан."),
  starter: draw([]),
  reference: draw([penDown(), repeat(8, [move(50), turnLeft(45)])]),
  also: [draw([penDown(), repeat(8, [move(50), turnRight(45)])])],
  wrong: [
    { project: draw([repeat(8, [move(50), turnLeft(45)])]), feedback: F.pen.ru },
    { project: draw([penDown(), repeat(6, [move(50), turnLeft(45)])]), feedback: F.eight.ru },
    { project: draw([penDown(), repeat(8, [move(50), turnLeft(60)])]), feedback: F.closed.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Кот"),
    { kind: "penStrokes", scenario: "run", min: 1, feedback: F.pen },
    { kind: "penStrokes", scenario: "run", min: 8, feedback: F.eight },
    { kind: "penStrokes", scenario: "run", closed: true, feedback: F.closed },
  ],
};

const summer = (add: Block | number) => ({
  variables: { сумма: 0, шаг: 0 },
  sprites: [cat(0, -40, [[whenFlag(), setVar("сумма", 0), setVar("шаг", 0), repeat(5, [changeVar("шаг", 1), changeVar("сумма", add)]), sayFor(variable("сумма"), 2)]])],
});

const sum: ScratchTask = {
  id: "g4-51-sum",
  kind: "scratch",
  objective: "4.4.4.2",
  title: t("Найди ошибку: сумма", "Қатені тап: қосынды"),
  prompt: t("Кот должен сложить числа от 1 до 5 и сказать 15. А он говорит 5. Найди ошибку в коде.", "Мысық 1-ден 5-ке дейінгі сандарды қосып, 15 деуі керек. Ал ол 5 дейді. Кодтағы қатені тап."),
  starter: summer(1),
  reference: summer(variable("шаг")),
  wrong: [{ project: summer(1), feedback: F.total.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 20 }] }],
  checks: [
    keepName("Кот"),
    { kind: "variable", scenario: "run", name: "сумма", equals: 15, feedback: F.total },
  ],
};

const lap = (script: Block[]) => ({
  sprites: [robot(-100, -100, [[whenFlag(), goTo(-100, -100), pointIn(0), ...script]], { rotationStyle: "all around" }), garage(100, 0)],
});

const route: ScratchTask = {
  id: "g4-51-route",
  kind: "scratch",
  objective: "4.7.1.1",
  title: t("В гараж", "Гаражға"),
  prompt: t("Робот смотрит вверх. Он едет 100 шагов вверх, поворачивает направо на 90 градусов и едет 200 шагов в гараж. Используй мотор.", "Робот жоғары қарап тұр. Ол жоғары 100 қадам жүріп, оңға 90 градусқа бұрылады да, гаражға 200 қадам жүреді. Моторды қолдан."),
  starter: lap([]),
  reference: lap([repeat(10, [move(10)]), turnRight(90), repeat(20, [move(10)])]),
  also: [lap([repeat(5, [move(20)]), turnRight(90), repeat(10, [move(20)])])],
  wrong: [
    { project: lap([move(100), turnRight(90), move(200)]), feedback: F.motor.ru },
    { project: lap([repeat(5, [move(10)]), turnRight(90), repeat(20, [move(10)])]), feedback: F.leg1.ru },
    { project: lap([repeat(10, [move(10)]), turnLeft(90), repeat(20, [move(10)])]), feedback: F.turn.ru },
    { project: lap([repeat(10, [move(10)]), turnRight(90), repeat(10, [move(10)])]), feedback: F.leg2.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 45 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "reached", scenario: "run", sprite: "Робот", x: -100, y: 0, radius: 6, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: 85, max: 95 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 94, max: 106 }, y: { min: -6, max: 6 }, feedback: F.leg2 },
  ],
};

const toWall = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), wall(150, 0)] });

const sonar: ScratchTask = {
  id: "g4-51-sonar",
  kind: "scratch",
  objective: "4.7.2.1",
  title: t("Ультразвук", "Ультрадыбыс"),
  prompt: t("Робот едет по 5 шагов и останавливается, когда до стены меньше 50 шагов.", "Робот 5 қадамнан жүріп, қабырғаға дейін 50 қадамнан аз қалғанда тоқтайды."),
  starter: toWall([]),
  reference: toWall([repeatUntil(lt(distanceTo("Стена"), 50), [move(5)])]),
  wrong: [
    { project: toWall([repeat(54, [move(5)])]), feedback: F.sonar.ru },
    { project: toWall([repeatUntil(lt(distanceTo("Стена"), 150), [move(5)])]), feedback: F.stop50.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_distanceto", sprite: "Робот", feedback: F.sonar },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 95, max: 110 }, feedback: F.stop50 },
  ],
};

const four = (script: Block[]) => ({ sprites: [robot(-120, -40, [[whenFlag(), goTo(-120, -40), pointIn(90), ...script]])] });

const wheel: ScratchTask = {
  id: "g4-51-turns",
  kind: "scratch",
  objective: "4.7.2.2",
  title: t("4 оборота", "4 айналым"),
  prompt: t("Колесо за оборот проезжает 30 шагов. Пусть робот проедет ровно 4 оборота.", "Дөңгелек бір айналымда 30 қадам жүреді. Робот дәл 4 айналым жүрсін."),
  starter: four([]),
  reference: four([repeat(4, [move(30)])]),
  also: [four([repeat(12, [move(10)])])],
  wrong: [
    { project: four([move(120)]), feedback: F.motor.ru },
    { project: four([repeat(4, [move(10)])]), feedback: F.four.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -5, max: 5 }, feedback: F.four },
  ],
};

export const g4_51: PrimaryLesson = {
  id: "g4-51",
  grade: 4,
  ktp: [51, 52],
  date: "2027-03-16",
  kind: "mock",
  icon: "🎯",
  title: t("Пробный СОЧ: 3 четверть", "Сынақ ТЖБ: 3-тоқсан"),
  objectives: ["4.4.3.1", "4.4.3.2", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.4.1", "4.4.4.2", "4.4.1.1", "4.7.1.1", "4.7.2.1", "4.7.2.2"],
  status: "published",
  prep: { for: "soch", number: null, section: t("4.3А Программирование в Scratch · 4.3В Робототехника", "4.3А Scratch-та бағдарламалау · 4.3В Робототехника") },
  tasks: [
    choice(
      "g4-51-structure",
      "4.4.2.1",
      t("Структура цикла", "Цикл құрылымы"),
      t("Что выполнится один раз в программе ниже?", "Төмендегі бағдарламада не бір рет орындалады?"),
      [
        ["after", t("«говорить Финиш»", "«Мәре айту»")],
        ["move", t("«идти 20 шагов»", "«20 қадамға жылжу»")],
        ["costume", t("«следующий костюм»", "«келесі костюм»")],
      ],
      "after",
      t("Найди блоки, которые стоят вне «повторить».", "«Қайталау» сыртында тұрған блоктарды тап."),
      { code: t("когда щёлкнут по зелёному флагу\nповторить (10) раз\n  идти (20) шагов\n  следующий костюм\nконец\nговорить [Финиш!]") },
    ),
    octagon,
    order(
      "g4-51-scenario",
      "4.4.3.2",
      t("Сценарий «Снегопад»", "«Қар жауу» сценарийі"),
      t("Снежинка падает сверху вниз снова и снова. Расставь сценарий по порядку.", "Қарлы түйіршік жоғарыдан төмен қайта-қайта түседі. Сценарийді ретімен қой."),
      [
        ["flag", t("Нажали флажок", "Жалауша басылды")],
        ["forever", t("Повторять всегда:", "Әрқашан:")],
        ["top", t("перейти наверх сцены", "сахнаның жоғарғы жағына бару")],
        ["fall", t("повторить 30 раз: изменить y на -10", "30 рет қайталау: y-ті -10 ге өзгерту")],
      ],
      t("Падение повторяется всегда, а каждое падение начинается сверху.", "Түсу әрқашан қайталанады, ал әр түсу жоғарыдан басталады."),
    ),
    choice(
      "g4-51-efficient",
      "4.4.2.2",
      t("Эффективно", "Тиімді"),
      t("Кот должен нарисовать 10 одинаковых ступенек. Какой способ лучше?", "Мысық 10 бірдей баспалдақ салуы керек. Қай тәсіл жақсы?"),
      [
        ["loop", t("Одна ступенька внутри «повторить 10 раз»", "«10 рет қайталау» ішінде бір баспалдақ")],
        ["copy", t("Скопировать блоки ступеньки 10 раз", "Баспалдақ блоктарын 10 рет көшіру")],
        ["hand", t("Нарисовать в редакторе костюмов", "Костюм редакторында салу")],
      ],
      "loop",
      t("Какой способ легче поменять, если ступенек станет 20?", "Баспалдақ 20 болса, қай тәсілді өзгерту оңай?"),
    ),
    match(
      "g4-51-life",
      "4.4.2.3",
      t("Циклы в жизни", "Өмірдегі циклдер"),
      t("Соедини пример с видом цикла.", "Мысалды цикл түрімен сәйкестендір."),
      [
        ["stairs", t("Подняться на 12 ступенек", "12 басқышқа көтерілу"), t("повторить 12 раз", "12 рет қайталау"), emoji("👣")],
        ["seasons", t("Времена года сменяют друг друга", "Жыл мезгілдері бірін-бірі алмастырады"), t("повторять всегда", "әрқашан"), emoji("🍂")],
        ["rain", t("Сидеть дома, пока не кончится дождь", "Жаңбыр тоқтағанша үйде отыру"), t("повторять, пока не …", "… болғанға дейін қайталау"), emoji("☔")],
      ],
      t("Где число повторов известно? Где ждут события? Что не кончается?", "Қайталау саны қай жерде белгілі? Қай жерде оқиғаны күтеді? Не бітпейді?"),
    ),
    choice(
      "g4-51-test",
      "4.4.4.1",
      t("Тестирование", "Тестілеу"),
      t("Программа пускает на аттракцион, если рост 120 см или больше. Какие значения роста проверить?", "Бойы 120 см немесе одан жоғары болса, бағдарлама аттракционға жібереді. Бойдың қай мәндерін тексеру керек?"),
      [
        ["border", t("119, 120 и 121", "119, 120 және 121")],
        ["tall", t("150 и 170", "150 және 170")],
        ["one", t("Только 100", "Тек 100")],
      ],
      "border",
      t("Ошибки прячутся на границе правила. Какое число здесь граница?", "Қателер ереженің шекарасында жасырынады. Мұнда қай сан шекара?"),
    ),
    sum,
    match(
      "g4-51-parts",
      "4.4.1.1",
      t("Модель робота", "Робот моделі"),
      t("Соедини деталь робота с её работой.", "Робот бөлшегін оның жұмысымен сәйкестендір."),
      [
        ["brain", t("Контроллер", "Контроллер"), t("выполняет программу", "бағдарламаны орындайды"), emoji("🧠")],
        ["wheel", t("Мотор с колесом", "Дөңгелекті мотор"), t("везёт робота", "роботты жүргізеді"), emoji("🚗")],
        ["sonar", t("Ультразвуковой датчик", "Ультрадыбыс датчигі"), t("измеряет расстояние", "қашықтықты өлшейді"), emoji("📡")],
      ],
      t("Что думает, что движет, а что «смотрит» вперёд?", "Қайсысы ойлайды, қайсысы қозғайды, ал қайсысы алға «қарайды»?"),
    ),
    route,
    sonar,
    wheel,
  ],
};
