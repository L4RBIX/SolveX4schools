import { LIBRARY_COSTUMES as C, sprite, art, type SpriteSpec } from "../../grader/build-project";
import { art as pic, choice, emoji, learn, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { keepName, robot } from "./scenes";

/**
 * 3 класс, КТП 43–44, 16.02.2027 — «3.3В Моделирование и программирование в Робототехнике».
 *   3.4.1.1 выделять ключевые свойства заданного объекта при работе с роботом
 *   3.4.1.2 создавать модель объекта для робота по заданным свойствам
 *
 * The robot here is SolveX's virtual robot on the Scratch stage; a school that
 * has kits builds the physical one too, and those descriptors are the
 * teacher's. A model keeps the properties that matter to the robot (where, how
 * big, which colour) and drops the rest — so the Scratch tasks give the
 * properties as numbers and grade exactly those.
 */

const O1 = "3.4.1.1";
const O2 = "3.4.1.2";

const F = {
  wallX: t("Стена должна стоять на x: 120.", "Қабырға x: 120-да тұруы керек."),
  wallSize: t("Стена в модели вдвое меньше: размер 50. Его меняют в поле «Размер».", "Модельдегі қабырға екі есе кіші: өлшемі 50. Оны «Өлшем» өрісінде өзгертеді."),
  start: t("Робот стоит на старте: x: -170, y: 0.", "Робот бастауда тұрады: x: -170, y: 0."),
  facing: t("Робот должен смотреть вправо — направление 90.", "Робот оңға қарауы керек — бағыты 90."),
  finish: t("Финишная линия — на x: 170.", "Мәре сызығы — x: 170-те."),
  robotSize: t("Размер робота в модели — 60.", "Модельдегі роботтың өлшемі — 60."),
};

const wallSprite = (props: Partial<SpriteSpec>) => sprite("Стена", { x: 0, y: 0, size: 100, costumes: [art("wall")], ...props });

const wallModel: ScratchTask = {
  id: "g3-43-wall",
  kind: "scratch",
  objective: O2,
  title: t("Модель препятствия", "Кедергі моделі"),
  prompt: t(
    "Свойства препятствия: стена стоит на x: 120, y: 0, размер 50. Задай их спрайту «Стена» в полях под сценой.",
    "Кедергінің қасиеттері: қабырға x: 120, y: 0-де тұрады, өлшемі 50. Оларды сахна астындағы өрістерде «Стена» спрайтына бер.",
  ),
  starter: { backdrops: [C.backdrop], sprites: [robot(-170, 0), wallSprite({})] },
  reference: { backdrops: [C.backdrop], sprites: [robot(-170, 0), wallSprite({ x: 120, size: 50 })] },
  wrong: [
    { project: { sprites: [robot(-170, 0), wallSprite({ x: 120 })] }, feedback: F.wallSize.ru },
    { project: { sprites: [robot(-170, 0), wallSprite({ x: 60, size: 50 })] }, feedback: F.wallX.ru },
  ],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Стена"),
    { kind: "position", scenario: "now", sprite: "Стена", x: { min: 115, max: 125 }, y: { min: -5, max: 5 }, feedback: F.wallX },
    { kind: "position", scenario: "now", sprite: "Стена", size: { min: 45, max: 55 }, feedback: F.wallSize },
  ],
};

const finishLine = (x: number) => sprite("Финиш", { x, y: 0, costumes: [art("line-red")] });
const track = (robotProps: Partial<SpriteSpec>, finishX: number) => ({
  sprites: [robot(0, -100, [], { size: 100, direction: 0, rotationStyle: "all around", ...robotProps }), finishLine(finishX)],
});

const trackModel: ScratchTask = {
  id: "g3-43-track",
  kind: "scratch",
  objective: O2,
  title: t("Модель трассы", "Жол моделі"),
  prompt: t(
    "Собери модель трассы по свойствам: робот стоит на старте (x: -170, y: 0), размер 60, смотрит вправо (направление 90). Красная линия «Финиш» — на x: 170.",
    "Қасиеттер бойынша жол моделін құрастыр: робот бастауда тұр (x: -170, y: 0), өлшемі 60, оңға қарайды (бағыты 90). «Финиш» қызыл сызығы — x: 170-те.",
  ),
  starter: track({}, 0),
  reference: track({ x: -170, y: 0, size: 60, direction: 90 }, 170),
  wrong: [
    { project: track({ x: -170, y: 0, size: 60 }, 170), feedback: F.facing.ru },
    { project: track({ x: -170, y: 0, size: 100, direction: 90 }, 170), feedback: F.robotSize.ru },
    { project: track({ x: -170, y: 0, size: 60, direction: 90 }, 100), feedback: F.finish.ru },
  ],
  scenarios: [{ id: "now", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    keepName("Робот"),
    keepName("Финиш"),
    { kind: "position", scenario: "now", sprite: "Робот", x: { min: -175, max: -165 }, y: { min: -5, max: 5 }, feedback: F.start },
    { kind: "position", scenario: "now", sprite: "Робот", direction: { min: 85, max: 95 }, feedback: F.facing },
    { kind: "position", scenario: "now", sprite: "Робот", size: { min: 55, max: 65 }, feedback: F.robotSize },
    { kind: "position", scenario: "now", sprite: "Финиш", x: { min: 165, max: 175 }, feedback: F.finish },
  ],
};

export const g3_43: PrimaryLesson = {
  id: "g3-43",
  grade: 3,
  ktp: [43, 44],
  date: "2027-02-16",
  icon: "🤖",
  title: t("Робот и модель объекта", "Робот және нысан моделі"),
  objectives: [O1, O2],
  status: "published",
  tasks: [
    learn(
      "g3-43-learn",
      O1,
      t("Из чего состоит робот", "Робот неден тұрады"),
      [
        t("У робота есть корпус, моторы с колёсами (он ими едет), датчики (ими он «чувствует») и контроллер — «мозг», который выполняет программу.", "Роботтың корпусы, дөңгелекті моторлары (олармен жүреді), датчиктері (олармен «сезеді») және бағдарламаны орындайтын «миы» — контроллері бар."),
        t("Датчик касания чувствует препятствие, датчик цвета видит цвет под собой, датчик расстояния знает, далеко ли стена.", "Жанасу датчигі кедергіні сезеді, түс датчигі астындағы түсті көреді, қашықтық датчигі қабырғаның алыс-жақынын біледі."),
        t("Модель — это упрощённый объект, в котором есть только важные для робота свойства: где стоит, какого размера, какого цвета.", "Модель — тек робот үшін маңызды қасиеттері бар жеңілдетілген нысан: қайда тұр, өлшемі қандай, түсі қандай."),
        t("На уроке у нас виртуальный робот в Scratch: сцена — это поле, спрайты — робот и предметы вокруг него.", "Сабақта Scratch-тағы виртуалды робот: сахна — алаң, спрайттар — робот және оның айналасындағы заттар."),
      ],
      { pictures: [{ picture: pic("robot"), caption: t("Робот", "Робот") }, { picture: pic("wall"), caption: t("Препятствие", "Кедергі") }, { picture: pic("line-red"), caption: t("Линия", "Сызық") }] },
    ),
    match(
      "g3-43-parts",
      O1,
      t("Части робота", "Робот бөліктері"),
      t("Соедини часть робота с тем, что она делает.", "Робот бөлігін оның істейтін ісімен сәйкестендір."),
      [
        ["motor", t("Мотор", "Мотор"), t("крутит колёса", "дөңгелекті айналдырады"), emoji("🔋")],
        ["touch", t("Датчик касания", "Жанасу датчигі"), t("чувствует препятствие", "кедергіні сезеді"), emoji("👆")],
        ["colour", t("Датчик цвета", "Түс датчигі"), t("видит цвет линии", "сызық түсін көреді"), emoji("🎨")],
        ["brain", t("Контроллер", "Контроллер"), t("выполняет программу", "бағдарламаны орындайды"), emoji("🧠")],
      ],
      t("Что делает «мозг» робота? А что помогает ему ехать?", "Роботтың «миы» не істейді? Ал оның жүруіне не көмектеседі?"),
    ),
    choice(
      "g3-43-cleaner",
      O1,
      t("Робот-пылесос", "Робот-шаңсорғыш"),
      t("Робот-пылесос убирает комнату. Какое свойство комнаты для него главное?", "Робот-шаңсорғыш бөлмені жинайды. Ол үшін бөлменің қай қасиеті ең маңызды?"),
      [
        ["walls", t("Где стоят стены и мебель", "Қабырғалар мен жиһаз қайда тұр")],
        ["colour", t("Какого цвета обои", "Тұсқағаздың түсі қандай")],
        ["name", t("Как называется комната", "Бөлменің аты қандай")],
      ],
      "walls",
      t("Во что робот может врезаться?", "Робот неге соғылып қалуы мүмкін?"),
    ),
    choice(
      "g3-43-garage",
      O1,
      t("Робот едет в гараж", "Робот гаражға барады"),
      t("Робот должен заехать в гараж. Что ему нужно знать о гараже?", "Робот гаражға кіруі керек. Ол гараж туралы не білуі керек?"),
      [
        ["where", t("Где гараж и какой ширины ворота", "Гараж қайда және қақпасының ені қандай")],
        ["roof", t("Какого цвета крыша", "Төбесінің түсі қандай")],
        ["year", t("Когда гараж построили", "Гараж қашан салынған")],
      ],
      "where",
      t("Что поможет роботу доехать и не задеть ворота?", "Роботқа жетіп, қақпаға тимеуге не көмектеседі?"),
    ),
    wallModel,
    trackModel,
  ],
};
