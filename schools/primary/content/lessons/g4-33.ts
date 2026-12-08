import {
  LIBRARY_COSTUMES as C, bounceOnEdge, forever, move, penClear, penDown, penUp, repeat, sprite, turnRight, whenFlag,
} from "../../grader/build-project";
import type { PrimaryLesson } from "../types";
import { t } from "../text";

/**
 * 4 класс, КТП 33–34, 12.01.2027 — «Программирование в Scratch».
 *   4.4.3.1 разработать алгоритм цикла по заданному сценарию
 *   4.4.3.2 разрабатывать сценарий для реализации циклического алгоритма
 */

const cat = (x = 0, y = 0) => ({ x, y, costumes: [C.cat] });
const star = sprite("Звезда", { x: 150, y: 0, costumes: [C.star] });

export const g4_33: PrimaryLesson = {
  id: "g4-33",
  grade: 4,
  ktp: [33, 34],
  date: "2027-01-12",
  title: t("Цикл «повторить» в Scratch", "Scratch-тағы «қайталау» циклі"),
  objectives: ["4.4.3.1", "4.4.3.2"],
  status: "published",
  tasks: [
    {
      id: "g4-33-predict",
      kind: "choice",
      objective: "4.4.3.1",
      title: t("Сколько раз?", "Неше рет?"),
      prompt: t("Прочитай программу. Сколько раз кот скажет «Мяу!»?", "Бағдарламаны оқы. Мысық «Мяу!» деп неше рет айтады?"),
      code: t("когда щёлкнут по зелёному флагу\nповторить (3) раз\n  говорить [Мяу!] (1) секунд\nконец"),
      options: [
        { id: "1", label: t("1 раз", "1 рет") },
        { id: "3", label: t("3 раза", "3 рет") },
        { id: "4", label: t("4 раза", "4 рет") },
        { id: "0", label: t("Ни разу", "Бір рет те емес") },
      ],
      correct: "3",
      hint: t("Посмотри на число в блоке «повторить». Всё, что внутри него, выполняется столько раз.", "«Қайталау» блогындағы санға қара. Оның ішіндегінің бәрі сонша рет орындалады."),
    },
    {
      id: "g4-33-walk",
      kind: "scratch",
      objective: "4.4.3.1",
      title: t("Дорога к звезде", "Жұлдызға апаратын жол"),
      prompt: t(
        "Кот стоит слева, звезда справа — до неё 300 шагов. Собери программу с блоком «повторить», чтобы кот дошёл до звезды. Не переименовывай кота.",
        "Мысық сол жақта, жұлдыз оң жақта — оған дейін 300 қадам. Мысық жұлдызға жетуі үшін «қайталау» блогымен бағдарлама құрастыр. Мысықтың атын өзгертпе.",
      ),
      starter: { sprites: [sprite("Кот", cat(-150), [[whenFlag()]]), star] },
      reference: { sprites: [sprite("Кот", cat(-150), [[whenFlag(), repeat(6, [move(50)])]]), star] },
      wrong: [
        {
          project: {
            sprites: [sprite("Кот", cat(-150), [[whenFlag(), move(100), move(100), move(100)]]), star],
          },
          feedback: "Положи блок «идти» внутрь «повторить».",
        },
        {
          project: { sprites: [sprite("Кот", cat(-150), [[whenFlag(), repeat(4, [move(50)])]]), star] },
          feedback: "Кот не дошёл до звезды. Посчитай: сколько шагов за один раз и сколько раз?",
        },
      ],
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 90 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».", "Мысықтың атын өзгертпе — оған «Кот» деген атын қайтар.") },
        {
          kind: "blockInside",
          outer: "control_repeat",
          inner: "motion_movesteps",
          sprite: "Кот",
          feedback: t("Положи блок «идти» внутрь «повторить».", "«Жүру» блогын «қайталау» ішіне сал."),
        },
        {
          kind: "maxBlocks",
          max: 4,
          sprite: "Кот",
          feedback: t("Программа получилась длинной. Цикл может сделать её короче.", "Бағдарлама ұзын болып шықты. Цикл оны қысқартуы мүмкін."),
        },
        {
          kind: "position",
          scenario: "run",
          sprite: "Кот",
          x: { min: 140, max: 160 },
          feedback: t("Кот не дошёл до звезды. Посчитай: сколько шагов за один раз и сколько раз?", "Мысық жұлдызға жетпеді. Есепте: бір ретте неше қадам және неше рет?"),
        },
      ],
    },
    {
      id: "g4-33-square",
      kind: "scratch",
      objective: "4.4.3.2",
      title: t("Квадрат", "Шаршы"),
      prompt: t(
        "Научи кота рисовать квадрат со стороной 100 шагов. Используй «опустить перо» и цикл «повторить»: у квадрата 4 одинаковые стороны и 4 одинаковых поворота.",
        "Мысықты қабырғасы 100 қадам болатын шаршы салуға үйрет. «Қауырсынды түсіру» блогын және «қайталау» циклін қолдан: шаршының 4 бірдей қабырғасы және 4 бірдей бұрылысы бар.",
      ),
      starter: { extensions: ["pen"], sprites: [sprite("Кот", cat(), [[whenFlag(), penClear()]])] },
      reference: {
        extensions: ["pen"],
        sprites: [sprite("Кот", cat(), [[whenFlag(), penClear(), penDown(), repeat(4, [move(100), turnRight(90)]), penUp()]])],
      },
      wrong: [
        {
          project: {
            extensions: ["pen"],
            sprites: [sprite("Кот", cat(), [[whenFlag(), penClear(), repeat(4, [move(100), turnRight(90)])]])],
          },
          feedback: "Кот ходит, но ничего не рисует. Какой блок опускает перо?",
        },
        {
          project: {
            extensions: ["pen"],
            sprites: [
              sprite("Кот", cat(), [
                [whenFlag(), penClear(), penDown(), move(100), turnRight(90), move(100), turnRight(90), move(100), turnRight(90), move(100)],
              ]),
            ],
          },
          feedback: "Здесь всё повторяется четыре раза. Положи «идти» и «повернуть» внутрь «повторить».",
        },
        {
          project: {
            extensions: ["pen"],
            sprites: [sprite("Кот", cat(), [[whenFlag(), penClear(), penDown(), repeat(4, [move(100), turnRight(60)])]])],
          },
          feedback: "Фигура не замкнулась. На сколько градусов поворачивать в углу квадрата?",
        },
      ],
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».", "Мысықтың атын өзгертпе — оған «Кот» деген атын қайтар.") },
        {
          kind: "usesBlock",
          opcode: "pen_penDown",
          sprite: "Кот",
          feedback: t("Кот ходит, но ничего не рисует. Какой блок опускает перо?", "Мысық жүреді, бірақ ештеңе салмайды. Қаламды қай блок түсіреді?"),
        },
        {
          kind: "blockInside",
          outer: "control_repeat",
          inner: ["motion_turnright", "motion_turnleft"],
          sprite: "Кот",
          feedback: t("Здесь всё повторяется четыре раза. Положи «идти» и «повернуть» внутрь «повторить».", "Мұнда бәрі төрт рет қайталанады. «Жүру» мен «бұрылу» блоктарын «қайталау» ішіне сал."),
        },
        {
          kind: "penStrokes",
          scenario: "run",
          min: 4,
          feedback: t("У квадрата 4 стороны. Сколько раз кот прошёл с опущенным пером?", "Шаршының 4 қабырғасы бар. Мысық қауырсынды түсіріп неше рет жүрді?"),
        },
        {
          kind: "penStrokes",
          scenario: "run",
          closed: true,
          feedback: t("Фигура не замкнулась. На сколько градусов поворачивать в углу квадрата?", "Фигура тұйықталмады. Шаршының бұрышында неше градусқа бұрылу керек?"),
        },
      ],
    },
    {
      id: "g4-33-which-loop",
      kind: "choice",
      objective: "4.4.3.1",
      title: t("Какой цикл подойдёт?", "Қай цикл сәйкес келеді?"),
      prompt: t("Кот должен пройти ровно 200 шагов. Какая программа это сделает?", "Мысық дәл 200 қадам жүруі керек. Қай бағдарлама мұны істейді?"),
      options: [
        { id: "a", label: t("повторить 4 раза: идти 50 шагов", "4 рет қайталау: 50 қадамға жылжу") },
        { id: "b", label: t("повторить 5 раз: идти 50 шагов", "5 рет қайталау: 50 қадамға жылжу") },
        { id: "c", label: t("повторить 2 раза: идти 50 шагов", "2 рет қайталау: 50 қадамға жылжу") },
        { id: "d", label: t("повторить 4 раза: идти 100 шагов", "4 рет қайталау: 100 қадамға жылжу") },
      ],
      correct: "a",
      hint: t("Умножь: сколько шагов за один раз × сколько раз. Должно получиться 200.", "Көбейт: бір реттегі қадам × неше рет. 200 шығуы керек."),
    },
    {
      id: "g4-33-patrol",
      kind: "scratch",
      objective: "4.4.3.2",
      title: t("Кот-патруль", "Күзетші мысық"),
      prompt: t(
        "Кот должен ходить по сцене туда-обратно, не останавливаясь. Используй «повторять всегда», «идти 10 шагов» и «если касается края, оттолкнуться».",
        "Мысық сахнада тоқтамай ары-бері жүруі керек. «Әрқашан», «10 қадамға жылжу» және «шетте болса, әрі итерілу» блоктарын қолдан.",
      ),
      starter: { sprites: [sprite("Кот", { ...cat(), rotationStyle: "left-right" }, [[whenFlag()]])] },
      reference: {
        sprites: [sprite("Кот", { ...cat(), rotationStyle: "left-right" }, [[whenFlag(), forever([move(10), bounceOnEdge()])]])],
      },
      wrong: [
        {
          project: {
            sprites: [sprite("Кот", { ...cat(), rotationStyle: "left-right" }, [[whenFlag(), repeat(10, [move(10), bounceOnEdge()])]])],
          },
          feedback: "Кот должен ходить без остановки. Какой цикл не заканчивается никогда?",
        },
        {
          project: { sprites: [sprite("Кот", { ...cat(), rotationStyle: "left-right" }, [[whenFlag(), forever([move(10)])]])] },
          feedback: "Кот упирается в край и стоит. Какой блок разворачивает его у края?",
        },
      ],
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 300 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».", "Мысықтың атын өзгертпе — оған «Кот» деген атын қайтар.") },
        {
          kind: "blockInside",
          outer: "control_forever",
          inner: "motion_movesteps",
          sprite: "Кот",
          feedback: t("Кот должен ходить без остановки. Какой цикл не заканчивается никогда?", "Мысық тоқтамай жүруі керек. Қай цикл ешқашан бітпейді?"),
        },
        {
          kind: "blockInside",
          outer: "control_forever",
          inner: "motion_ifonedgebounce",
          sprite: "Кот",
          feedback: t("Кот упирается в край и стоит. Какой блок разворачивает его у края?", "Мысық шетке тіреліп, тұрып қалады. Шетте оны қай блок бұрады?"),
        },
        {
          kind: "visits",
          scenario: "run",
          sprite: "Кот",
          x: { min: 150 },
          min: 2,
          feedback: t("Кот должен дойти до правого края несколько раз.", "Мысық оң жақ шетке бірнеше рет жетуі керек."),
        },
        {
          kind: "visits",
          scenario: "run",
          sprite: "Кот",
          x: { max: -150 },
          min: 2,
          feedback: t("Кот должен дойти и до левого края несколько раз.", "Мысық сол жақ шетке де бірнеше рет жетуі керек."),
        },
      ],
    },
  ],
};
