import {
  LIBRARY_COSTUMES as C, answer, ask, changeY, divide, equals, goTo, ifElse, multiply, repeat, repeatUntil, say, sayFor, setVar, sprite,
  touching, variable, whenFlag, type Block, type ProjectSpec,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, pad } from "./scenes";

/**
 * 5 класс, КТП 41–42, 07.02.2027 — «Тестирование и отладка».
 *   5.4.4.1 выполнять тестирование и отладку программного кода для оценки ее качества
 *   5.4.4.2 планировать дальнейшие действия на основе тестирования программы
 *
 * Every Scratch task starts from a program with a bug. Each is graded on more
 * than one input, so the child has to test, not type in the answer for the
 * first example.
 */

const TEST = "5.4.4.1";
const PLAN = "5.4.4.2";

const F = {
  first: t("Тест 1: 100 км за 4 часа. Средняя скорость = путь : время = 25 км/ч. Какая операция стоит в программе?", "1-тест: 4 сағатта 100 км. Орташа жылдамдық = жол : уақыт = 25 км/сағ. Бағдарламада қай амал тұр?"),
  second: t("Тест 2: 60 км за 3 часа — должно быть 20. Программа должна делить ответы, а не готовое число.", "2-тест: 3 сағатта 60 км — 20 болуы керек. Бағдарлама дайын санды емес, жауаптарды бөлуі керек."),
  down: t("Мяч летит вверх. Чтобы падал вниз, y должен уменьшаться: «изменить y на -10».", "Доп жоғары ұшады. Төмен құлауы үшін y азаюы керек: «y-ті -10 ге өзгерту»."),
  land: t("Мяч должен остановиться, когда коснётся земли, — не раньше и не позже.", "Доп жерге тигенде тоқтауы керек — ерте де, кеш те емес."),
  bump: t("Приземлившись, мяч говорит «Бум!».", "Жерге түскенде доп «Бум!» дейді."),
  zero: t("Тест: время 0. Делить на 0 нельзя — кот должен сказать «Ошибка».", "Тест: уақыт 0. 0-ге бөлуге болмайды — мысық «Қате» деуі керек."),
  normal: t("После проверки на 0 обычный тест тоже должен работать: 100 км за 4 часа — 25.", "0-ді тексергеннен кейін қалыпты тест те жұмыс істеуі керек: 4 сағатта 100 км — 25."),
};

const ERROR = ["Ошибка", "Қате"];
const askBoth = [ask("Сколько км?"), setVar("путь", answer()), ask("Сколько часов?"), setVar("время", answer())];
const calc = (rest: Block[]): ProjectSpec => ({
  variables: { путь: 0, время: 0 },
  sprites: [sprite("Кот", { x: -100, y: -40, costumes: [C.cat] }, [[whenFlag(), ...askBoth, ...rest]])],
});
const speed = () => divide(variable("путь"), variable("время"));
const run = (id: string, km: number, h: number) => ({ id, answers: [km, h], steps: [{ op: "flag" as const }, { op: "frames" as const, count: 20 }] });

const average: ScratchTask = {
  id: "g5-41-average",
  kind: "scratch",
  objective: TEST,
  title: t("Найди ошибку в калькуляторе", "Калькулятордағы қатені тап"),
  prompt: t(
    "Кот считает среднюю скорость: спрашивает путь и время и говорит ответ. Протестируй его: 100 км за 4 часа должно дать 25 км/ч. Найди и исправь ошибку.",
    "Мысық орташа жылдамдықты есептейді: жол мен уақытты сұрап, жауабын айтады. Оны тексер: 4 сағатта 100 км 25 км/сағ беруі керек. Қатені тауып, түзет.",
  ),
  starter: calc([say(multiply(variable("путь"), variable("время")))]),
  reference: calc([say(speed())]),
  // Stores the answer in a variable of its own first.
  also: [{ ...calc([setVar("скорость", speed()), sayFor(variable("скорость"), 2)]), variables: { путь: 0, время: 0, скорость: 0 } }],
  wrong: [
    { project: calc([say(divide(variable("время"), variable("путь")))]), feedback: F.first.ru },
    { project: calc([say(divide(variable("путь"), 4))]), feedback: F.second.ru },
  ],
  scenarios: [run("t1", 100, 4), run("t2", 60, 3)],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "t1", sprite: "Кот", text: "25", match: "number", feedback: F.first },
    { kind: "said", scenario: "t2", sprite: "Кот", text: "20", match: "number", feedback: F.second },
  ],
};

const field = (loop: Block[]): ProjectSpec => ({
  backdrops: [C.blueSky],
  sprites: [
    sprite("Мяч", { x: 0, y: 120, costumes: [C.ball] }, [[whenFlag(), goTo(0, 120), ...loop, say("Бум!")]]),
    pad("green", 0, -150, "Земля"),
  ],
});

const fall: ScratchTask = {
  id: "g5-41-fall",
  kind: "scratch",
  objective: TEST,
  title: t("Мяч не падает", "Доп құламайды"),
  prompt: t(
    "Мяч должен падать, пока не коснётся земли, и сказать «Бум!». Запусти программу и посмотри, что происходит на самом деле. Исправь ошибку.",
    "Доп жерге тигенше құлап, «Бум!» деуі керек. Бағдарламаны іске қосып, шын мәнінде не болатынын қара. Қатені түзет.",
  ),
  starter: field([repeatUntil(touching("Земля"), [changeY(10)])]),
  reference: field([repeatUntil(touching("Земля"), [changeY(-10)])]),
  also: [field([repeatUntil(touching("Земля"), [changeY(-5)])])],
  wrong: [
    { project: field([repeat(5, [changeY(-10)])]), feedback: F.land.ru },
    { project: field([repeat(40, [changeY(-10)])]), feedback: F.land.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Мяч"),
    keepName("Земля"),
    { kind: "moved", scenario: "run", sprite: "Мяч", dy: { max: -1 }, feedback: F.down },
    { kind: "position", scenario: "run", sprite: "Мяч", y: { min: -100, max: -80 }, feedback: F.land },
    { kind: "said", scenario: "run", sprite: "Мяч", text: ["Бум!", "Гүрс!"], feedback: F.bump },
  ],
};

const guard: ScratchTask = {
  id: "g5-41-zero",
  kind: "scratch",
  objective: PLAN,
  title: t("Тест на ноль", "Нөлге тест"),
  prompt: t(
    "Тест показал: если ввести время 0, кот говорит «Infinity». План: добавить проверку. Если время = 0 — кот говорит «Ошибка», иначе — считает скорость, как раньше.",
    "Тест көрсетті: уақытты 0 деп енгізсе, мысық «Infinity» дейді. Жоспар: тексеру қосу. Егер уақыт = 0 болса — мысық «Қате» дейді, әйтпесе — бұрынғыдай жылдамдықты есептейді.",
  ),
  starter: calc([say(speed())]),
  reference: calc([ifElse(equals(variable("время"), 0), [say("Ошибка")], [say(speed())])]),
  also: [calc([ifElse(equals(variable("время"), 0), [sayFor("Қате", 2)], [sayFor(speed(), 2)])])],
  wrong: [
    { project: calc([ifElse(equals(variable("время"), 0), [say("Ошибка")], [say("25")])]), feedback: F.normal.ru },
  ],
  scenarios: [run("zero", 100, 0), run("normal", 100, 4), run("other", 60, 3)],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "zero", sprite: "Кот", text: ERROR, feedback: F.zero },
    { kind: "said", scenario: "normal", sprite: "Кот", text: "25", match: "number", feedback: F.normal },
    { kind: "said", scenario: "other", sprite: "Кот", text: "20", match: "number", feedback: F.normal },
  ],
};

export const g5_41: PrimaryLesson = {
  id: "g5-41",
  grade: 5,
  ktp: [41, 42],
  date: "2027-02-07",
  icon: "🐞",
  title: t("Тестирование и отладка", "Тестілеу және жөндеу"),
  objectives: [TEST, PLAN],
  status: "published",
  tasks: [
    learn(
      "g5-41-learn",
      TEST,
      t("Как ловить ошибки", "Қателерді қалай ұстау керек"),
      [
        t("Тест — это запуск программы с известным ответом. Если программа ответила иначе, в ней ошибка.", "Тест — жауабы белгілі бағдарламаны іске қосу. Бағдарлама басқаша жауап берсе, онда қате бар."),
        t("Один удачный тест ещё ничего не доказывает. Проверь несколько примеров, а ещё необычный: ноль, очень большое число.", "Бір сәтті тест әлі ештеңені дәлелдемейді. Бірнеше мысалды, тағы ерекшесін тексер: нөл, өте үлкен сан."),
        t("Отладка: найти блок, из-за которого ответ неверный, исправить его и снова прогнать все тесты.", "Жөндеу: жауаптың қате болуына себеп болған блокты тауып, түзетіп, барлық тестті қайта өткізу."),
      ],
    ),
    average,
    order(
      "g5-41-steps",
      TEST,
      t("План отладки", "Жөндеу жоспары"),
      t("Расставь шаги отладки по порядку.", "Жөндеу қадамдарын ретімен қой."),
      [
        ["run", t("Запустить программу на тесте с известным ответом", "Бағдарламаны жауабы белгілі тестпен іске қосу")],
        ["compare", t("Сравнить ответ программы с правильным", "Бағдарлама жауабын дұрыс жауаппен салыстыру")],
        ["find", t("Найти блок, где ошибка", "Қате тұрған блокты табу")],
        ["fix", t("Исправить блок", "Блокты түзету")],
        ["again", t("Снова прогнать все тесты", "Барлық тестті қайта өткізу")],
      ],
      t("Нельзя исправить то, что ещё не нашли, и нельзя найти ошибку, не запустив программу.", "Әлі табылмаған нәрсені түзету мүмкін емес, ал бағдарламаны іске қоспай қатені табу мүмкін емес."),
    ),
    fall,
    choice(
      "g5-41-next",
      PLAN,
      t("Что делать дальше?", "Әрі қарай не істеу керек?"),
      t("Калькулятор скорости прошёл тесты 100 км / 4 ч и 60 км / 3 ч. На тесте «время 0» он сказал «Infinity». Что делать дальше?", "Жылдамдық калькуляторы 100 км / 4 сағ және 60 км / 3 сағ тесттерінен өтті. «Уақыт 0» тестінде ол «Infinity» деді. Әрі қарай не істеу керек?"),
      [
        ["guard", t("Добавить проверку «если время = 0» и снова прогнать все тесты", "«Егер уақыт = 0» тексеруін қосып, барлық тестті қайта өткізу")],
        ["ignore", t("Ничего: два теста из трёх прошли", "Ештеңе: үш тесттің екеуі өтті")],
        ["delete", t("Удалить программу и начать заново", "Бағдарламаны өшіріп, қайта бастау")],
      ],
      "guard",
      t("Программа почти верная. Чего ей не хватает, чтобы не ломаться на нуле?", "Бағдарлама дерлік дұрыс. Нөлде бұзылмауы үшін оған не жетпейді?"),
    ),
    guard,
    choice(
      "g5-41-quality",
      TEST,
      t("Качество программы", "Бағдарлама сапасы"),
      t("Какая программа качественнее?", "Қай бағдарлама сапалырақ?"),
      [
        ["tested", t("Та, что верно отвечает на всех тестах, включая необычные", "Барлық тестке, соның ішінде ерекшелеріне де, дұрыс жауап беретіні")],
        ["long", t("Та, в которой больше блоков", "Блоктары көбірек болатыны")],
        ["one", t("Та, что верно ответила на первый пример", "Бірінші мысалға дұрыс жауап бергені")],
      ],
      "tested",
      t("Вспомни калькулятор: на первом примере он мог быть верным, а на нуле — сломаться.", "Калькуляторды еске түсір: бірінші мысалда ол дұрыс болуы мүмкін еді, ал нөлде — бұзылды."),
    ),
  ],
};
