import { move, sayFor, turnLeft, whenFlag, type Block } from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 35–36, 19.01.2027 — «Алгоритмы».
 *   2.4.2.2 реализовать линейный алгоритм, заданный в словесной форме
 *
 * The algorithm arrives as numbered sentences; the child turns each sentence
 * into one block. The checks follow the sentences in order.
 */

const O = "2.4.2.2";
const GO = ["Я иду гулять!", "Мен серуенге барамын!"];
const HERE = ["Я пришёл!", "Мен келдім!"];

const F = {
  start: t("Шаг 1: кот сначала говорит «Я иду гулять!», ещё стоя на месте.", "1-қадам: мысық алдымен орнында тұрып «Мен серуенге барамын!» дейді."),
  walk: t("Шаг 2: кот должен пройти 200 шагов. Проверь число в блоке «идти».", "2-қадам: мысық 200 қадам жүруі керек. «Жүру» блогындағы санды тексер."),
  end: t("Шаг 3: дойдя до звезды, кот говорит «Я пришёл!».", "3-қадам: жұлдызға жеткенде мысық «Мен келдім!» дейді."),
  up: t("Шаг 2: повернись налево на 90 градусов, чтобы кот смотрел вверх.", "2-қадам: мысық жоғары қарауы үшін солға 90 градусқа бұрыл."),
  climb: t("Шаг 3: после поворота пройди 120 шагов — кот должен подняться к звезде.", "3-қадам: бұрылғаннан кейін 120 қадам жүр — мысық жұлдызға көтерілуі керек."),
};

const walkScene = (script: Block[]) => ({ sprites: [cat(-150, -40, [[whenFlag(), ...script]]), star(50, -40)] });

const walk: ScratchTask = {
  id: "g2-35-walk",
  kind: "scratch",
  objective: O,
  title: t("Прогулка по словам", "Сөзбен берілген серуен"),
  prompt: t(
    "Алгоритм: 1) Кот говорит «Я иду гулять!» 2 секунды. 2) Кот идёт 200 шагов. 3) Кот говорит «Я пришёл!». Собери его в Scratch.",
    "Алгоритм: 1) Мысық 2 секунд «Мен серуенге барамын!» дейді. 2) Мысық 200 қадам жүреді. 3) Мысық «Мен келдім!» дейді. Оны Scratch-та құрастыр.",
  ),
  starter: walkScene([]),
  reference: walkScene([sayFor("Я иду гулять!", 2), move(200), sayFor("Я пришёл!", 2)]),
  wrong: [
    { project: walkScene([move(200), sayFor("Я пришёл!", 2)]), feedback: F.start.ru },
    { project: walkScene([sayFor("Я иду гулять!", 2), move(100), sayFor("Я пришёл!", 2)]), feedback: F.walk.ru },
    { project: walkScene([sayFor("Я иду гулять!", 2), sayFor("Я пришёл!", 2), move(200)]), feedback: F.end.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "run", sprite: "Кот", text: GO, where: { x: { max: -140 } }, feedback: F.start },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 40, max: 60 }, feedback: F.walk },
    { kind: "said", scenario: "run", sprite: "Кот", text: HERE, where: { x: { min: 40 } }, feedback: F.end },
  ],
};

const climbScene = (script: Block[]) => ({ sprites: [cat(0, -120, [[whenFlag(), ...script]]), star(0, 40)] });

const climb: ScratchTask = {
  id: "g2-35-climb",
  kind: "scratch",
  objective: O,
  title: t("Вверх к звезде", "Жұлдызға қарай жоғары"),
  prompt: t(
    "Звезда над котом. Алгоритм: 1) Скажи «Вперёд!» 1 секунду. 2) Повернись налево на 90 градусов. 3) Иди 120 шагов.",
    "Жұлдыз мысықтың үстінде. Алгоритм: 1) 1 секунд «Алға!» де. 2) Солға 90 градусқа бұрыл. 3) 120 қадам жүр.",
  ),
  starter: climbScene([]),
  reference: climbScene([sayFor("Вперёд!", 1), turnLeft(90), move(120)]),
  wrong: [
    { project: climbScene([sayFor("Вперёд!", 1), move(120)]), feedback: F.up.ru },
    { project: climbScene([sayFor("Вперёд!", 1), turnLeft(90), move(40)]), feedback: F.climb.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(2) }] }],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["motion_turnleft", "motion_turnright", "motion_pointindirection"], sprite: "Кот", feedback: F.up },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: -10, max: 10 }, feedback: F.up },
    { kind: "position", scenario: "run", sprite: "Кот", y: { min: -10, max: 10 }, feedback: F.climb },
  ],
};

export const g2_35: PrimaryLesson = {
  id: "g2-35",
  grade: 2,
  ktp: [35, 36],
  date: "2027-01-19",
  icon: "📜",
  title: t("Алгоритм из слов", "Сөзбен берілген алгоритм"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g2-35-learn",
      O,
      t("Слова → блоки", "Сөздер → блоктар"),
      [
        t("Алгоритм можно записать словами: «1) скажи… 2) иди… 3) повернись…».", "Алгоритмді сөзбен жазуға болады: «1) айт… 2) жүр… 3) бұрыл…»."),
        t("Чтобы выполнить его в Scratch, каждое предложение превращаем в один блок и ставим блоки в том же порядке.", "Оны Scratch-та орындау үшін әр сөйлемді бір блокқа айналдырып, блоктарды сол ретпен қоямыз."),
        t("Числа из слов переносим в блоки точно: «200 шагов» — это 200, а не 100.", "Сөздегі сандарды блоктарға дәл көшіреміз: «200 қадам» — бұл 200, 100 емес."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nговорить [Я иду гулять!] (2) секунд\nидти (200) шагов\nговорить [Я пришёл!] (2) секунд", "когда щёлкнут по зелёному флагу\nговорить [Мен серуенге барамын!] (2) секунд\nидти (200) шагов\nговорить [Мен келдім!] (2) секунд") },
    ),
    order(
      "g2-35-blocks",
      O,
      t("Собери по словам", "Сөз бойынша құрастыр"),
      t("Алгоритм: «Кот поздоровался, прошёл 50 шагов, повернулся направо и сказал «Пока!»». Расставь блоки.", "Алгоритм: «Мысық амандасты, 50 қадам жүрді, оңға бұрылды да, «Сау бол!» деді». Блоктарды ретімен қой."),
      [
        ["hi", t("сказать [Привет!]", "сказать [Сәлем!]")],
        ["move", t("идти (50) шагов", "идти (50) шагов")],
        ["turn", t("повернуть вправо на (90) градусов", "повернуть вправо на (90) градусов")],
        ["bye", t("сказать [Пока!]", "сказать [Сау бол!]")],
      ],
      t("Читай алгоритм слева направо: какое действие названо первым?", "Алгоритмді солдан оңға оқы: қай әрекет бірінші аталған?"),
      { blocks: true },
    ),
    walk,
    climb,
    choice(
      "g2-35-number",
      O,
      t("Какое число?", "Қандай сан?"),
      t("В словах сказано: «Иди 30 шагов три раза подряд». Сколько шагов пройдёт кот всего?", "Сөзде: «Қатарынан үш рет 30 қадам жүр» делінген. Мысық барлығы неше қадам жүреді?"),
      [
        ["30", t("30", "30")],
        ["33", t("33", "33")],
        ["90", t("90", "90")],
        ["3", t("3", "3")],
      ],
      "90",
      t("Три раза по 30: 30 + 30 + 30.", "Үш рет 30: 30 + 30 + 30."),
    ),
  ],
};
