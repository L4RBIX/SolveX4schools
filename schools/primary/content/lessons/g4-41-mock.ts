import {
  bounceOnEdge, changeVar, goTo, keyPressed, move, penClear, penDown, penUp, pointIn, repeat, repeatUntil, sayFor, setVar, turnLeft, turnRight, variable, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, emoji, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName } from "./scenes";

/**
 * 4 класс, КТП 41–42, 07.02.2027 — тренировка к СОР 1 по разделу
 * «4.3А Программирование в Scratch». The KTP holds СОР1 in the row of the
 * first robotics lesson (g4-41), so the practice test is its own entry.
 * Practice, not the school's СОР: hints, retries, a review per objective.
 */

const F = {
  pen: t("Кот ходит, но не рисует. Опусти перо перед циклом.", "Мысық жүреді, бірақ сурет салмайды. Циклге дейін қауырсынды түсір."),
  five: t("У пятиугольника 5 сторон: повтори 5 раз.", "Бесбұрыштың 5 қабырғасы бар: 5 рет қайтала."),
  closed: t("Фигура не замкнулась: поворачивай на 72 градуса.", "Фигура тұйықталмады: 72 градусқа бұрыл."),
  patrol: t("Кот должен бегать по сцене туда-обратно: «идти 10 шагов» и «если на краю, оттолкнуться» внутри цикла.", "Мысық сахнада ары-бері жүгіруі керек: цикл ішінде «10 қадамға жылжу» және «шетте болса, әрі итерілу»."),
  stop: t("После пробела кот должен остановиться. Возьми «повторять, пока не <клавиша [пробел] нажата?>».", "Пробелден кейін мысық тоқтауы керек. «<[пробел] пернесі басылды ма?> болғанға дейін қайталау» блогын ал."),
  rest: t("Остановившись, кот говорит «Отдыхаю».", "Тоқтаған соң мысық «Демаламын» дейді."),
  even: t("В конце «число» должно быть 10: кот прибавляет по 2, пять раз.", "Соңында «число» 10 болуы керек: мысық 2-ден бес рет қосады."),
  say10: t("Кот должен назвать последнее число — 10.", "Мысық соңғы санды — 10-ды айтуы керек."),
};

const draw = (script: Block[]) => ({
  extensions: ["pen"],
  sprites: [cat(-40, -60, [[whenFlag(), penUp(), goTo(-40, -60), pointIn(90), penClear(), ...script]], { rotationStyle: "all around" })],
});

const pentagon: ScratchTask = {
  id: "g4-41-mock-pentagon",
  kind: "scratch",
  objective: "4.4.3.1",
  title: t("Пятиугольник", "Бесбұрыш"),
  prompt: t(
    "Сценарий: кот рисует пятиугольник со сторонами по 80 шагов. У него 5 одинаковых сторон, а поворачивать надо на 72 градуса.",
    "Сценарий: мысық қабырғасы 80 қадамнан болатын бесбұрыш салады. Оның 5 бірдей қабырғасы бар, ал 72 градусқа бұрылу керек.",
  ),
  starter: draw([]),
  reference: draw([penDown(), repeat(5, [move(80), turnLeft(72)])]),
  also: [draw([penDown(), repeat(5, [move(80), turnRight(72)])])],
  wrong: [
    { project: draw([repeat(5, [move(80), turnLeft(72)])]), feedback: F.pen.ru },
    { project: draw([penDown(), repeat(4, [move(80), turnLeft(72)])]), feedback: F.five.ru },
    { project: draw([penDown(), repeat(5, [move(80), turnLeft(90)])]), feedback: F.closed.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Кот"),
    { kind: "penStrokes", scenario: "run", min: 1, feedback: F.pen },
    { kind: "penStrokes", scenario: "run", min: 5, feedback: F.five },
    { kind: "penStrokes", scenario: "run", closed: true, feedback: F.closed },
  ],
};

const REST = ["Отдыхаю", "Демаламын"];
const runner = (script: Block[]) => ({ sprites: [cat(0, 0, [[whenFlag(), goTo(0, 0), pointIn(90), ...script]])] });

const untilSpace: ScratchTask = {
  id: "g4-41-mock-space",
  kind: "scratch",
  objective: "4.4.3.2",
  title: t("Бег до пробела", "Пробелге дейін жүгіру"),
  prompt: t(
    "Сценарий: кот бегает по сцене туда-обратно, пока не нажмут пробел. Тогда он останавливается и говорит «Отдыхаю».",
    "Сценарий: мысық пробел басылғанша сахнада ары-бері жүгіреді. Сонда ол тоқтап, «Демаламын» дейді.",
  ),
  starter: runner([]),
  reference: runner([repeatUntil(keyPressed("space"), [move(10), bounceOnEdge()]), sayFor("Отдыхаю", 1)]),
  also: [runner([repeatUntil(keyPressed("space"), [bounceOnEdge(), move(8)]), sayFor("Демаламын", 1)])],
  wrong: [
    { project: runner([repeat(10, [move(10), bounceOnEdge()]), sayFor("Отдыхаю", 1)]), feedback: F.patrol.ru },
    { project: runner([repeatUntil(keyPressed("space"), [move(10), bounceOnEdge()])]), feedback: F.rest.ru },
  ],
  scenarios: [
    {
      id: "run",
      steps: [
        { op: "flag" },
        { op: "frames", count: 80 },
        { op: "keyDown", key: "space" },
        { op: "frames", count: 3 },
        { op: "mark", label: "stopped" },
        { op: "frames", count: 20 },
      ],
    },
  ],
  checks: [
    keepName("Кот"),
    { kind: "visits", scenario: "run", sprite: "Кот", x: { min: 150 }, min: 1, feedback: F.patrol },
    { kind: "visits", scenario: "run", sprite: "Кот", x: { max: -150 }, min: 1, feedback: F.patrol },
    { kind: "moved", scenario: "run", sprite: "Кот", from: "stopped", dx: { min: -1, max: 1 }, feedback: F.stop },
    { kind: "said", scenario: "run", sprite: "Кот", text: REST, feedback: F.rest },
  ],
};

const evens = (by: number, times: number, reset = true) => ({
  variables: { число: 0 },
  sprites: [cat(0, -40, [[whenFlag(), ...(reset ? [setVar("число", 0)] : []), repeat(times, [changeVar("число", by), sayFor(variable("число"), 0.3)])]])],
});

const evenBug: ScratchTask = {
  id: "g4-41-mock-even",
  kind: "scratch",
  objective: "4.4.4.2",
  title: t("Чётные числа", "Жұп сандар"),
  prompt: t(
    "Кот должен назвать чётные числа: 2, 4, 6, 8, 10. А он говорит 1, 2, 3, 4, 5. Найди ошибку в коде и исправь её.",
    "Мысық жұп сандарды айтуы керек: 2, 4, 6, 8, 10. Ал ол 1, 2, 3, 4, 5 дейді. Кодтағы қатені тауып, түзет.",
  ),
  starter: evens(1, 5),
  reference: evens(2, 5),
  wrong: [
    { project: evens(1, 5), feedback: F.even.ru },
    { project: evens(2, 4), feedback: F.even.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Кот"),
    { kind: "variable", scenario: "run", name: "число", equals: 10, feedback: F.even },
    { kind: "said", scenario: "run", sprite: "Кот", text: "10", match: "number", feedback: F.say10 },
  ],
};

export const g4_41_mock: PrimaryLesson = {
  id: "g4-41-mock",
  grade: 4,
  ktp: [41, 42],
  date: "2027-02-07",
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР 1: программирование в Scratch", "1-БЖБ-ға дайындық: Scratch-та бағдарламалау"),
  objectives: ["4.4.3.1", "4.4.3.2", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.4.1", "4.4.4.2"],
  status: "published",
  prep: { for: "sor", number: 1, section: t("4.3А Программирование в Scratch", "4.3А Scratch-та бағдарламалау") },
  tasks: [
    choice(
      "g4-41-mock-body",
      "4.4.2.1",
      t("Тело цикла", "Цикл денесі"),
      t("Сколько раз кот скажет «Хоп!» и сколько раз «Всё!»?", "Мысық «Хоп!» деп неше рет, «Болды!» деп неше рет айтады?"),
      [
        ["3-1", t("«Хоп!» — 3 раза, «Всё!» — 1 раз", "«Хоп!» — 3 рет, «Болды!» — 1 рет")],
        ["3-3", t("Оба по 3 раза", "Екеуі де 3 реттен")],
        ["1-1", t("Оба по 1 разу", "Екеуі де 1 реттен")],
      ],
      "3-1",
      t("Что внутри «повторить», выполняется много раз. Что после — один раз.", "«Қайталау» ішіндегісі көп рет орындалады. Кейінгісі — бір рет."),
      { code: t("когда щёлкнут по зелёному флагу\nповторить (3) раз\n  говорить [Хоп!] (1) секунд\n  изменить y на (10)\nконец\nговорить [Всё!] (1) секунд", "когда щёлкнут по зелёному флагу\nповторить (3) раз\n  говорить [Хоп!] (1) секунд\n  изменить y на (10)\nконец\nговорить [Болды!] (1) секунд") },
    ),
    pentagon,
    match(
      "g4-41-mock-life",
      "4.4.2.3",
      t("Циклы в жизни", "Өмірдегі циклдер"),
      t("Соедини пример с видом цикла.", "Мысалды цикл түрімен сәйкестендір."),
      [
        ["laps", t("Пробежать 3 круга вокруг стадиона", "Стадионды 3 рет айналып жүгіру"), t("повторить 3 раза", "3 рет қайталау"), emoji("🏃")],
        ["day", t("День сменяет ночь", "Күн түнмен алмасады"), t("повторять всегда", "әрқашан"), emoji("🌗")],
        ["bus", t("Ждать на остановке, пока не придёт автобус", "Автобус келгенше аялдамада күту"), t("повторять, пока не …", "… болғанға дейін қайталау"), emoji("🚌")],
      ],
      t("Где число известно заранее? Где ждут события? Что не кончается?", "Қай жерде сан алдын ала белгілі? Қай жерде оқиғаны күтеді? Не бітпейді?"),
    ),
    untilSpace,
    choice(
      "g4-41-mock-test",
      "4.4.4.1",
      t("Тест", "Тест"),
      t("Кот говорит «Жарко», если температура больше 25, иначе «Прохладно». С какими ответами нужно проверить программу?", "Температура 25-тен жоғары болса, мысық «Ыстық» дейді, әйтпесе «Салқын». Бағдарламаны қай жауаптармен тексеру керек?"),
      [
        ["border", t("24, 25 и 26", "24, 25 және 26")],
        ["hot", t("30 и 40", "30 және 40")],
        ["zero", t("Только 0", "Тек 0")],
      ],
      "border",
      t("Самое важное число — то, что стоит в условии. Проверь его и соседей.", "Ең маңызды сан — шартта тұрғаны. Оны және көршілерін тексер."),
    ),
    evenBug,
    choice(
      "g4-41-mock-short",
      "4.4.2.2",
      t("Короче", "Қысқарақ"),
      t("Кот 4 раза прыгает: «изменить y на 50, ждать 0.3, изменить y на -50». Сколько блоков в программе с циклом?", "Мысық 4 рет секіреді: «y-ті 50 ге өзгерту, 0.3 секунд күту, y-ті -50 ге өзгерту». Циклі бар бағдарламада неше блок болады?"),
      [
        ["4", t("4 блока: цикл и 3 внутри", "4 блок: цикл және ішінде 3")],
        ["12", t("12 блоков", "12 блок")],
        ["3", t("3 блока", "3 блок")],
      ],
      "4",
      t("Один прыжок — 3 блока. Цикл — ещё один, а повторять прыжок 4 раза он будет сам.", "Бір секіру — 3 блок. Цикл — тағы біреу, ал секіруді 4 рет өзі қайталайды."),
    ),
  ],
};
