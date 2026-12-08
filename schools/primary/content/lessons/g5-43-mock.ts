import {
  answer, ask, changeVar, equals, gt, ifElse, ifThen, lt, move, multiply, playSoundUntilDone, repeat, repeatUntil, say, sayFor, setSoundEffect,
  setVar, variable, whenFlag, goTo, pointIn,
  type Block, type ProjectSpec,
} from "../../grader/build-project";
import { choice, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, dog, keepName } from "./scenes";

/**
 * 5 класс, КТП 43–44, 16.02.2027 — тренировка к СОР 1 по разделу
 * «5.3А Алгоритмы в Scratch». The KTP holds СОР1 in the row of the first
 * robotics lesson (g5-43), as in grade 4, so the practice test is its own
 * entry. Practice, not the school's СОР: hints, retries, a review per
 * objective at the end. Every objective of the section has one task.
 */

const F = {
  model: t("Расстояние = скорость × время. 60 км/ч за 3 часа — 180 км.", "Қашықтық = жылдамдық × уақыт. 3 сағатта 60 км/сағ — 180 км."),
  answers: t("Второй тест: 5 км/ч за 4 часа — 20 км. Умножай ответы, а не готовое число.", "Екінші тест: 4 сағатта 5 км/сағ — 20 км. Дайын санды емес, жауаптарды көбейт."),
  more: t("Загадано 7. На ответ 3 кот говорит «Больше».", "7 жасырылған. 3 жауабына мысық «Көбірек» дейді."),
  swap: t("Подсказки перепутаны: 3 меньше 7, значит, загаданное число больше — кот говорит «Больше». На 9 — «Меньше».", "Кеңестер шатасқан: 3 саны 7-ден аз, демек жасырылған сан көбірек — мысық «Көбірек» дейді. 9-ға — «Азырақ»."),
  less: t("На ответ 9 кот говорит «Меньше».", "9 жауабына мысық «Азырақ» дейді."),
  loop: t("Кот спрашивает, пока не угадают: «повторять, пока не <ответ = 7>». Угадали — «Угадал!».", "Мысық тапқанша сұрайды: «<жауап = 7> болғанға дейін қайталау». Тапса — «Таптың!»."),
  stand: t("Ответ 1 — красный: кот стоит и говорит «Стою».", "1 жауабы — қызыл: мысық тұрып, «Тұрмын» дейді."),
  go: t("Ответ 2 — зелёный: кот идёт 3 раза по 30 шагов и говорит «Иду».", "2 жауабы — жасыл: мысық 3 рет 30 қадамнан жүріп, «Жүремін» дейді."),
  stayPut: t("На красный кот не должен двигаться.", "Қызылда мысық қозғалмауы керек."),
  right: t("Собака стоит справа — её «Гав» должен звучать справа: «установить эффект [звучание слева/справа] в 100» перед звуком.", "Ит оң жақта тұр — оның «Гав»-ы оң жақтан естілуі керек: «[оң/сол қыздыру] әсерін 100ге беру»."),
  start: t("Счёт должен начинаться с 0: 5 раз по 2 — это 10, а программа говорит 11.", "Санау 0-ден басталуы керек: 2-ден 5 рет — бұл 10, ал бағдарлама 11 дейді."),
  say10: t("Кот должен назвать итог — 10.", "Мысық қорытындыны — 10-ды айтуы керек."),
};

/* 5.4.1.1 */
const calc = (rest: Block[]): ProjectSpec => ({
  variables: { скорость: 0, время: 0 },
  sprites: [cat(-100, -40, [[whenFlag(), ask("Скорость?"), setVar("скорость", answer()), ...rest]])],
});
const askTime = [ask("Сколько часов?"), setVar("время", answer())];
const flag = (id: string, answers: number[], count = 30) => ({ id, answers, steps: [{ op: "flag" as const }, { op: "frames" as const, count }] });

const distance: ScratchTask = {
  id: "g5-43-mock-distance",
  kind: "scratch",
  objective: "5.4.1.1",
  title: t("Расстояние", "Қашықтық"),
  prompt: t("Кот спрашивает скорость. Допиши: пусть спросит время и скажет расстояние.", "Мысық жылдамдықты сұрайды. Аяқта: уақытты сұрап, қашықтықты айтсын."),
  starter: calc([]),
  reference: calc([...askTime, say(multiply(variable("скорость"), variable("время")))]),
  wrong: [
    { project: calc([...askTime, say(variable("скорость"))]), feedback: F.model.ru },
    { project: calc([...askTime, say(multiply(variable("скорость"), 3))]), feedback: F.answers.ru },
  ],
  scenarios: [flag("t1", [60, 3]), flag("t2", [5, 4])],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "t1", sprite: "Кот", text: "180", match: "number", feedback: F.model },
    { kind: "said", scenario: "t2", sprite: "Кот", text: "20", match: "number", feedback: F.answers },
  ],
};

/* 5.4.2.3 */
const MORE = ["Больше", "Көбірек"];
const LESS = ["Меньше", "Азырақ"];
const WIN = ["Угадал!", "Таптың!"];
const guessing = (script: Block[]) => ({ sprites: [cat(0, -40, [[whenFlag(), ...script]])] });
const hints = [ifThen(lt(answer(), 7), [sayFor("Больше", 1)]), ifThen(gt(answer(), 7), [sayFor("Меньше", 1)])];

const guess: ScratchTask = {
  id: "g5-43-mock-guess",
  kind: "scratch",
  objective: "5.4.2.3",
  title: t("Угадай число", "Санды тап"),
  prompt: t(
    "Кот загадал 7. Он спрашивает «Число?», пока не угадают. Если ответ меньше 7 — говорит «Больше», если больше — «Меньше». Угадали — «Угадал!».",
    "Мысық 7-ні жасырды. Ол тапқанша «Сан?» деп сұрайды. Жауап 7-ден аз болса — «Көбірек», көп болса — «Азырақ» дейді. Тапса — «Таптың!».",
  ),
  starter: guessing([ask("Число?"), ifThen(equals(answer(), 7), [say("Угадал!")])]),
  reference: guessing([repeatUntil(equals(answer(), 7), [ask("Число?"), ...hints]), say("Угадал!")]),
  also: [
    guessing([
      ask("Сан?"),
      repeatUntil(equals(answer(), 7), [ifElse(lt(answer(), 7), [sayFor("Көбірек", 1)], [sayFor("Азырақ", 1)]), ask("Сан?")]),
      sayFor("Таптың!", 2),
    ]),
  ],
  wrong: [
    { project: guessing([repeatUntil(equals(answer(), 7), [ask("Число?"), ifThen(lt(answer(), 7), [sayFor("Меньше", 1)]), ifThen(gt(answer(), 7), [sayFor("Больше", 1)])]), say("Угадал!")]), feedback: F.swap.ru },
    { project: guessing([repeatUntil(equals(answer(), 7), [ask("Число?"), ifThen(lt(answer(), 7), [sayFor("Больше", 1)])]), say("Угадал!")]), feedback: F.less.ru },
  ],
  scenarios: [flag("three", [3, 9, 7], 150), flag("first", [7], 40)],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "three", sprite: "Кот", text: MORE, feedback: F.more },
    { kind: "said", scenario: "three", sprite: "Кот", text: LESS, feedback: F.less },
    { kind: "dialogue", scenario: "three", lines: [{ sprite: "Кот", text: MORE }, { sprite: "Кот", text: LESS }], feedback: F.swap },
    { kind: "said", scenario: "three", sprite: "Кот", text: WIN, feedback: F.loop },
    { kind: "said", scenario: "first", sprite: "Кот", text: WIN, feedback: F.loop },
  ],
};

/* 5.4.3.1 */
const crossing = (script: Block[]) => ({ sprites: [cat(-150, -60, [[whenFlag(), goTo(-150, -60), pointIn(90), ask("Какой свет? 1 — красный, 2 — зелёный"), ...script]])] });
const walk = [repeat(3, [move(30)]), say("Иду")];

const lights: ScratchTask = {
  id: "g5-43-mock-lights",
  kind: "scratch",
  objective: "5.4.3.1",
  title: t("Светофор", "Бағдаршам"),
  prompt: t(
    "Сценарий: кот спрашивает «Какой свет?». На 1 (красный) — стоит и говорит «Стою». На 2 (зелёный) — идёт 3 раза по 30 шагов и говорит «Иду».",
    "Сценарий: мысық «Қандай жарық?» деп сұрайды. 1-ге (қызыл) — тұрып, «Тұрмын» дейді. 2-ге (жасыл) — 3 рет 30 қадамнан жүріп, «Жүремін» дейді.",
  ),
  starter: crossing([]),
  reference: crossing([ifElse(equals(answer(), 1), [say("Стою")], walk)]),
  also: [crossing([ifThen(equals(answer(), 2), [repeat(3, [move(30)]), say("Жүремін")]), ifThen(equals(answer(), 1), [say("Тұрмын")])])],
  wrong: [
    { project: crossing([ifElse(equals(answer(), 1), [say("Стою")], [move(30), say("Иду")])]), feedback: F.go.ru },
    { project: crossing([...walk]), feedback: F.stand.ru },
    { project: crossing([ifElse(equals(answer(), 1), [move(30), say("Стою")], walk)]), feedback: F.stayPut.ru },
  ],
  scenarios: [flag("red", [1]), flag("green", [2])],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "red", sprite: "Кот", text: ["Стою", "Тұрмын"], feedback: F.stand },
    { kind: "moved", scenario: "red", sprite: "Кот", dx: { min: -1, max: 1 }, feedback: F.stayPut },
    { kind: "moved", scenario: "green", sprite: "Кот", dx: { min: 85, max: 95 }, feedback: F.go },
    { kind: "blockInside", outer: ["control_repeat", "control_repeat_until", "control_forever"], inner: "motion_movesteps", sprite: "Кот", feedback: F.go },
    { kind: "said", scenario: "green", sprite: "Кот", text: ["Иду", "Жүремін"], feedback: F.go },
  ],
};

/* 5.3.3.4 */
const barking = (script: Block[]) => ({ sprites: [dog(150, -40, [[whenFlag(), ...script]])] });
const pan: ScratchTask = {
  id: "g5-43-mock-pan",
  kind: "scratch",
  objective: "5.3.3.4",
  title: t("Гав справа", "Оң жақтан «Гав»"),
  prompt: t("Собака стоит у правого края. Сделай так, чтобы её «Гав» звучал только из правой колонки.", "Ит оң жақ шетте тұр. Оның «Гав»-ы тек оң жақ колонкадан естілетін ет."),
  starter: barking([playSoundUntilDone("Гав")]),
  reference: barking([setSoundEffect("PAN", 100), playSoundUntilDone("Гав")]),
  wrong: [
    { project: barking([setSoundEffect("PITCH", 100), playSoundUntilDone("Гав")]), feedback: F.right.ru },
    { project: barking([playSoundUntilDone("Гав"), setSoundEffect("PAN", 100)]), feedback: F.right.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 10 }] }],
  checks: [
    keepName("Собака"),
    { kind: "sounds", scenario: "run", sprite: "Собака", pan: { min: 90 }, feedback: F.right },
  ],
};

/* 5.4.4.1 */
const counting = (start: number, tail: Block[] = [say(variable("счёт"))]) => ({
  variables: { счёт: 0 },
  sprites: [cat(0, -40, [[whenFlag(), setVar("счёт", start), repeat(5, [changeVar("счёт", 2)]), ...tail]])],
});
const debug: ScratchTask = {
  id: "g5-43-mock-debug",
  kind: "scratch",
  objective: "5.4.4.1",
  title: t("Найди ошибку", "Қатені тап"),
  prompt: t("Кот 5 раз прибавляет по 2 и должен сказать 10. Протестируй: что он говорит? Исправь ошибку.", "Мысық 5 рет 2-ден қосып, 10 деуі керек. Тексер: ол не дейді? Қатені түзет."),
  starter: counting(1),
  reference: counting(0),
  wrong: [{ project: counting(0, []), feedback: F.say10.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 15 }] }],
  checks: [
    keepName("Кот"),
    { kind: "variable", scenario: "run", name: "счёт", equals: 10, feedback: F.start },
    { kind: "said", scenario: "run", sprite: "Кот", text: "10", match: "number", feedback: F.say10 },
  ],
};

export const g5_43_mock: PrimaryLesson = {
  id: "g5-43-mock",
  grade: 5,
  ktp: [43, 44],
  date: "2027-02-16",
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР 1: алгоритмы в Scratch", "1-БЖБ-ға дайындық: Scratch-тағы алгоритмдер"),
  objectives: ["5.4.1.1", "5.4.2.1", "5.4.2.2", "5.4.2.3", "5.4.3.1", "5.3.3.4", "5.4.3.2", "5.4.3.3", "5.4.4.1", "5.4.4.2"],
  status: "published",
  prep: { for: "sor", number: 1, section: t("5.3А Алгоритмы в Scratch", "5.3А Scratch-тағы алгоритмдер") },
  tasks: [
    distance,
    choice(
      "g5-43-mock-compare",
      "5.4.2.2",
      t("Какой алгоритм?", "Қай алгоритм?"),
      t("Кот должен обойти сцену по кругу 10 раз. Какой алгоритм здесь удобнее всего?", "Мысық сахнаны 10 рет айналып шығуы керек. Мұнда қай алгоритм ең ыңғайлы?"),
      [
        ["loop", t("Циклический", "Циклдік")],
        ["branch", t("Разветвляющийся", "Тармақталған")],
        ["line", t("Линейный: 10 раз одни и те же блоки подряд", "Сызықтық: бір блоктарды 10 рет қатарынан")],
      ],
      "loop",
      t("Что происходит 10 раз одинаково? Как это записать коротко?", "Не 10 рет бірдей болады? Оны қалай қысқа жазуға болады?"),
    ),
    guess,
    choice(
      "g5-43-mock-explain",
      "5.4.2.1",
      t("Объясни программу", "Бағдарламаны түсіндір"),
      t("Из каких алгоритмов состоит программа «Угадай число»?", "«Санды тап» бағдарламасы қандай алгоритмдерден тұрады?"),
      [
        ["both", t("Цикл «повторять, пока не», внутри — вопрос и ветвления", "«Болғанға дейін қайталау» циклі, ішінде — сұрақ және тармақталулар")],
        ["line", t("Только линейный", "Тек сызықтық")],
        ["branch", t("Только ветвление", "Тек тармақталу")],
      ],
      "both",
      t("Найди «повторять, пока не» и «если». Что лежит внутри чего?", "«Болғанға дейін қайталау» мен «егер»-ді тап. Не ненің ішінде жатыр?"),
      { code: t("когда щёлкнут по зелёному флагу\nповторять, пока не <(ответ) = (7)>\n  спросить [Число?] и ждать\n  если <(ответ) < (7)> , то\n    говорить [Больше] (1) секунд\n  конец\n  если <(ответ) > (7)> , то\n    говорить [Меньше] (1) секунд\n  конец\nконец\nсказать [Угадал!]") },
    ),
    lights,
    pan,
    order(
      "g5-43-mock-own",
      "5.4.3.2",
      t("Свой проект", "Өз жобаң"),
      t("Расставь по порядку работу над проектом по собственному сценарию.", "Өз сценарийің бойынша жобамен жұмысты ретімен қой."),
      [
        ["idea", t("Придумать историю и записать сценарий", "Әңгіме ойлап тауып, сценарий жазу")],
        ["sprites", t("Выбрать персонажей, фон и звуки", "Кейіпкерлер, фон және дыбыстар таңдау")],
        ["scripts", t("Собрать скрипты", "Скрипттер құрастыру")],
        ["test", t("Проверить, совпадает ли проект со сценарием", "Жоба сценариймен сәйкес келе ме, тексеру")],
      ],
      t("Сначала история, потом герои, потом блоки.", "Алдымен әңгіме, содан кейін кейіпкерлер, содан кейін блоктар."),
    ),
    choice(
      "g5-43-mock-present",
      "5.4.3.3",
      t("Представь проект", "Жобаны таныстыр"),
      t("Ты показываешь проект классу. Что важнее всего сказать?", "Сен жобаны сыныпқа көрсетесің. Ең маңыздысы не айту?"),
      [
        ["idea", t("О чём проект, как он работает и какие алгоритмы в нём есть", "Жоба не туралы, қалай жұмыс істейді және онда қандай алгоритмдер бар")],
        ["time", t("Сколько минут я его делал", "Оны неше минут жасадым")],
        ["blocks", t("Сколько всего блоков в проекте", "Жобада барлығы неше блок бар")],
      ],
      "idea",
      t("Что поможет слушателям понять твой проект?", "Тыңдаушыларға жобаңды түсінуге не көмектеседі?"),
    ),
    debug,
    choice(
      "g5-43-mock-plan",
      "5.4.4.2",
      t("После теста", "Тесттен кейін"),
      t("Игра «Угадай число» правильно отвечает на 3 и 9, но на ответ 7 с первой попытки молчит. Что делать дальше?", "«Санды тап» ойыны 3 пен 9-ға дұрыс жауап береді, бірақ бірінші әрекетте 7-ге үндемейді. Әрі қарай не істеу керек?"),
      [
        ["test", t("Найти, почему не говорится «Угадал!», исправить и снова проверить все ответы", "«Таптың!» неге айтылмайтынын тауып, түзетіп, барлық жауапты қайта тексеру")],
        ["skip", t("Ничего: так редко угадывают с первого раза", "Ештеңе: бірінші реттен сирек табады")],
        ["new", t("Сделать новую игру", "Жаңа ойын жасау")],
      ],
      "test",
      t("Тест нашёл случай, где программа ошибается. Что с этим делают?", "Тест бағдарлама қателесетін жағдайды тапты. Онымен не істейді?"),
    ),
  ],
};
