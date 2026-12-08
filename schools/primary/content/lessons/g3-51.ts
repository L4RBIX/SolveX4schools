import {
  LIBRARY_COSTUMES as C, answer, ask, changeY, equals, goTo, ifElse, ifThen, move, pointIn, repeat, repeatUntil, say, sayFor, touching, turnRight, whenFlag, whenKey,
  type Block,
} from "../../grader/build-project";
import { choice, match, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, garage, keepName, robot, wall } from "./scenes";

/**
 * 3 класс, КТП 51–52, 16.03.2027 — СОЧ за 3 четверть.
 * All fourteen objectives of the quarter (3.3А Scratch and 3.3В Robotics).
 * Five are shown in real Scratch, nine in short questions, so the paper fits
 * the lesson. Sixteen points, fifteen scored by the platform, one by the
 * teacher. Feedback strings are for the teacher's view.
 */

const F = {
  branch: t("Нет ветвления «если … то … иначе».", "«егер … онда … әйтпесе» тармақталуы жоқ."),
  open: t("На ответ 1 кот не сказал «Открываю!».", "1 жауабына мысық «Ашамын!» демеді."),
  closed: t("На другой ответ кот не сказал «Закрыто».", "Басқа жауапқа мысық «Жабық» демеді."),
  up: t("Стрелка вверх не поднимает кота.", "Жоғары көрсеткі мысықты көтермейді."),
  down: t("Стрелка вниз не опускает кота.", "Төмен көрсеткі мысықты түсірмейді."),
  motor: t("Нет мотора: «повторить» с «идти» внутри.", "Мотор жоқ: ішінде «жүру» бар «қайталау»."),
  garage: t("Робот не заехал в гараж (x: 140).", "Робот гаражға (x: 140) кірмеді."),
  leg1: t("Робот не проехал 120 шагов вперёд (до x: -30).", "Робот 120 қадам алға (x: -30-ға дейін) жүрмеді."),
  turn: t("Робот не повернул направо (вниз).", "Робот оңға (төмен) бұрылмады."),
  leg2: t("После поворота робот не проехал 100 шагов вниз (до y: -20).", "Бұрылғаннан кейін робот 100 қадам төмен (y: -20-ға дейін) жүрмеді."),
  sensor: t("Нет датчика касания.", "Жанасу датчигі жоқ."),
  crash: t("Робот въехал в стену.", "Робот қабырғаға кіріп кетті."),
  stop: t("Робот не сказал «Стоп!» у стены.", "Робот қабырғаның жанында «Тоқта!» демеді."),
};

const door = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ask("Открыть дверь? 1 — да, 2 — нет"), ...script]])] });
const isYes = () => equals(answer(), 1);

const doorTask: ScratchTask = {
  id: "g3-51-door",
  kind: "scratch",
  objective: "3.4.2.3",
  title: t("Дверь", "Есік"),
  prompt: t(
    "Кот спрашивает «Открыть дверь? 1 — да, 2 — нет». Если ответ 1 — говорит «Открываю!», иначе — «Закрыто».",
    "Мысық «Есікті ашайын ба? 1 — иә, 2 — жоқ» деп сұрайды. Жауап 1 болса — «Ашамын!» дейді, әйтпесе — «Жабық».",
  ),
  starter: door([]),
  reference: door([ifElse(isYes(), [say("Открываю!")], [say("Закрыто")])]),
  wrong: [
    { project: door([say("Открываю!")]), feedback: F.branch.ru },
    { project: door([ifThen(isYes(), [say("Открываю!")])]), feedback: F.closed.ru },
  ],
  scenarios: [
    { id: "yes", answers: [1], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
    { id: "no", answers: [2], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.branch },
    { kind: "said", scenario: "yes", sprite: "Кот", text: ["Открываю!", "Ашамын!"], feedback: F.open },
    { kind: "said", scenario: "no", sprite: "Кот", text: ["Закрыто", "Жабық"], feedback: F.closed },
  ],
};

const press = (key: string, id: string) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 3 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: 20 }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 3 }],
});
const lift = (scripts: Block[][]) => ({ sprites: [cat(0, 0, scripts)] });

const keys: ScratchTask = {
  id: "g3-51-keys",
  kind: "scratch",
  objective: "3.4.3.2",
  title: t("Вверх и вниз", "Жоғары және төмен"),
  prompt: t("Стрелка вверх поднимает кота, стрелка вниз опускает.", "Жоғары көрсеткі мысықты көтереді, төмен көрсеткі түсіреді."),
  starter: lift([]),
  reference: lift([
    [whenKey("up arrow"), changeY(10)],
    [whenKey("down arrow"), changeY(-10)],
  ]),
  wrong: [{ project: lift([[whenKey("up arrow"), changeY(10)]]), feedback: F.down.ru }],
  scenarios: [press("up arrow", "up"), press("down arrow", "down")],
  checks: [
    keepName("Кот"),
    { kind: "moved", scenario: "up", sprite: "Кот", dy: { min: 1 }, feedback: F.up },
    { kind: "moved", scenario: "down", sprite: "Кот", dy: { max: -1 }, feedback: F.down },
  ],
};

const MOTOR = ["control_repeat", "control_repeat_until", "control_forever"];
const park = (script: Block[]) => ({ sprites: [robot(-160, -50, [[whenFlag(), goTo(-160, -50), ...script]]), garage(140, -50)] });

const parkTask: ScratchTask = {
  id: "g3-51-park",
  kind: "scratch",
  objective: "3.7.1.1",
  title: t("В гараж", "Гаражға"),
  prompt: t("Модель: робот на x: -160, гараж на x: 140. Напиши программу с мотором, чтобы робот заехал в гараж.", "Модель: робот x: -160-та, гараж x: 140-та. Робот гаражға кіретіндей мотормен бағдарлама жаз."),
  starter: park([]),
  reference: park([repeat(30, [move(10)])]),
  wrong: [
    { project: park([move(300)]), feedback: F.motor.ru },
    { project: park([repeat(15, [move(10)])]), feedback: F.garage.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 45 }] }],
  checks: [
    keepName("Робот"),
    { kind: "blockInside", outer: MOTOR, inner: "motion_movesteps", sprite: "Робот", feedback: F.motor },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: 120, max: 160 }, feedback: F.garage },
  ],
};

const corner = (script: Block[]) => ({
  sprites: [robot(-150, 80, [[whenFlag(), goTo(-150, 80), pointIn(90), ...script]], { rotationStyle: "all around" })],
});

const cornerTask: ScratchTask = {
  id: "g3-51-corner",
  kind: "scratch",
  objective: "3.7.2.1",
  title: t("Маршрут с поворотом", "Бұрылысы бар бағдар"),
  prompt: t("Робот едет вперёд 120 шагов, поворачивает направо на 90 градусов и едет 100 шагов.", "Робот 120 қадам алға жүреді, оңға 90 градусқа бұрылып, 100 қадам жүреді."),
  starter: corner([]),
  reference: corner([repeat(12, [move(10)]), turnRight(90), repeat(10, [move(10)])]),
  wrong: [
    { project: corner([repeat(6, [move(10)]), turnRight(90), repeat(10, [move(10)])]), feedback: F.leg1.ru },
    { project: corner([repeat(12, [move(10)]), repeat(10, [move(10)])]), feedback: F.turn.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 35 }] }],
  checks: [
    keepName("Робот"),
    { kind: "reached", scenario: "run", sprite: "Робот", x: -30, y: 80, radius: 8, feedback: F.leg1 },
    { kind: "position", scenario: "run", sprite: "Робот", direction: { min: 175 }, feedback: F.turn },
    { kind: "position", scenario: "run", sprite: "Робот", x: { min: -40, max: -20 }, y: { min: -30, max: -10 }, feedback: F.leg2 },
  ],
};

const bump = (script: Block[]) => ({ backdrops: [C.backdrop], sprites: [robot(-170, 0, [[whenFlag(), goTo(-170, 0), ...script]]), wall(100, 0)] });
const STOP = ["Стоп!", "Тоқта!"];

const sensorTask: ScratchTask = {
  id: "g3-51-sensor",
  kind: "scratch",
  objective: "3.7.2.3",
  title: t("Датчик касания", "Жанасу датчигі"),
  prompt: t("Робот едет по 5 шагов, пока датчик касания не почувствует стену, и говорит «Стоп!».", "Робот жанасу датчигі қабырғаны сезгенше 5 қадамнан жүреді де, «Тоқта!» дейді."),
  starter: bump([]),
  reference: bump([repeatUntil(touching("Стена"), [move(5)]), sayFor("Стоп!", 1)]),
  wrong: [
    { project: bump([repeat(43, [move(5)]), sayFor("Стоп!", 1)]), feedback: F.sensor.ru },
    { project: bump([repeatUntil(touching("Стена"), [move(5)])]), feedback: F.stop.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 70 }] }],
  checks: [
    keepName("Робот"),
    { kind: "usesBlock", opcode: "sensing_touchingobject", sprite: "Робот", feedback: F.sensor },
    { kind: "visits", scenario: "run", sprite: "Робот", x: { min: 60 }, max: 0, feedback: F.crash },
    { kind: "said", scenario: "run", sprite: "Робот", text: STOP, feedback: F.stop },
  ],
};

const D = (id: string, text: ReturnType<typeof t>, points: number, task?: string) => ({ id, text, points, ...(task ? { task } : {}) });

export const g3_51: PrimaryLesson = {
  id: "g3-51",
  grade: 3,
  ktp: [51, 52],
  date: "2027-03-16",
  kind: "sor",
  icon: "🏁",
  title: t("СОЧ за 3 четверть", "3-тоқсанға арналған ТЖБ"),
  objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1", "3.4.1.1", "3.4.1.2", "3.7.1.1", "3.7.1.2", "3.7.2.1", "3.7.2.2", "3.7.2.3"],
  status: "published",
  sor: {
    number: null,
    term: true,
    section: t("3.3А Алгоритмы в Scratch · 3.3В Робототехника", "3.3А Scratch-тағы алгоритмдер · 3.3В Робототехника"),
    criteria: [
      { objective: "3.4.2.1", criterion: t("Объясняет структуру ветвления", "Тармақталу құрылымын түсіндіреді"), descriptors: [D("d1", t("определяет выполняемую ветку", "орындалатын тармақты анықтайды"), 1, "g3-51-branch")] },
      { objective: "3.4.2.2", criterion: t("Приводит примеры ветвления", "Тармақталу мысалдарын келтіреді"), descriptors: [D("d2", t("узнаёт ветвление среди алгоритмов", "алгоритмдер арасынан тармақталуды таниды"), 1, "g3-51-example")] },
      { objective: "3.4.2.3", criterion: t("Строит алгоритм с ветвлением", "Тармақталуы бар алгоритм құрады"), descriptors: [D("d3", t("программа отвечает верно на оба ответа", "бағдарлама екі жауапқа да дұрыс жауап береді"), 2, "g3-51-door")] },
      { objective: "3.4.3.1", criterion: t("Создаёт персонажа", "Кейіпкер құрады"), descriptors: [D("d4", t("знает, где задать имя и размер персонажа", "кейіпкердің аты мен өлшемін қайда беретінін біледі"), 1, "g3-51-hero")] },
      { objective: "3.4.3.2", criterion: t("Управляет спрайтом с клавиатуры", "Спрайтты пернетақтамен басқарады"), descriptors: [D("d5", t("спрайт двигается по стрелкам", "спрайт көрсеткілер бойынша жылжиды"), 1, "g3-51-keys")] },
      { objective: "3.4.3.3", criterion: t("Разрабатывает сценарий с ветвлением", "Тармақталуы бар сценарий әзірлейді"), descriptors: [D("d6", t("располагает шаги сценария с проверкой условия", "шарт тексерілетін сценарий қадамдарын орналастырады"), 1, "g3-51-scenario")] },
      { objective: "3.4.4.1", criterion: t("Прогнозирует результат", "Нәтижені болжайды"), descriptors: [D("d7", t("предсказывает положение спрайта после программы", "бағдарламадан кейін спрайттың орнын болжайды"), 1, "g3-51-predict")] },
      { objective: "3.4.1.1", criterion: t("Выделяет свойства объекта для робота", "Робот үшін нысан қасиеттерін анықтайды"), descriptors: [D("d8", t("выбирает датчик по задаче", "міндетке қарай датчик таңдайды"), 1, "g3-51-sensors")] },
      { objective: "3.4.1.2", criterion: t("Создаёт модель по свойствам", "Қасиеттер бойынша модель құрады"), descriptors: [D("d9", t("выбирает модель, соответствующую свойствам", "қасиеттерге сай модельді таңдайды"), 1, "g3-51-model")] },
      { objective: "3.7.1.1", criterion: t("Пишет программу для готовой модели", "Дайын модельге бағдарлама жазады"), descriptors: [D("d10", t("робот доезжает до цели с мотором", "робот мотормен мақсатқа жетеді"), 2, "g3-51-park")] },
      { objective: "3.7.1.2", criterion: t("Изменяет программу по параметрам", "Бағдарламаны параметрлер бойынша өзгертеді"), descriptors: [D("d11", t("находит нужное изменение параметра", "параметрдің керекті өзгерісін табады"), 1, "g3-51-param")] },
      { objective: "3.7.2.1", criterion: t("Программирует движение и повороты", "Қозғалыс пен бұрылыстарды бағдарламалайды"), descriptors: [D("d12", t("робот проходит маршрут с поворотом", "робот бұрылысы бар бағдарды жүреді"), 1, "g3-51-corner")] },
      { objective: "3.7.2.2", criterion: t("Изменяет скорость и время", "Жылдамдық пен уақытты өзгертеді"), descriptors: [D("d13", t("связывает скорость, время и путь", "жылдамдықты, уақытты және жолды байланыстырады"), 1, "g3-51-speed")] },
      {
        objective: "3.7.2.3",
        criterion: t("Использует датчик касания", "Жанасу датчигін қолданады"),
        descriptors: [
          D("d14", t("робот останавливается по датчику касания", "робот жанасу датчигі бойынша тоқтайды"), 1, "g3-51-sensor"),
          D("d15", t("показывает работу датчика на роботе из набора или объясняет её (отмечает учитель)", "датчиктің жұмысын жинақтағы роботта көрсетеді немесе түсіндіреді (мұғалім белгілейді)"), 1),
        ],
      },
    ],
  },
  tasks: [
    choice(
      "g3-51-branch",
      "3.4.2.1",
      t("Какая ветка?", "Қай тармақ?"),
      t("«Если в классе темно, то включи свет, иначе — открой шторы». В классе светло. Что сделать?", "«Егер сыныпта қараңғы болса, онда жарықты қос, әйтпесе — перделерді аш». Сыныпта жарық. Не істеу керек?"),
      [
        ["light", t("Включить свет", "Жарықты қосу")],
        ["curtains", t("Открыть шторы", "Перделерді ашу")],
        ["both", t("И то, и другое", "Екеуі де")],
      ],
      "curtains",
      t("", ""),
    ),
    choice(
      "g3-51-example",
      "3.4.2.2",
      t("Где ветвление?", "Тармақталу қайда?"),
      t("Какой алгоритм — ветвление?", "Қай алгоритм — тармақталу?"),
      [
        ["fork", t("Если звонит телефон — ответь, иначе — продолжай читать", "Телефон шырылдаса — жауап бер, әйтпесе — оқуды жалғастыр")],
        ["line", t("Встал, умылся, оделся", "Тұрдым, жуындым, киіндім")],
        ["loop", t("Сделай 10 приседаний", "10 рет отырып-тұр")],
      ],
      "fork",
      t("", ""),
    ),
    doorTask,
    choice(
      "g3-51-hero",
      "3.4.3.1",
      t("Персонаж", "Кейіпкер"),
      t("Ты добавил собаку. Как сделать её в 2 раза меньше?", "Сен ит қостың. Оны 2 есе кішірейту үшін не істеу керек?"),
      [
        ["size", t("В поле «Размер» под сценой написать 50", "Сахна астындағы «Өлшем» өрісіне 50 жазу")],
        ["name", t("Переименовать спрайт", "Спрайттың атын өзгерту")],
        ["x", t("Поставить x: 50", "x: 50 қою")],
      ],
      "size",
      t("", ""),
    ),
    keys,
    order(
      "g3-51-scenario",
      "3.4.3.3",
      t("Сценарий «Мяч»", "«Доп» сценарийі"),
      t("Кот ловит мяч. Расставь сценарий по порядку.", "Мысық доп ұстайды. Сценарийді ретімен қой."),
      [
        ["flag", t("Нажали флажок", "Жалаушаны басты")],
        ["loop", t("Повторять всегда:", "Әрқашан қайталау:")],
        ["check", t("если касается мяча — сказать «Поймал!»", "егер допқа тисе — «Ұстадым!» деу")],
        ["else", t("иначе — идти к мячу", "әйтпесе — допқа қарай жүру")],
      ],
      t("", ""),
    ),
    choice(
      "g3-51-predict",
      "3.4.4.1",
      t("Где кот?", "Мысық қайда?"),
      t("Кот стоит в x: 0. Где он будет после программы?", "Мысық x: 0-де тұр. Бағдарламадан кейін ол қайда болады?"),
      [
        ["40", t("x: 40", "x: 40")],
        ["10", t("x: 10", "x: 10")],
        ["0", t("x: 0", "x: 0")],
      ],
      "40",
      t("", ""),
      { code: t("когда щёлкнут по зелёному флагу\nповторить (4) раз\n  изменить x на (10)\nконец") },
    ),
    match(
      "g3-51-sensors",
      "3.4.1.1",
      t("Датчики", "Датчиктер"),
      t("Соедини задачу с датчиком.", "Міндетті датчикпен сәйкестендір."),
      [
        ["line", t("Ехать по линии", "Сызықпен жүру"), t("датчик цвета", "түс датчигі"), { emoji: "🎨" }],
        ["bump", t("Почувствовать стену", "Қабырғаны сезу"), t("датчик касания", "жанасу датчигі"), { emoji: "👆" }],
        ["near", t("Узнать, близко ли стена", "Қабырғаның жақын екенін білу"), t("датчик расстояния", "қашықтық датчигі"), { emoji: "📏" }],
      ],
      t("", ""),
    ),
    choice(
      "g3-51-model",
      "3.4.1.2",
      t("Модель по свойствам", "Қасиеттер бойынша модель"),
      t("Свойства препятствия: на x: 100, размер 50. Какая модель им соответствует?", "Кедергінің қасиеттері: x: 100-де, өлшемі 50. Қай модель оларға сай келеді?"),
      [
        ["ok", t("Спрайт «Стена»: x: 100, размер 50", "«Стена» спрайты: x: 100, өлшемі 50")],
        ["swap", t("Спрайт «Стена»: x: 50, размер 100", "«Стена» спрайты: x: 50, өлшемі 100")],
        ["colour", t("Спрайт «Стена»: красного цвета", "«Стена» спрайты: қызыл түсті")],
      ],
      "ok",
      t("", ""),
    ),
    parkTask,
    choice(
      "g3-51-param",
      "3.7.1.2",
      t("Новые параметры", "Жаңа параметрлер"),
      t("Было: повторить 10 раз — идти 10 шагов. Нужно проехать 50 шагов с той же скоростью. Что изменить?", "Болды: 10 рет қайталау — 10 қадам жүру. Сол жылдамдықпен 50 қадам жүру керек. Нені өзгерту керек?"),
      [
        ["5", t("Повторить 5 раз", "5 рет қайталау")],
        ["steps", t("Идти 5 шагов", "5 қадам жүру")],
        ["50", t("Повторить 50 раз", "50 рет қайталау")],
      ],
      "5",
      t("", ""),
    ),
    cornerTask,
    choice(
      "g3-51-speed",
      "3.7.2.2",
      t("Быстрее", "Жылдамырақ"),
      t("Робот должен доехать туда же, но в 2 раза быстрее. Было: 20 раз по 5 шагов. Как стало?", "Робот сол жерге, бірақ 2 есе жылдам жетуі керек. Болды: 20 рет 5 қадамнан. Қалай болды?"),
      [
        ["10x10", t("10 раз по 10 шагов", "10 рет 10 қадамнан")],
        ["40x5", t("40 раз по 5 шагов", "40 рет 5 қадамнан")],
        ["20x10", t("20 раз по 10 шагов", "20 рет 10 қадамнан")],
      ],
      "10x10",
      t("", ""),
    ),
    sensorTask,
  ],
};
