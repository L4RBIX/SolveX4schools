import {
  goTo, move, penClear, penDown, penUp, pointIn, repeat, repeatUntil, say, sayFor, touching, turnLeft, turnRight, whenFlag, forever, ifThen, stopAll,
  type Block,
} from "../../grader/build-project";
import { choice, emoji, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, star } from "./scenes";

/**
 * 4 класс, КТП 39–40, 02.02.2027 — «Повторение» по разделу 3.3А.
 * All seven objectives of the section: loops by a scenario, loop structure,
 * real-life loops, testing and debugging. Hints on, retries on.
 */

const F = {
  pen: t("Кот ходит, но не рисует. Опусти перо перед циклом.", "Мысық жүреді, бірақ сурет салмайды. Циклге дейін қауырсынды түсір."),
  sides: t("У треугольника 3 стороны: кот должен провести 3 линии.", "Үшбұрыштың 3 қабырғасы бар: мысық 3 сызық сызуы керек."),
  closed: t("Фигура не замкнулась. Чтобы обойти треугольник, кот поворачивает на 120 градусов.", "Фигура тұйықталмады. Үшбұрышты айналып шығу үшін мысық 120 градусқа бұрылады."),
  hexClosed: t("Шестиугольник не замкнулся. 360 градусов делятся на 6 поворотов — сколько в одном?", "Алтыбұрыш тұйықталмады. 360 градус 6 бұрылысқа бөлінеді — біреуінде неше градус?"),
  hexSides: t("У шестиугольника 6 сторон. Сколько раз повторяется цикл?", "Алтыбұрыштың 6 қабырғасы бар. Цикл неше рет қайталанады?"),
  sensor: t("Пусть кот идёт, пока не коснётся звезды: возьми «касается [Звезда]?».", "Мысық жұлдызға тигенше жүрсін: «[Звезда]ге тиді ме?» блогын ал."),
  arrive: t("Коснувшись звезды, кот говорит «Звезда моя!».", "Жұлдызға тиген соң мысық «Жұлдыз менікі!» дейді."),
  early: t("Кот сказал это раньше, чем дошёл. Сначала цикл «пока не коснётся», потом слова.", "Мысық жетпей тұрып айтты. Алдымен «тигенге дейін» циклі, содан кейін сөз."),
};

const draw = (script: Block[]) => ({
  extensions: ["pen"],
  sprites: [cat(-50, -50, [[whenFlag(), penUp(), goTo(-50, -50), pointIn(90), penClear(), ...script]], { rotationStyle: "all around" })],
});

const triangle: ScratchTask = {
  id: "g4-39-triangle",
  kind: "scratch",
  objective: "4.4.3.1",
  title: t("Треугольник", "Үшбұрыш"),
  prompt: t(
    "Сценарий: кот опускает перо и обходит треугольник со сторонами по 100 шагов. Используй цикл: у треугольника 3 одинаковые стороны и 3 одинаковых поворота.",
    "Сценарий: мысық қауырсынды түсіріп, қабырғасы 100 қадамнан болатын үшбұрышты айналып шығады. Цикл қолдан: үшбұрыштың 3 бірдей қабырғасы және 3 бірдей бұрылысы бар.",
  ),
  starter: draw([]),
  reference: draw([penDown(), repeat(3, [move(100), turnLeft(120)])]),
  also: [draw([penDown(), repeat(3, [move(100), turnRight(120)])]), draw([penDown(), repeat(3, [turnLeft(120), move(100)])])],
  wrong: [
    { project: draw([repeat(3, [move(100), turnLeft(120)])]), feedback: F.pen.ru },
    { project: draw([penDown(), repeat(2, [move(100), turnLeft(120)])]), feedback: F.sides.ru },
    { project: draw([penDown(), repeat(3, [move(100), turnLeft(90)])]), feedback: F.closed.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Кот"),
    { kind: "penStrokes", scenario: "run", min: 1, feedback: F.pen },
    { kind: "penStrokes", scenario: "run", min: 3, feedback: F.sides },
    { kind: "penStrokes", scenario: "run", closed: true, feedback: F.closed },
  ],
};

const hexagon: ScratchTask = {
  id: "g4-39-hexagon",
  kind: "scratch",
  objective: "4.4.4.2",
  title: t("Найди ошибку: шестиугольник", "Қатені тап: алтыбұрыш"),
  prompt: t(
    "Кот должен нарисовать шестиугольник, но фигура не замыкается. Запусти программу, посмотри на рисунок и найди ошибку в коде.",
    "Мысық алтыбұрыш салуы керек, бірақ фигура тұйықталмайды. Бағдарламаны іске қосып, суретке қара да, кодтағы қатені тап.",
  ),
  starter: draw([penDown(), repeat(6, [move(60), turnLeft(90)])]),
  reference: draw([penDown(), repeat(6, [move(60), turnLeft(60)])]),
  also: [draw([penDown(), repeat(6, [move(60), turnRight(60)])])],
  wrong: [
    { project: draw([penDown(), repeat(6, [move(60), turnLeft(90)])]), feedback: F.hexClosed.ru },
    { project: draw([penDown(), repeat(5, [move(60), turnLeft(60)])]), feedback: F.hexSides.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [
    keepName("Кот"),
    { kind: "penStrokes", scenario: "run", min: 6, feedback: F.hexSides },
    { kind: "penStrokes", scenario: "run", closed: true, feedback: F.hexClosed },
  ],
};

const MINE = ["Звезда моя!", "Жұлдыз менікі!"];
const toStar = (script: Block[]) => ({ sprites: [cat(-150, 0, [[whenFlag(), goTo(-150, 0), ...script]]), star(150, 0)] });

const untilStar: ScratchTask = {
  id: "g4-39-until",
  kind: "scratch",
  objective: "4.4.3.2",
  title: t("Пока не коснётся", "Тигенге дейін"),
  prompt: t(
    "Сценарий: кот идёт по 5 шагов, пока не коснётся звезды, а потом говорит «Звезда моя!». Звезду могут передвинуть — кот всё равно должен остановиться у неё.",
    "Сценарий: мысық жұлдызға тигенше 5 қадамнан жүреді, содан кейін «Жұлдыз менікі!» дейді. Жұлдызды жылжытуы мүмкін — мысық бәрібір оның жанында тоқтауы керек.",
  ),
  starter: toStar([]),
  reference: toStar([repeatUntil(touching("Звезда"), [move(5)]), sayFor("Звезда моя!", 1)]),
  also: [toStar([forever([ifThen(touching("Звезда"), [say("Жұлдыз менікі!"), stopAll()]), move(5)])])],
  wrong: [
    { project: toStar([repeat(46, [move(5)]), sayFor("Звезда моя!", 1)]), feedback: F.sensor.ru },
    { project: toStar([repeatUntil(touching("Звезда"), [move(5)])]), feedback: F.arrive.ru },
    { project: toStar([sayFor("Звезда моя!", 1), repeatUntil(touching("Звезда"), [move(5)])]), feedback: F.early.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: "sensing_touchingobject", sprite: "Кот", feedback: F.sensor },
    { kind: "said", scenario: "run", sprite: "Кот", text: MINE, feedback: F.arrive },
    { kind: "said", scenario: "run", sprite: "Кот", text: MINE, absent: true, where: { x: { max: 0 } }, feedback: F.early },
  ],
};

export const g4_39: PrimaryLesson = {
  id: "g4-39",
  grade: 4,
  ktp: [39, 40],
  date: "2027-02-02",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: циклы и отладка", "Қайталау: циклдер және жөндеу"),
  objectives: ["4.4.3.1", "4.4.3.2", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.4.1", "4.4.4.2"],
  status: "published",
  tasks: [
    choice(
      "g4-39-parts",
      "4.4.2.1",
      t("Части цикла", "Цикл бөліктері"),
      t("В программе «повторить 6 раз: идти 60, повернуть на 60» что такое «6»?", "«6 рет қайталау: 60 жүру, 60-қа бұрылу» бағдарламасында «6» деген не?"),
      [
        ["head", t("Сколько раз выполнится тело цикла", "Цикл денесі неше рет орындалатыны")],
        ["steps", t("Сколько шагов пройдёт кот", "Мысық неше қадам жүретіні")],
        ["angle", t("На сколько градусов повернёт кот", "Мысық неше градусқа бұрылатыны")],
      ],
      "head",
      t("Число в заголовке цикла и числа внутри него отвечают на разные вопросы.", "Цикл тақырыбындағы сан мен оның ішіндегі сандар әртүрлі сұраққа жауап береді."),
    ),
    triangle,
    match(
      "g4-39-life",
      "4.4.2.3",
      t("Что повторяется?", "Не қайталанады?"),
      t("Соедини дело с тем, что в нём повторяется.", "Істі ондағы қайталанатын нәрсемен сәйкестендір."),
      [
        ["stairs", t("Подняться на 5 этаж", "5-қабатқа көтерілу"), t("шаг на ступеньку", "басқышқа бір қадам"), emoji("🏢")],
        ["skip", t("Прыгать на скакалке", "Секіртпемен секіру"), t("прыжок через верёвку", "жіптен секіру"), emoji("🤸")],
        ["clap", t("Хлопать, пока играет песня", "Ән ойнап тұрғанша шапалақтау"), t("хлопок", "шапалақ"), emoji("👏")],
      ],
      t("В каждом деле есть одно действие, которое делают снова и снова. Какое?", "Әр істе қайта-қайта жасалатын бір әрекет бар. Қайсысы?"),
    ),
    untilStar,
    choice(
      "g4-39-test",
      "4.4.4.1",
      t("Как проверить?", "Қалай тексеру керек?"),
      t("Кот должен говорить «Чётное», если ответ делится на 2. Какие ответы помогут проверить программу?", "Жауап 2-ге бөлінсе, мысық «Жұп» деуі керек. Бағдарламаны тексеруге қай жауаптар көмектеседі?"),
      [
        ["both", t("4 и 7 — чётное и нечётное", "4 және 7 — жұп және тақ")],
        ["even", t("2, 4 и 6", "2, 4 және 6")],
        ["one", t("Только 10", "Тек 10")],
      ],
      "both",
      t("Чтобы проверить обе ветки «если … иначе», нужен ответ для каждой.", "«Егер … әйтпесе» екі тармағын тексеру үшін әрқайсысына жауап керек."),
    ),
    hexagon,
    choice(
      "g4-39-efficient",
      "4.4.2.2",
      t("Самый короткий путь", "Ең қысқа жол"),
      t("Кот должен пройти 300 шагов. Какая программа короче всего?", "Мысық 300 қадам жүруі керек. Қай бағдарлама ең қысқа?"),
      [
        ["loop", t("повторить 6 раз: идти 50 шагов", "6 рет қайталау: 50 қадамға жылжу")],
        ["six", t("шесть блоков «идти 50 шагов» подряд", "қатарынан алты «50 қадамға жылжу» блогы")],
        ["three", t("три блока «идти 100 шагов» подряд", "қатарынан үш «100 қадамға жылжу» блогы")],
      ],
      "loop",
      t("Посчитай блоки в каждой программе. Цикл с телом — это 2 блока.", "Әр бағдарламадағы блоктарды сана. Денесі бар цикл — 2 блок."),
    ),
  ],
};
