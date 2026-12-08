import { changeY, move, sayFor, wait, whenFlag, type Block } from "../../grader/build-project";
import { art, learn, order, emoji } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { apple, cat, keepName, seconds } from "./scenes";

/**
 * 1 класс, КТП 45–46, 02.03.2027 — «Учимся программировать».
 *   1.4.3.3 реализовать алгоритм по готовому сценарию в среде программирования Scratch
 *
 * The scenario is given in words and pictures; the child turns it into blocks.
 * Order matters and is checked: "first say hello, then walk" is a different
 * program from "walk, then say hello".
 */

const O = "1.4.3.3";

const F = {
  silent: t("Кот молчит. Возьми фиолетовый блок «говорить» и поставь под флажок.", "Мысық үндемейді. Күлгін «айту» блогын алып, жалаушаның астына қой."),
  hello: t("Кот должен сказать именно «Привет!».", "Мысық дәл «Сәлем!» деп айтуы керек."),
  first: t("Сначала кот здоровается, а потом идёт. Поменяй блоки местами.", "Алдымен мысық амандасады, содан кейін жүреді. Блоктардың орнын ауыстыр."),
  short: t("Кот не дошёл до яблока. Поставь в блоке «идти» число побольше.", "Мысық алмаға жетпеді. «Жүру» блогына үлкенірек сан қой."),
  far: t("Кот прошёл мимо яблока. Поставь число поменьше.", "Мысық алмадан өтіп кетті. Кішірек сан қой."),
  noJump: t("Кот не прыгает. Найди синий блок «изменить y на» и поставь под флажок.", "Мысық секірмейді. Көк «y-ті … өзгерту» блогын тауып, жалаушаның астына қой."),
  noLand: t("Кот подпрыгнул, но не опустился. Добавь блок, который вернёт его вниз.", "Мысық секірді, бірақ түспеді. Оны төмен қайтаратын блок қос."),
};

/* «Привет!» in Russian lessons; the Kazakh prompt asks for «Сәлем!», so both are accepted. */
const HELLO = ["Привет!", "Сәлем!"];

const walk = (script: Block[]) => ({
  sprites: [cat(-160, -40, [[whenFlag(), ...script]]), apple(100, -40)],
});

const hello: ScratchTask = {
  id: "g1-45-hello",
  kind: "scratch",
  objective: O,
  title: t("Привет, яблоко!", "Сәлем, алма!"),
  prompt: t(
    "Сценарий: кот говорит «Привет!», а потом идёт к яблоку. Собери программу под флажком.",
    "Сценарий: мысық «Сәлем!» дейді, содан кейін алмаға барады. Жалаушаның астына бағдарлама құрастыр.",
  ),
  showMe: [
    { picture: art("ui-flag"), text: t("Под флажок", "Жалаушаның астына") },
    { picture: { emoji: "💬" }, text: t("1. «говорить Привет!»", "1. «Сәлем! айту»") },
    { picture: { emoji: "🐾" }, text: t("2. «идти … шагов»", "2. «… қадамға жылжу»") },
    { picture: { emoji: "🍎" }, text: t("Кот у яблока", "Мысық алманың жанында") },
  ],
  starter: walk([]),
  reference: walk([sayFor("Привет!", 1), move(260)]),
  wrong: [
    { project: walk([move(260)]), feedback: F.silent.ru },
    { project: walk([move(260), sayFor("Привет!", 1)]), feedback: F.first.ru },
    { project: walk([sayFor("Привет!", 1), move(60)]), feedback: F.short.ru },
    { project: walk([sayFor("Привет!", 1), move(400)]), feedback: F.far.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["looks_say", "looks_sayforsecs"], sprite: "Кот", feedback: F.silent },
    { kind: "said", scenario: "run", sprite: "Кот", text: HELLO, feedback: F.hello },
    { kind: "said", scenario: "run", sprite: "Кот", text: HELLO, where: { x: { max: -150 } }, feedback: F.first },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 50 }, feedback: F.short },
    { kind: "position", scenario: "run", sprite: "Кот", x: { max: 150 }, feedback: F.far },
  ],
};

const jump = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ...script]])] });

const hop: ScratchTask = {
  id: "g1-45-jump",
  kind: "scratch",
  objective: O,
  title: t("Прыжок", "Секіру"),
  prompt: t(
    "Сценарий: кот подпрыгивает вверх, ждёт секунду и опускается на место.",
    "Сценарий: мысық жоғары секіреді, бір секунд күтеді де, орнына түседі.",
  ),
  showMe: [
    { picture: { emoji: "⬆️" }, text: t("изменить y на 80", "y-ті 80-ге өзгерту") },
    { picture: { emoji: "⏱️" }, text: t("ждать 1 секунду", "1 секунд күту") },
    { picture: { emoji: "⬇️" }, text: t("изменить y на -80", "y-ті -80-ге өзгерту") },
  ],
  starter: jump([]),
  reference: jump([changeY(80), wait(1), changeY(-80)]),
  wrong: [
    { project: jump([wait(1)]), feedback: F.noJump.ru },
    { project: jump([changeY(80), wait(1)]), feedback: F.noLand.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(2) }] }],
  checks: [
    keepName("Кот"),
    { kind: "visits", scenario: "run", sprite: "Кот", y: { min: -10 }, min: 1, feedback: F.noJump },
    { kind: "position", scenario: "run", sprite: "Кот", y: { min: -70, max: -50 }, feedback: F.noLand },
  ],
};

export const g1_45: PrimaryLesson = {
  id: "g1-45",
  grade: 1,
  ktp: [45, 46],
  date: "2027-03-02",
  title: t("Программа по сценарию", "Сценарий бойынша бағдарлама"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g1-45-learn",
      O,
      t("Что такое сценарий", "Сценарий деген не"),
      [
        t("Сценарий — это рассказ о том, что должно случиться: кто что делает и в каком порядке.", "Сценарий — не болуы керектігі туралы әңгіме: кім не істейді және қандай ретпен."),
        t("Программа выполняет блоки сверху вниз. Какой блок выше — тот выполнится раньше.", "Бағдарлама блоктарды жоғарыдан төмен орындайды. Қай блок жоғары болса, сол бұрын орындалады."),
        t("Прочитай сценарий, найди нужные блоки и поставь их по порядку под флажок.", "Сценарийді оқы, керекті блоктарды тауып, оларды ретімен жалаушаның астына қой."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nговорить [Привет!] (1) секунд\nидти (10) шагов", "когда щёлкнут по зелёному флагу\nговорить [Сәлем!] (1) секунд\nидти (10) шагов") },
    ),
    order(
      "g1-45-story",
      O,
      t("Сценарий по порядку", "Сценарий ретімен"),
      t("Это сценарий мультфильма про кота. Расставь события по порядку.", "Бұл мысық туралы мультфильмнің сценарийі. Оқиғаларды ретімен қой."),
      [
        ["flag", t("Нажали на зелёный флажок", "Жасыл жалауша басылды"), emoji("🟢")],
        ["hi", t("Кот говорит «Привет!»", "Мысық «Сәлем!» дейді"), emoji("👋")],
        ["go", t("Кот идёт к яблоку", "Мысық алмаға барады"), emoji("🍎")],
        ["yum", t("Кот говорит «Ням!»", "Мысық «Ням!» дейді"), emoji("😋")],
      ],
      t("С чего начинается любая программа в Scratch?", "Scratch-тағы кез келген бағдарлама неден басталады?"),
    ),
    hello,
    hop,
  ],
};
