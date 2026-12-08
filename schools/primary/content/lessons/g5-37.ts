import {
  answer, ask, broadcast, changeX, changeY, equals, forever, goTo, ifElse, ifThen, keyPressed, repeat, say, sayFor, touching, wait, whenFlag, whenReceive,
  type Block,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, dog, keepName, star } from "./scenes";

/**
 * 5 класс, КТП 37–38, 26.01.2027 — «Программирование в Scratch».
 *   5.4.3.1 создавать проекты в Scratch, с использованием линейных,
 *           разветвляющихся и циклических алгоритмов по заданному сценарию
 *
 * Two small projects by a scenario: a game (a loop that checks keys and a
 * goal) and a cartoon (a dialogue, a loop and a choice). Each is graded by
 * playing it — keys held down, answers typed — not by its block list.
 */

const O = "5.4.3.1";

const F = {
  loop: t("Игра работает всё время: проверки клавиш и звезды кладут в «повторять всегда».", "Ойын үнемі жұмыс істейді: пернелер мен жұлдызды тексеруді «әрқашан» ішіне салады."),
  right: t("Пока нажата стрелка вправо, кот должен идти вправо.", "Оң жақ нұсқар басылып тұрғанда мысық оңға жүруі керек."),
  left: t("Пока нажата стрелка влево, кот должен идти влево.", "Сол жақ нұсқар басылып тұрғанда мысық солға жүруі керек."),
  caught: t("Коснувшись звезды, кот говорит «Поймал!».", "Жұлдызға тиген соң мысық «Ұстадым!» дейді."),
  hello: t("Сначала кот говорит «Привет!», и только потом собака отвечает «Гав!».", "Алдымен мысық «Сәлем!» дейді, тек содан кейін ит «Гав!» деп жауап береді."),
  jumps: t("После «Гав!» собака прыгает 3 раза — это цикл.", "«Гав!» деген соң ит 3 рет секіреді — бұл цикл."),
  yes: t("На ответ 1 кот говорит «Ура!».", "1 жауабына мысық «Ура!» дейді."),
  no: t("На ответ 2 кот говорит «Жаль».", "2 жауабына мысық «Өкінішті» дейді."),
};

const CAUGHT = ["Поймал!", "Ұстадым!"];
const game = (script: Block[]) => ({ sprites: [cat(-150, -40, [[whenFlag(), goTo(-150, -40), ...script]]), star(150, -40)] });
const hold = (key: "right arrow" | "left arrow", id: string, frames: number) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 2 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: frames }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 5 }],
});

const catchStar: ScratchTask = {
  id: "g5-37-game",
  kind: "scratch",
  objective: O,
  title: t("Игра «Поймай звезду»", "«Жұлдызды ұста» ойыны"),
  prompt: t(
    "Сценарий игры: кот стоит слева. Всё время игры: если нажата стрелка вправо — кот идёт вправо на 10, если влево — влево на 10, если коснулся звезды — говорит «Поймал!».",
    "Ойын сценарийі: мысық сол жақта тұр. Ойын бойы: оң жақ нұсқар басылса — мысық оңға 10 жүреді, сол жақ болса — солға 10, жұлдызға тисе — «Ұстадым!» дейді.",
  ),
  starter: game([]),
  reference: game([
    forever([
      ifThen(keyPressed("right arrow"), [changeX(10)]),
      ifThen(keyPressed("left arrow"), [changeX(-10)]),
      ifThen(touching("Звезда"), [say("Поймал!")]),
    ]),
  ]),
  also: [
    game([
      forever([
        ifElse(keyPressed("right arrow"), [changeX(10)], [ifThen(keyPressed("left arrow"), [changeX(-10)])]),
        ifThen(touching("Звезда"), [sayFor("Ұстадым!", 1)]),
      ]),
    ]),
  ],
  wrong: [
    { project: game([ifThen(keyPressed("right arrow"), [changeX(10)]), ifThen(touching("Звезда"), [say("Поймал!")])]), feedback: F.loop.ru },
    { project: game([forever([ifThen(keyPressed("right arrow"), [changeX(10)]), ifThen(touching("Звезда"), [say("Поймал!")])])]), feedback: F.left.ru },
    { project: game([forever([ifThen(keyPressed("right arrow"), [changeX(10)]), ifThen(keyPressed("left arrow"), [changeX(-10)])])]), feedback: F.caught.ru },
  ],
  scenarios: [hold("right arrow", "right", 30), hold("left arrow", "left", 5)],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_forever", "control_repeat_until"], sprite: "Кот", feedback: F.loop },
    { kind: "moved", scenario: "right", sprite: "Кот", dx: { min: 100 }, feedback: F.right },
    { kind: "moved", scenario: "left", sprite: "Кот", dx: { max: -20 }, feedback: F.left },
    { kind: "said", scenario: "right", sprite: "Кот", text: CAUGHT, feedback: F.caught },
  ],
};

const YAY = ["Ура!"];
const PITY = ["Жаль", "Өкінішті"];
const hop = [changeY(50), wait(0.2), changeY(-50), wait(0.2)];
const cartoon = (catScript: Block[], dogScript: Block[]) => ({
  sprites: [cat(-120, -60, [[whenFlag(), ...catScript]]), dog(120, -60, [[whenFlag(), goTo(120, -60), ...dogScript]])],
});
const choose = ifElse(equals(answer(), 1), [sayFor("Ура!", 2)], [sayFor("Жаль", 2)]);

const story: ScratchTask = {
  id: "g5-37-cartoon",
  kind: "scratch",
  objective: O,
  title: t("Мультфильм по сценарию", "Сценарий бойынша мультфильм"),
  prompt: t(
    "Сценарий: 1) кот говорит «Привет!» (2 секунды); 2) собака отвечает «Гав!» и прыгает 3 раза; 3) кот спрашивает «Поиграем? 1 — да, 2 — нет» и говорит «Ура!» на 1 или «Жаль» на другой ответ.",
    "Сценарий: 1) мысық «Сәлем!» дейді (2 секунд); 2) ит «Гав!» деп жауап беріп, 3 рет секіреді; 3) мысық «Ойнаймыз ба? 1 — иә, 2 — жоқ» деп сұрап, 1-ге «Ура!», басқа жауапқа «Өкінішті» дейді.",
  ),
  starter: cartoon([], []),
  reference: cartoon(
    [sayFor("Привет!", 2), wait(2), ask("Поиграем? 1 — да, 2 — нет"), choose],
    [wait(2), sayFor("Гав!", 0.5), repeat(3, hop)],
  ),
  also: [
    {
      sprites: [
        cat(-120, -60, [
          [whenFlag(), sayFor("Сәлем!", 2), broadcast("собака")],
          [whenReceive("кот"), ask("Ойнаймыз ба? 1 — иә, 2 — жоқ"), ifElse(equals(answer(), 1), [say("Ура!")], [say("Өкінішті")])],
        ]),
        dog(120, -60, [
          [whenFlag(), goTo(120, -60)],
          [whenReceive("собака"), sayFor("Гав!", 0.5), repeat(3, hop), broadcast("кот")],
        ]),
      ],
    },
  ],
  wrong: [
    { project: cartoon([wait(1), sayFor("Привет!", 2), ask("Поиграем?"), choose], [sayFor("Гав!", 0.5), repeat(3, hop)]), feedback: F.hello.ru },
    { project: cartoon([sayFor("Привет!", 2), wait(1), ask("Поиграем?"), choose], [wait(2), sayFor("Гав!", 0.5)]), feedback: F.jumps.ru },
    { project: cartoon([sayFor("Привет!", 2), wait(2), ask("Поиграем?"), sayFor("Ура!", 2)], [wait(2), sayFor("Гав!", 0.5), repeat(3, hop)]), feedback: F.no.ru },
  ],
  scenarios: [
    { id: "yes", answers: [1], steps: [{ op: "flag" }, { op: "frames", count: 200 }] },
    { id: "no", answers: [2], steps: [{ op: "flag" }, { op: "frames", count: 200 }] },
  ],
  checks: [
    keepName("Кот"),
    keepName("Собака"),
    { kind: "dialogue", scenario: "yes", lines: [{ sprite: "Кот", text: ["Привет!", "Сәлем!"] }, { sprite: "Собака", text: "Гав!" }], feedback: F.hello },
    { kind: "visits", scenario: "yes", sprite: "Собака", y: { min: -30 }, min: 3, max: 3, feedback: F.jumps },
    { kind: "said", scenario: "yes", sprite: "Кот", text: YAY, feedback: F.yes },
    { kind: "said", scenario: "no", sprite: "Кот", text: PITY, feedback: F.no },
  ],
};

export const g5_37: PrimaryLesson = {
  id: "g5-37",
  grade: 5,
  ktp: [37, 38],
  date: "2027-01-26",
  icon: "🎬",
  title: t("Проект по сценарию", "Сценарий бойынша жоба"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g5-37-learn",
      O,
      t("От сценария к проекту", "Сценарийден жобаға"),
      [
        t("Сценарий — что происходит и в каком порядке. Из него видно, где нужна линейная часть, где выбор, где повтор.", "Сценарий — не болады және қандай ретпен. Одан қай жерде сызықтық бөлік, қай жерде таңдау, қай жерде қайталау керек екені көрінеді."),
        t("«Всё время игры» — это «повторять всегда». «Если нажата клавиша» — ветвление внутри него.", "«Ойын бойы» — бұл «әрқашан». «Егер перне басылса» — оның ішіндегі тармақталу."),
        t("Если персонажи говорят по очереди, второй ждёт первого: «ждать» или «передать сообщение».", "Кейіпкерлер кезекпен сөйлесе, екіншісі біріншісін күтеді: «күту» немесе «хабар жіберу»."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторять всегда\n  если <клавиша [стрелка вправо v] нажата?> , то\n    изменить x на (10)\n  конец\n  если <касается [Звезда v]?> , то\n    сказать [Поймал!]\n  конец\nконец") },
    ),
    order(
      "g5-37-steps",
      O,
      t("Как делают проект", "Жобаны қалай жасайды"),
      t("Расставь шаги работы над проектом по порядку.", "Жоба бойынша жұмыс қадамдарын ретімен қой."),
      [
        ["scenario", t("Написать сценарий", "Сценарий жазу")],
        ["sprites", t("Выбрать персонажей и фон", "Кейіпкерлер мен фонды таңдау")],
        ["scripts", t("Собрать скрипты для каждого персонажа", "Әр кейіпкерге скрипт құрастыру")],
        ["test", t("Запустить и проверить по сценарию", "Іске қосып, сценарий бойынша тексеру")],
      ],
      t("Нельзя проверить по сценарию то, что ещё не написано.", "Әлі жазылмаған нәрсені сценарий бойынша тексеру мүмкін емес."),
    ),
    catchStar,
    choice(
      "g5-37-which",
      O,
      t("Что выбрать?", "Нені таңдау керек?"),
      t("Сценарий: «Пока идёт игра, если мяч коснулся ворот — +1 очко». Какие блоки нужны?", "Сценарий: «Ойын жүріп жатқанда доп қақпаға тисе — +1 ұпай». Қай блоктар керек?"),
      [
        ["both", t("«Повторять всегда» и внутри «если … то»", "«Әрқашан» және ішінде «егер … онда»")],
        ["if", t("Только «если … то»", "Тек «егер … онда»")],
        ["repeat", t("Только «повторить 10 раз»", "Тек «10 рет қайталау»")],
      ],
      "both",
      t("«Пока идёт игра» — сколько раз проверять? «Если коснулся» — что это за алгоритм?", "«Ойын жүріп жатқанда» — неше рет тексеру керек? «Егер тисе» — бұл қандай алгоритм?"),
    ),
    story,
  ],
};
