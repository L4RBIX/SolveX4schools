import {
  answer, ask, changeVar, changeY, divide, gt, goTo, ifElse, move, playSoundUntilDone, pointIn, repeat, repeatUntil, say, sayFor, setSoundEffect,
  changeSoundEffect, setVar, touching, touchingColor, turnLeft, variable, wait, whenFlag, xPosition,
  type Block, type ProjectSpec,
} from "../../grader/build-project";
import { choice, match, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, line, robot } from "./scenes";

/**
 * 5 класс, КТП 51–52, 16.03.2027 — тренировка к СОЧ за третью четверть:
 * разделы 5.3А «Алгоритмы в Scratch» и 5.3В «Моделирование и
 * программирование в Робототехнике», все 15 целей, по заданию на каждую.
 * Practice, not the school's СОЧ: hints, retries, a review per objective.
 */

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const BLUE = "#2f6fe0";

const F = {
  time: t("Время = расстояние : скорость. 120 км со скоростью 40 км/ч — 3 часа.", "Уақыт = қашықтық : жылдамдық. 40 км/сағ жылдамдықпен 120 км — 3 сағат."),
  time2: t("Второй тест: 100 км со скоростью 25 км/ч — 4 часа. Дели ответы, а не готовые числа.", "Екінші тест: 25 км/сағ жылдамдықпен 100 км — 4 сағат. Дайын сандарды емес, жауаптарды бөл."),
  count: t("Обратный отсчёт с 3: кот говорит 3, 2, 1 — повтори (ответ) раз «сказать число», «изменить число на -1».", "3-тен кері санау: мысық 3, 2, 1 дейді — (жауап) рет «санды айту», «санды -1-ге өзгерту» қайтала."),
  start: t("После отсчёта кот говорит «Старт!».", "Санаудан кейін мысық «Старт!» дейді."),
  count5: t("Второй тест: с 5 кот говорит 5, 4, 3, 2, 1. Число повторов — это ответ.", "Екінші тест: 5-тен мысық 5, 4, 3, 2, 1 дейді. Қайталау саны — бұл жауап."),
  steps: t("Кот делает (ответ) шагов по 20: на 8 он должен прийти в x: 60.", "Мысық (жауап) рет 20 қадам жасайды: 8-де ол x: 60-қа келуі керек."),
  far: t("Если кот правее середины (x > 0) — «Далеко!», иначе — «Близко!». На 8 шагов — «Далеко!».", "Мысық ортадан оңда болса (x > 0) — «Алыс!», әйтпесе — «Жақын!». 8 қадамда — «Алыс!»."),
  near: t("На 3 шага кот в x: -40 — левее середины, значит «Близко!».", "3 қадамда мысық x: -40-та — ортадан солда, демек «Жақын!»."),
  giant: t("Голос великана низкий: поставь эффект «высота тона» на -100 перед звуком.", "Алыптың даусы жуан: дыбыстың алдында «лақтыру» әсерін -100-ге бер."),
  hop: t("Кот поднимается, но не опускается. После «изменить y на 40» нужно вернуть его вниз: «изменить y на -40».", "Мысық көтеріледі, бірақ түспейді. «y-ті 40 ге өзгерту»-ден кейін оны төмен қайтару керек: «y-ті -40 ге өзгерту»."),
  three: t("Кот должен подпрыгнуть ровно 3 раза и остаться на земле.", "Мысық дәл 3 рет секіріп, жерде қалуы керек."),
  back: t("Туда и обратно — 2 раза: мотор на 120 шагов и разворот на 180. Положи это в «повторить 2 раза».", "Ары және кері — 2 рет: 120 қадамға мотор және 180-ге бұрылу. Мұны «2 рет қайталау» ішіне сал."),
  far120: t("Робот должен доехать до x: 40 — на 120 шагов вправо.", "Робот x: 40-қа дейін — оңға 120 қадам жүруі керек."),
  home: t("После двух проездов робот снова на старте и смотрит вправо.", "Екі рет жүргеннен кейін робот қайтадан бастауда және оңға қарайды."),
  blue: t("Нужен датчик цвета: «касается цвета [синий]?».", "Түс датчигі керек: «[көк] түсіне тиді ме?»."),
  stopBlue: t("Робот должен остановиться на синей линии.", "Робот көк сызықта тоқтауы керек."),
};

/* 5.4.1.1 */
const trip = (rest: Block[]): ProjectSpec => ({
  variables: { путь: 0, скорость: 0 },
  sprites: [cat(-100, -40, [[whenFlag(), ask("Сколько км?"), setVar("путь", answer()), ask("Какая скорость?"), setVar("скорость", answer()), ...rest]])],
});
const flag = (id: string, answers: number[], count = 30) => ({ id, answers, steps: [{ op: "flag" as const }, { op: "frames" as const, count }] });

const time: ScratchTask = {
  id: "g5-51-time",
  kind: "scratch",
  objective: "5.4.1.1",
  title: t("Сколько часов в пути", "Жолда неше сағат"),
  prompt: t("Кот спрашивает путь и скорость. Допиши: пусть скажет, сколько часов займёт дорога.", "Мысық жол мен жылдамдықты сұрайды. Аяқта: жол неше сағат алатынын айтсын."),
  starter: trip([]),
  reference: trip([say(divide(variable("путь"), variable("скорость")))]),
  wrong: [
    { project: trip([say(divide(variable("скорость"), variable("путь")))]), feedback: F.time.ru },
    { project: trip([say(divide(variable("путь"), 40))]), feedback: F.time2.ru },
  ],
  scenarios: [flag("t1", [120, 40]), flag("t2", [100, 25])],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "t1", sprite: "Кот", text: "3", match: "number", feedback: F.time },
    { kind: "said", scenario: "t2", sprite: "Кот", text: "4", match: "number", feedback: F.time2 },
  ],
};

/* 5.4.2.3 */
const countdown = (rest: Block[]): ProjectSpec => ({
  variables: { число: 0 },
  sprites: [cat(0, -40, [[whenFlag(), ask("С какого числа?"), setVar("число", answer()), ...rest]])],
});
const tick = [sayFor(variable("число"), 0.5), changeVar("число", -1)];

const launch: ScratchTask = {
  id: "g5-51-countdown",
  kind: "scratch",
  objective: "5.4.2.3",
  title: t("Обратный отсчёт", "Кері санау"),
  prompt: t(
    "Кот спрашивает, с какого числа считать, называет числа до 1 (каждое — полсекунды) и говорит «Старт!». Нужен цикл, который повторяется столько раз, сколько ответили.",
    "Мысық қай саннан санау керектігін сұрап, 1-ге дейінгі сандарды (әрқайсысы — жарты секунд) атайды да, «Старт!» дейді. Жауап берілген санда қайталанатын цикл керек.",
  ),
  starter: countdown([]),
  reference: countdown([repeat(answer(), tick), say("Старт!")]),
  also: [countdown([repeatUntil(gt(1, variable("число")), tick), sayFor("Старт!", 1)])],
  wrong: [
    { project: countdown([sayFor(variable("число"), 0.5), say("Старт!")]), feedback: F.count.ru },
    { project: countdown([repeat(answer(), tick)]), feedback: F.start.ru },
    { project: countdown([repeat(3, tick), say("Старт!")]), feedback: F.count5.ru },
  ],
  scenarios: [flag("three", [3], 70), flag("five", [5], 100)],
  checks: [
    keepName("Кот"),
    { kind: "dialogue", scenario: "three", lines: [{ sprite: "Кот", text: "3" }, { sprite: "Кот", text: "2" }, { sprite: "Кот", text: "1" }], feedback: F.count },
    { kind: "said", scenario: "three", sprite: "Кот", text: "Старт!", feedback: F.start },
    { kind: "dialogue", scenario: "five", lines: [{ sprite: "Кот", text: "5" }, { sprite: "Кот", text: "4" }, { sprite: "Кот", text: "3" }, { sprite: "Кот", text: "2" }, { sprite: "Кот", text: "1" }], feedback: F.count5 },
  ],
};

/* 5.4.3.1 */
const FAR = ["Далеко!", "Алыс!"];
const NEAR = ["Близко!", "Жақын!"];
const walker = (rest: Block[]) => ({ sprites: [cat(-100, -60, [[whenFlag(), goTo(-100, -60), pointIn(90), ask("Сколько шагов?"), ...rest]])] });
const walk = repeat(answer(), [move(20)]);

const scenario: ScratchTask = {
  id: "g5-51-walker",
  kind: "scratch",
  objective: "5.4.3.1",
  title: t("Далеко или близко", "Алыс па, жақын ба"),
  prompt: t(
    "Сценарий: кот спрашивает «Сколько шагов?», делает столько шагов по 20, а потом: если он правее середины (x > 0) — «Далеко!», иначе — «Близко!».",
    "Сценарий: мысық «Неше қадам?» деп сұрап, сонша рет 20 қадам жасайды, содан кейін: ортадан оңда болса (x > 0) — «Алыс!», әйтпесе — «Жақын!».",
  ),
  starter: walker([]),
  reference: walker([walk, ifElse(gt(xPosition(), 0), [say("Далеко!")], [say("Близко!")])]),
  wrong: [
    { project: walker([repeat(8, [move(20)]), say("Далеко!")]), feedback: F.near.ru },
    { project: walker([walk, say("Далеко!")]), feedback: F.near.ru },
    { project: walker([move(20), ifElse(gt(xPosition(), 0), [say("Далеко!")], [say("Близко!")])]), feedback: F.steps.ru },
  ],
  scenarios: [flag("eight", [8], 40), flag("three", [3], 40)],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "eight", sprite: "Кот", x: { min: 55, max: 65 }, feedback: F.steps },
    { kind: "said", scenario: "eight", sprite: "Кот", text: FAR, feedback: F.far },
    { kind: "position", scenario: "three", sprite: "Кот", x: { min: -45, max: -35 }, feedback: F.near },
    { kind: "said", scenario: "three", sprite: "Кот", text: NEAR, feedback: F.near },
  ],
};

/* 5.3.3.4 */
const voice = (script: Block[]) => ({ sprites: [cat(0, -40, [[whenFlag(), ...script]])] });
const giant: ScratchTask = {
  id: "g5-51-giant",
  kind: "scratch",
  objective: "5.3.3.4",
  title: t("Голос великана", "Алыптың даусы"),
  prompt: t("Кот играет великана: его «Мяу» должно звучать как можно ниже.", "Мысық алыпты ойнайды: оның «Мяу»-ы барынша жуан естілуі керек."),
  starter: voice([playSoundUntilDone("Мяу")]),
  reference: voice([setSoundEffect("PITCH", -100), playSoundUntilDone("Мяу")]),
  also: [voice([changeSoundEffect("PITCH", -120), playSoundUntilDone("Мяу")])],
  wrong: [
    { project: voice([setSoundEffect("PITCH", 100), playSoundUntilDone("Мяу")]), feedback: F.giant.ru },
    { project: voice([setSoundEffect("PAN", -100), playSoundUntilDone("Мяу")]), feedback: F.giant.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 10 }] }],
  checks: [
    keepName("Кот"),
    { kind: "sounds", scenario: "run", sprite: "Кот", pitch: { max: -90 }, feedback: F.giant },
  ],
};

/* 5.4.4.1 */
const hopper = (body: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), goTo(0, -60), repeat(3, body)]])] });
const debugHops: ScratchTask = {
  id: "g5-51-hops",
  kind: "scratch",
  objective: "5.4.4.1",
  title: t("Найди ошибку в прыжках", "Секірулердегі қатені тап"),
  prompt: t("Кот должен подпрыгнуть 3 раза. Запусти и посмотри, что он делает на самом деле. Исправь.", "Мысық 3 рет секіруі керек. Іске қосып, шын мәнінде не істейтінін қара. Түзет."),
  starter: hopper([changeY(40), wait(0.2)]),
  reference: hopper([changeY(40), wait(0.2), changeY(-40), wait(0.2)]),
  wrong: [
    { project: hopper([changeY(40), changeY(-40)]), feedback: F.three.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 50 }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", y: { min: -62, max: -58 }, feedback: F.hop },
    { kind: "visits", scenario: "run", sprite: "Кот", y: { min: -30 }, min: 3, max: 3, feedback: F.three },
  ],
};

/* 5.7.2.1 */
const shuttle = (script: Block[]) => ({ sprites: [robot(-80, -40, [[whenFlag(), goTo(-80, -40), pointIn(90), ...script]], { rotationStyle: "all around" })] });
const leg = [repeat(12, [move(10)]), turnLeft(180)];
const loops: ScratchTask = {
  id: "g5-51-shuttle",
  kind: "scratch",
  objective: "5.7.2.1",
  title: t("Челнок", "Қатынаушы"),
  prompt: t("Робот-челнок 2 раза ездит туда и обратно: 120 шагов вправо, разворот на 180, 120 шагов назад, разворот. Цикл и мотор.", "Қатынаушы робот 2 рет ары-бері жүреді: оңға 120 қадам, 180-ге бұрылу, кері 120 қадам, бұрылу. Цикл және мотор."),
  starter: shuttle([]),
  reference: shuttle([repeat(4, leg)]),
  also: [shuttle([repeat(2, [...leg, ...leg])])],
  wrong: [
    { project: shuttle([...leg, ...leg, ...leg, ...leg]), feedback: F.back.ru },
    { project: shuttle([repeat(4, [repeat(8, [move(10)]), turnLeft(180)])]), feedback: F.far120.ru },
    { project: shuttle([repeat(3, leg)]), feedback: F.home.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 70 }] }],
  checks: [
    keepName("Робот"),
    { kind: "maxBlocks", max: 10, sprite: "Робот", feedback: F.back },
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.back },
    { kind: "reached", scenario: "run", sprite: "Робот", x: 40, y: -40, radius: 6, feedback: F.far120 },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -86, max: -74 }, direction: { min: 85, max: 95 }, feedback: F.home },
  ],
};

/* 5.7.2.2 */
const toBlue = (script: Block[]) => ({ sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), pointIn(90), ...script]]), line("blue", 40, "Линия")] });
const blueLine: ScratchTask = {
  id: "g5-51-blue",
  kind: "scratch",
  objective: "5.7.2.2",
  title: t("Стоп на синей", "Көкте тоқта"),
  prompt: t("Робот едет по 5 шагов, пока датчик цвета не увидит синюю линию.", "Робот түс датчигі көк сызықты көргенше 5 қадамнан жүреді."),
  starter: toBlue([]),
  reference: toBlue([repeatUntil(touchingColor(BLUE), [move(5)])]),
  also: [toBlue([repeatUntil(touching("Линия"), [move(5)])])],
  wrong: [
    { project: toBlue([repeat(20, [move(5)])]), feedback: F.blue.ru },
    { project: toBlue([repeatUntil(touchingColor("#e5322d"), [move(5)])]), feedback: F.stopBlue.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 100 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: ["sensing_touchingcolor", "sensing_touchingobject"], sprite: "Робот", feedback: F.blue },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -20, max: 0 }, feedback: F.stopBlue },
  ],
};

export const g5_51: PrimaryLesson = {
  id: "g5-51",
  grade: 5,
  ktp: [51, 52],
  date: "2027-03-16",
  kind: "mock",
  icon: "🏁",
  title: t("Тренировка к СОЧ за 3 четверть", "3-тоқсандағы ТЖБ-ға дайындық"),
  objectives: [
    "5.4.1.1", "5.4.2.3", "5.4.2.2", "5.4.2.1", "5.4.3.1", "5.3.3.4", "5.4.3.2", "5.4.3.3",
    "5.4.4.1", "5.4.4.2", "5.7.1.1", "5.7.1.2", "5.7.2.1", "5.7.2.2", "5.7.2.3",
  ],
  status: "published",
  prep: {
    for: "soch",
    number: null,
    section: t(
      "5.3А Алгоритмы в Scratch · 5.3В Моделирование и программирование в Робототехнике",
      "5.3А Scratch-тағы алгоритмдер · 5.3В Робототехникадағы модельдеу және бағдарламалау",
    ),
  },
  tasks: [
    time,
    launch,
    choice(
      "g5-51-compare",
      "5.4.2.2",
      t("Сравни алгоритмы", "Алгоритмдерді салыстыр"),
      t("Чем линейный алгоритм отличается от разветвляющегося?", "Сызықтық алгоритм тармақталғаннан немен ерекшеленеді?"),
      [
        ["path", t("Линейный всегда идёт одним путём, разветвляющийся выбирает путь по условию", "Сызықтық әрқашан бір жолмен жүреді, тармақталған шарт бойынша жол таңдайды")],
        ["loop", t("Линейный повторяет команды", "Сызықтық командаларды қайталайды")],
        ["same", t("Ничем", "Ештеңемен")],
      ],
      "path",
      t("Где в алгоритме появляется «если»?", "Алгоритмде «егер» қай жерде пайда болады?"),
    ),
    choice(
      "g5-51-structure",
      "5.4.2.1",
      t("Структура программы", "Бағдарлама құрылымы"),
      t("Какие алгоритмы в программе «Далеко или близко»?", "«Алыс па, жақын ба» бағдарламасында қандай алгоритмдер бар?"),
      [
        ["all", t("Линейный (вопрос), циклический (шаги) и разветвляющийся (далеко/близко)", "Сызықтық (сұрақ), циклдік (қадамдар) және тармақталған (алыс/жақын)")],
        ["loop", t("Только циклический", "Тек циклдік")],
        ["branch", t("Только разветвляющийся", "Тек тармақталған")],
      ],
      "all",
      t("Пройди программу сверху вниз и назови каждую часть.", "Бағдарламаны жоғарыдан төмен қарай өтіп, әр бөлігін ата."),
      { code: t("когда щёлкнут по зелёному флагу\nспросить [Сколько шагов?] и ждать\nповторить (ответ) раз\n  идти (20) шагов\nконец\nесли <(положение x) > (0)> , то\n  сказать [Далеко!]\nиначе\n  сказать [Близко!]\nконец") },
    ),
    scenario,
    giant,
    order(
      "g5-51-own",
      "5.4.3.2",
      t("Проект по своему сценарию", "Өз сценарийің бойынша жоба"),
      t("Расставь работу над своим проектом по порядку.", "Өз жобаңмен жұмысты ретімен қой."),
      [
        ["idea", t("Придумать историю", "Әңгіме ойлап табу")],
        ["script", t("Записать сценарий: кто, что и в каком порядке", "Сценарий жазу: кім, не және қандай ретпен")],
        ["build", t("Собрать персонажей и скрипты", "Кейіпкерлер мен скрипттерді құрастыру")],
        ["check", t("Запустить и сверить со сценарием", "Іске қосып, сценариймен салыстыру")],
      ],
      t("Сценарий пишут до того, как собирают блоки.", "Сценарийді блоктарды құрастырмас бұрын жазады."),
    ),
    choice(
      "g5-51-present",
      "5.4.3.3",
      t("Представление проекта", "Жобаны таныстыру"),
      t("Что обязательно показать, представляя проект в Scratch?", "Scratch-тағы жобаны таныстырғанда нені міндетті түрде көрсету керек?"),
      [
        ["run-code", t("Как проект работает и какие скрипты за что отвечают", "Жоба қалай жұмыс істейтінін және қай скрипт неге жауап беретінін")],
        ["colour", t("Какого цвета фон", "Фонның түсі қандай")],
        ["count", t("Сколько спрайтов в библиотеке Scratch", "Scratch кітапханасында неше спрайт бар")],
      ],
      "run-code",
      t("Слушатель должен понять и что происходит, и почему.", "Тыңдаушы не болатынын да, неге болатынын да түсінуі керек."),
    ),
    debugHops,
    choice(
      "g5-51-plan",
      "5.4.4.2",
      t("План после теста", "Тесттен кейінгі жоспар"),
      t("Отсчёт с 3 работает, а с 0 кот сразу говорит «Старт!», ничего не считая. Это ошибка?", "3-тен санау жұмыс істейді, ал 0-ден мысық ештеңе санамай бірден «Старт!» дейді. Бұл қате ме?"),
      [
        ["ok", t("Нет: с нуля считать нечего — программа ведёт себя разумно, тест пройден", "Жоқ: нөлден санайтын ештеңе жоқ — бағдарлама ақылға қонымды әрекет етеді, тест өтті")],
        ["bug", t("Да, надо переписать всю программу", "Иә, бүкіл бағдарламаны қайта жазу керек")],
        ["never", t("Ноль проверять не нужно", "Нөлді тексерудің қажеті жоқ")],
      ],
      "ok",
      t("Что должна делать программа, если считать нечего? Сравни с тем, что она делает.", "Санайтын ештеңе болмаса, бағдарлама не істеуі керек? Оның не істейтінімен салыстыр."),
    ),
    match(
      "g5-51-robots",
      "5.7.1.1",
      t("Робот под задачу", "Есепке робот"),
      t("Соедини задачу с главной деталью робота.", "Есепті роботтың басты бөлшегімен сәйкестендір."),
      [
        ["line", t("Ехать по линии на полу", "Еденде сызықпен жүру"), t("датчик цвета", "түс датчигі")],
        ["stop", t("Остановиться перед стеной", "Қабырға алдында тоқтау"), t("ультразвуковой датчик", "ультрадыбыс датчигі")],
        ["button", t("Ждать нажатия кнопки", "Түйменің басылуын күту"), t("датчик касания", "жанасу датчигі")],
      ],
      t("Что робот должен заметить в каждой задаче?", "Әр есепте робот нені байқауы керек?"),
    ),
    choice(
      "g5-51-principle",
      "5.7.1.2",
      t("Принцип работы", "Жұмыс істеу принципі"),
      t("Робот-челнок ездит туда и обратно. Как объяснить, почему он возвращается на старт?", "Қатынаушы робот ары-бері жүреді. Ол неге бастауға оралатынын қалай түсіндіруге болады?"),
      [
        ["even", t("Цикл повторяет «120 шагов и разворот» чётное число раз — туда и обратно поровну", "Цикл «120 қадам және бұрылу»-ды жұп рет қайталайды — ары және кері тең")],
        ["sensor", t("Его возвращает датчик цвета", "Оны түс датчигі қайтарады")],
        ["random", t("Случайно", "Кездейсоқ")],
      ],
      "even",
      t("Сколько раз робот едет вправо, а сколько — влево?", "Робот неше рет оңға, ал неше рет солға жүреді?"),
    ),
    loops,
    blueLine,
    choice(
      "g5-51-two",
      "5.7.2.3",
      t("Два датчика", "Екі датчик"),
      t("Что делает эта программа робота?", "Роботтың бұл бағдарламасы не істейді?"),
      [
        ["both", t("Едет, пока не увидит линию; потом медленно — пока стена не ближе 50", "Сызықты көргенше жүреді; содан кейін баяу — қабырға 50-ден жақын болғанша")],
        ["line", t("Только едет до линии", "Тек сызыққа дейін жүреді")],
        ["wall", t("Сразу встаёт у стены", "Бірден қабырға жанында тоқтайды")],
      ],
      "both",
      t("Здесь два цикла «пока не». Какой датчик в каждом?", "Мұнда екі «болғанға дейін» циклі бар. Әрқайсысында қай датчик?"),
      { code: t("когда щёлкнут по зелёному флагу\nповторять пока не <касается цвета [чёрный]?>\n  идти (10) шагов\nконец\nповторять пока не <(расстояние до [Стена v]) < (50)>\n  идти (2) шагов\nконец") },
    ),
  ],
};
