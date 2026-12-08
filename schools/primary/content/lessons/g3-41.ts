import {
  LIBRARY_COSTUMES as C, answer, ask, changeY, forever, gt, ifElse, ifThen, move, say, touching, turnRight, wait, whenFlag, whenKey, type Block,
} from "../../grader/build-project";
import { choice, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, seconds } from "./scenes";

/**
 * 3 класс, КТП 41–42, 07.02.2027 — «Повторение».
 * The seven objectives of section 3.3А, once each, hints on; the СОР on these
 * comes next week (g3-43-sor).
 */

const F = {
  branch: t("Кот должен выбирать, что сказать: «если … то … иначе».", "Мысық не айтарын таңдауы керек: «егер … онда … әйтпесе»."),
  school: t("Ввели 8 — кот должен сказать «В школу!».", "8 енгізді — мысық «Мектепке!» деуі керек."),
  garden: t("Ввели 5 — кот должен сказать «В садик!».", "5 енгізді — мысық «Балабақшаға!» деуі керек."),
  jump: t("По пробелу кот подпрыгивает: «изменить y на 50», «ждать 0.3», «изменить y на -50».", "Бос орын басылғанда мысық секіреді: «y-ті 50-ге өзгерту», «0.3 күту», «y-ті -50-ге өзгерту»."),
  land: t("Кот подпрыгнул, но не вернулся вниз. Добавь «изменить y на -50».", "Мысық секірді, бірақ төмен түспеді. «y-ті -50-ге өзгерту» блогын қос."),
  edge: t("Кот должен дойти до правого края.", "Мысық оң жақ шетке жетуі керек."),
  back: t("У края кот должен развернуться и пойти обратно: «если касается края, то повернуть на 180».", "Шетке жеткенде мысық бұрылып, кері жүруі керек: «егер шетке тисе, онда 180 градусқа бұрылу»."),
};

const age = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ask("Сколько тебе лет?"), ...script]])] });
const SCHOOL = ["В школу!", "Мектепке!"];
const GARDEN = ["В садик!", "Балабақшаға!"];

const ages: ScratchTask = {
  id: "g3-41-age",
  kind: "scratch",
  objective: "3.4.2.3",
  title: t("Школа или садик", "Мектеп пе, балабақша ма"),
  prompt: t(
    "Кот спрашивает возраст. Если ответ больше 6 — говорит «В школу!», иначе — «В садик!».",
    "Мысық жасын сұрайды. Жауап 6-дан үлкен болса — «Мектепке!» дейді, әйтпесе — «Балабақшаға!».",
  ),
  starter: age([]),
  reference: age([ifElse(gt(answer(), 6), [say("В школу!")], [say("В садик!")])]),
  wrong: [
    { project: age([say("В школу!")]), feedback: F.branch.ru },
    { project: age([ifThen(gt(answer(), 6), [say("В школу!")])]), feedback: F.garden.ru },
    { project: age([ifElse(gt(answer(), 6), [say("В садик!")], [say("В школу!")])]), feedback: F.school.ru },
  ],
  scenarios: [
    { id: "big", answers: [8], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
    { id: "small", answers: [5], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.branch },
    { kind: "said", scenario: "big", sprite: "Кот", text: SCHOOL, feedback: F.school },
    { kind: "said", scenario: "small", sprite: "Кот", text: GARDEN, feedback: F.garden },
  ],
};

const hop = (scripts: Block[][]) => ({ sprites: [cat(0, -80, scripts)] });

const jump: ScratchTask = {
  id: "g3-41-jump",
  kind: "scratch",
  objective: "3.4.3.2",
  title: t("Прыжок на пробел", "Бос орынмен секіру"),
  prompt: t("Нажимаешь пробел — кот подпрыгивает на 50 и возвращается вниз.", "Бос орынды басасың — мысық 50-ге секіріп, төмен қайтады."),
  starter: hop([]),
  reference: hop([[whenKey("space"), changeY(50), wait(0.3), changeY(-50)]]),
  wrong: [
    { project: hop([[whenFlag(), changeY(50), wait(0.3), changeY(-50)]]), feedback: F.jump.ru },
    { project: hop([[whenKey("space"), changeY(50)]]), feedback: F.land.ru },
  ],
  scenarios: [
    {
      id: "space",
      steps: [{ op: "frames", count: 3 }, { op: "keyDown", key: "space" }, { op: "frames", count: 2 }, { op: "keyUp", key: "space" }, { op: "frames", count: seconds(1) }],
    },
  ],
  checks: [
    keepName("Кот"),
    { kind: "visits", scenario: "space", sprite: "Кот", y: { min: -40 }, min: 1, feedback: F.jump },
    { kind: "position", scenario: "space", sprite: "Кот", y: { min: -85, max: -75 }, feedback: F.land },
  ],
};

const run = (script: Block[]) => ({ backdrops: [C.woods], sprites: [cat(-100, -80, [[whenFlag(), ...script]], { rotationStyle: "left-right" })] });

const edge: ScratchTask = {
  id: "g3-41-edge",
  kind: "scratch",
  objective: "3.4.3.3",
  title: t("Туда и обратно", "Ары және бері"),
  prompt: t(
    "Сценарий: кот всё время идёт по 10 шагов. Если касается края — разворачивается (поворот на 180) и идёт обратно.",
    "Сценарий: мысық үнемі 10 қадамнан жүреді. Шетке тисе — бұрылып (180 градусқа), кері жүреді.",
  ),
  starter: run([]),
  reference: run([forever([move(10), ifThen(touching("_edge_"), [turnRight(180)])])]),
  wrong: [
    { project: run([move(150)]), feedback: F.edge.ru },
    { project: run([forever([move(10)])]), feedback: F.back.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(2) }] }],
  checks: [
    keepName("Кот"),
    { kind: "visits", scenario: "run", sprite: "Кот", x: { min: 170 }, min: 1, feedback: F.edge },
    { kind: "position", scenario: "run", sprite: "Кот", x: { max: 120 }, feedback: F.back },
  ],
};

export const g3_41: PrimaryLesson = {
  id: "g3-41",
  grade: 3,
  ktp: [41, 42],
  date: "2027-02-07",
  kind: "review",
  icon: "🔁",
  title: t("Повторение: ветвление в Scratch", "Қайталау: Scratch-тағы тармақталу"),
  objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1"],
  status: "published",
  tasks: [
    choice(
      "g3-41-parts",
      "3.4.2.1",
      t("Части ветвления", "Тармақталудың бөліктері"),
      t("Из каких частей состоит ветвление «если … то … иначе»?", "«егер … онда … әйтпесе» тармақталуы қандай бөліктерден тұрады?"),
      [
        ["parts", t("Условие, действие «то» и действие «иначе»", "Шарт, «онда» әрекеті және «әйтпесе» әрекеті")],
        ["repeat", t("Число повторов и тело цикла", "Қайталау саны және цикл денесі")],
        ["steps", t("Только шаги по порядку", "Тек ретімен қадамдар")],
      ],
      "parts",
      t("В ветвлении выбирают по условию одно из двух.", "Тармақталуда шарт бойынша екеуінің бірін таңдайды."),
    ),
    match(
      "g3-41-life",
      "3.4.2.2",
      t("Если … то …", "Егер … онда …"),
      t("Соедини условие с действием.", "Шартты әрекетпен сәйкестендір."),
      [
        ["rain", t("Если идёт дождь", "Егер жаңбыр жауса"), t("возьми зонт", "қолшатыр ал"), { emoji: "☔" }],
        ["red", t("Если горит красный", "Егер қызыл жанса"), t("стой и жди", "тұрып, күт"), { emoji: "🚦" }],
        ["dark", t("Если стемнело", "Егер қараңғы түссе"), t("включи свет", "жарықты қос"), { emoji: "🌙" }],
        ["cold", t("Если холодно", "Егер суық болса"), t("надень куртку", "күртеше ки"), { emoji: "⛄" }],
      ],
      t("Что разумно сделать именно в этой ситуации?", "Дәл осы жағдайда не істеген дұрыс?"),
    ),
    ages,
    choice(
      "g3-41-hero",
      "3.4.3.1",
      t("Свойства персонажа", "Кейіпкердің қасиеттері"),
      t("Где в Scratch меняют имя, размер и место персонажа?", "Scratch-та кейіпкердің аты, өлшемі мен орны қай жерде өзгертіледі?"),
      [
        ["info", t("В полях под сценой: «Спрайт», «Размер», x и y", "Сахна астындағы өрістерде: «Спрайт», «Өлшем», x пен y")],
        ["blocks", t("Только блоками в программе", "Тек бағдарламадағы блоктармен")],
        ["sound", t("Во вкладке «Звуки»", "«Дыбыстар» қойындысында")],
      ],
      "info",
      t("Вспомни, где ты переименовал пингвина.", "Пингвиннің атын қай жерде өзгерткеніңді еске түсір."),
    ),
    jump,
    edge,
    choice(
      "g3-41-predict",
      "3.4.4.1",
      t("Предскажи", "Болжа"),
      t("Ввели 6. Что скажет кот?", "6 енгізді. Мысық не дейді?"),
      [
        ["school", t("«В школу!»", "«Мектепке!»")],
        ["garden", t("«В садик!»", "«Балабақшаға!»")],
        ["none", t("Ничего", "Ештеңе")],
      ],
      "garden",
      t("6 больше 6? Если нет — выполняется «иначе».", "6 саны 6-дан үлкен бе? Жоқ болса — «әйтпесе» орындалады."),
      {
        code: t(
          "если <(ответ) > [6]> , то\n  сказать [В школу!]\nиначе\n  сказать [В садик!]\nконец",
          "если <(ответ) > [6]> , то\n  сказать [Мектепке!]\nиначе\n  сказать [Балабақшаға!]\nконец",
        ),
      },
    ),
  ],
};
