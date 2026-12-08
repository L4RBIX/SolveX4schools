import {
  answer, ask, changeVar, equals, gt, ifElse, lt, repeat, repeatUntil, say, sayFor, setVar, variable, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName } from "./scenes";

/**
 * 4 класс, КТП 37–38, 26.01.2027 — «Тестирование программы».
 *   4.4.4.1 тестировать программу, меняя входные данные для проверки ее поведения
 *   4.4.4.2 анализировать ошибки в коде программы
 *
 * Every Scratch task here starts with a program that is almost right. The
 * grader runs it with several inputs — the same ones the prompt asks the child
 * to try — so "test with 5, 7 and 12" is not advice but what decides.
 */

const O1 = "4.4.4.1";
const O2 = "4.4.4.2";

const F = {
  free: t("Проверь ответ 5: в 5 лет вход бесплатный, а кот говорит другое.", "5 жауабын тексер: 5 жаста кіру тегін, ал мысық басқаша айтады."),
  paid: t("Проверь ответ 12: в 12 лет билет стоит 500 тенге.", "12 жауабын тексер: 12 жаста билет 500 теңге тұрады."),
  border: t("Проверь границу — ответ 7. «Меньше 7» — значит, в 7 лет уже платно.", "Шекараны — 7 жауабын тексер. «7-ден кіші» — демек, 7 жаста ақылы."),
  count: t("В конце «счёт» должен быть 5. Посмотри, где стоит «задать счёт 0»: до цикла или внутри него?", "Соңында «счёт» 5 болуы керек. «счёт мәнін 0 етіп орнату» қайда тұр: циклге дейін бе, әлде ішінде ме?"),
  said5: t("Кот должен назвать 5 — последнее число счёта.", "Мысық 5 санын — соңғы санды айтуы керек."),
};

const FREE = ["Бесплатно", "Тегін"];

const ticket = (script: Block[]) => ({
  sprites: [cat(0, -40, [[whenFlag(), ask("Сколько тебе лет?"), ...script]])],
});

const museum: ScratchTask = {
  id: "g4-37-ticket",
  kind: "scratch",
  objective: O1,
  title: t("Билет в музей", "Мұражайға билет"),
  prompt: t(
    "Кот продаёт билеты: если тебе меньше 7 лет — «Бесплатно», иначе — «500 тенге». В программе ошибка. Запусти её три раза и ответь 5, 7 и 12. Найди, где она ошибается, и исправь.",
    "Мысық билет сатады: егер сен 7 жастан кіші болсаң — «Тегін», әйтпесе — «500 теңге». Бағдарламада қате бар. Оны үш рет іске қосып, 5, 7 және 12 деп жауап бер. Қай жерде қателесетінін тауып, түзет.",
  ),
  starter: ticket([ifElse(gt(answer(), 7), [say("Бесплатно")], [say("500 тенге")])]),
  reference: ticket([ifElse(lt(answer(), 7), [say("Бесплатно")], [say("500 тенге")])]),
  also: [
    ticket([ifElse(gt(answer(), 6), [say("500 тенге")], [say("Бесплатно")])]),
    ticket([ifElse(lt(answer(), 7), [sayFor("Тегін", 2)], [sayFor("500 теңге", 2)])]),
  ],
  wrong: [
    { project: ticket([ifElse(gt(answer(), 7), [say("Бесплатно")], [say("500 тенге")])]), feedback: F.free.ru },
    { project: ticket([ifElse(lt(answer(), 8), [say("Бесплатно")], [say("500 тенге")])]), feedback: F.border.ru },
    { project: ticket([ifElse(lt(answer(), 7), [say("Бесплатно")], [say("Бесплатно")])]), feedback: F.paid.ru },
  ],
  scenarios: [
    { id: "five", answers: [5], steps: [{ op: "flag" }, { op: "frames", count: 20 }] },
    { id: "twelve", answers: [12], steps: [{ op: "flag" }, { op: "frames", count: 20 }] },
    { id: "seven", answers: [7], steps: [{ op: "flag" }, { op: "frames", count: 20 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "five", sprite: "Кот", text: FREE, feedback: F.free },
    { kind: "said", scenario: "five", sprite: "Кот", text: "500", match: "number", absent: true, feedback: F.free },
    { kind: "said", scenario: "twelve", sprite: "Кот", text: "500", match: "number", feedback: F.paid },
    { kind: "said", scenario: "seven", sprite: "Кот", text: "500", match: "number", feedback: F.border },
    { kind: "said", scenario: "seven", sprite: "Кот", text: FREE, absent: true, feedback: F.border },
  ],
};

const counter = (script: Block[]) => ({
  variables: { счёт: 0 },
  sprites: [cat(0, -40, [[whenFlag(), ...script]])],
});
const tick = [changeVar("счёт", 1), sayFor(variable("счёт"), 0.3)];

const countBug: ScratchTask = {
  id: "g4-37-count",
  kind: "scratch",
  objective: O2,
  title: t("Кот считает до 5", "Мысық 5-ке дейін санайды"),
  prompt: t(
    "Кот должен считать вслух: 1, 2, 3, 4, 5. А он всё время говорит «1». Запусти программу, посмотри на переменную «счёт» и найди ошибку.",
    "Мысық дауыстап санауы керек: 1, 2, 3, 4, 5. Ал ол үнемі «1» дейді. Бағдарламаны іске қосып, «счёт» айнымалысына қара да, қатені тап.",
  ),
  starter: counter([repeat(5, [setVar("счёт", 0), ...tick])]),
  reference: counter([setVar("счёт", 0), repeat(5, tick)]),
  also: [counter([setVar("счёт", 0), repeatUntil(equals(variable("счёт"), 5), tick)])],
  wrong: [
    { project: counter([repeat(5, [setVar("счёт", 0), ...tick])]), feedback: F.count.ru },
    { project: counter([setVar("счёт", 0), repeat(4, tick)]), feedback: F.count.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Кот"),
    { kind: "variable", scenario: "run", name: "счёт", equals: 5, feedback: F.count },
    { kind: "said", scenario: "run", sprite: "Кот", text: "5", match: "number", feedback: F.said5 },
  ],
};

export const g4_37: PrimaryLesson = {
  id: "g4-37",
  grade: 4,
  ktp: [37, 38],
  date: "2027-01-26",
  icon: "🔍",
  title: t("Тестирование программы", "Бағдарламаны тестілеу"),
  objectives: [O1, O2],
  status: "published",
  tasks: [
    learn(
      "g4-37-learn",
      O1,
      t("Как найти ошибку", "Қатені қалай табуға болады"),
      [
        t("Тестировать — значит запускать программу с разными данными и сравнивать с тем, что должно получиться.", "Тестілеу — бағдарламаны әртүрлі деректермен іске қосып, шығуы керек нәтижемен салыстыру."),
        t("Проверяй обычные данные, крайние и границу. Если правило «меньше 7», проверь 5, 7 и 12.", "Әдеттегі деректерді, шеткілерді және шекараны тексер. Ереже «7-ден кіші» болса, 5, 7 және 12-ні тексер."),
        t("Ошибка в программе — «баг». Найти и исправить её — «отладка».", "Бағдарламадағы қате — «баг». Оны тауып, түзету — «жөндеу»."),
      ],
    ),
    choice(
      "g4-37-inputs",
      O1,
      t("Какие ответы проверить?", "Қай жауаптарды тексеру керек?"),
      t("Кот говорит «Много», если число больше 10, иначе «Мало». Какой набор ответов лучше всего проверит программу?", "Сан 10-нан үлкен болса, мысық «Көп» дейді, әйтпесе «Аз». Қай жауаптар жиыны бағдарламаны ең жақсы тексереді?"),
      [
        ["border", t("9, 10 и 11", "9, 10 және 11")],
        ["small", t("1 и 2", "1 және 2")],
        ["big", t("Только 100", "Тек 100")],
      ],
      "border",
      t("Ошибки чаще всего прячутся на границе. Где здесь граница?", "Қателер көбіне шекарада жасырынады. Мұнда шекара қайда?"),
    ),
    museum,
    order(
      "g4-37-debug",
      O2,
      t("Как чинить программу", "Бағдарламаны қалай жөндеу керек"),
      t("Расставь шаги отладки по порядку.", "Жөндеу қадамдарын ретімен қой."),
      [
        ["run", t("Запустить и увидеть, что работает не так", "Іске қосып, не дұрыс жұмыс істемейтінін көру")],
        ["find", t("Найти блок, из-за которого ошибка", "Қатеге себеп болған блокты табу")],
        ["fix", t("Исправить этот блок", "Сол блокты түзету")],
        ["again", t("Запустить ещё раз с теми же данными", "Сол деректермен қайта іске қосу")],
      ],
      t("Нельзя исправить то, чего ещё не нашёл. А как узнать, что исправил правильно?", "Әлі таппаған нәрсені түзету мүмкін емес. Ал дұрыс түзеткеніңді қалай білесің?"),
    ),
    countBug,
    choice(
      "g4-37-square",
      O2,
      t("Почему не квадрат?", "Неге шаршы емес?"),
      t("Кот должен нарисовать квадрат, но получилась другая фигура. Где ошибка?", "Мысық шаршы салуы керек еді, бірақ басқа фигура шықты. Қате қайда?"),
      [
        ["angle", t("Поворот на 60 градусов, а нужен 90", "60 градусқа бұрылу, ал 90 керек")],
        ["times", t("Нужно повторить 3 раза", "3 рет қайталау керек")],
        ["steps", t("Нужно идти 50 шагов", "50 қадам жүру керек")],
      ],
      "angle",
      t("У квадрата все углы прямые. Сколько это градусов?", "Шаршының барлық бұрышы тік. Бұл неше градус?"),
      { code: t("когда щёлкнут по зелёному флагу\nопустить перо\nповторить (4) раз\n  идти (100) шагов\n  повернуть вправо на (60) градусов\nконец") },
    ),
  ],
};

