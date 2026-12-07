import { LIBRARY_COSTUMES as C, move, sayFor, sprite, whenFlag, type Block, type ProjectSpec } from "../../grader/build-project";
import type { PrimaryLesson } from "../types";
import { t } from "../text";

/**
 * 2 класс, КТП 33–34, 12.01.2027 — «Алгоритмы».
 *   2.4.2.1 объяснять структуру линейного алгоритма
 */

const toGift = (script: Block[]): ProjectSpec => ({
  backdrops: [C.woods],
  sprites: [
    sprite("Кот", { x: -150, y: -60, costumes: [C.cat] }, [[whenFlag(), ...script]]),
    sprite("Подарок", { x: 130, y: -80, costumes: [C.gift] }),
  ],
});

export const g2_33: PrimaryLesson = {
  id: "g2-33",
  grade: 2,
  ktp: [33, 34],
  date: "2027-01-12",
  title: t("Линейный алгоритм"),
  objectives: ["2.4.2.1"],
  status: "published",
  tasks: [
    {
      id: "g2-33-what",
      kind: "choice",
      objective: "2.4.2.1",
      title: t("Что такое линейный алгоритм?"),
      prompt: t("Выбери, что верно про линейный алгоритм."),
      options: [
        { id: "order", label: t("Команды выполняются по порядку, одна за другой") },
        { id: "repeat", label: t("Одна команда повторяется много раз") },
        { id: "choose", label: t("Выбираем одну команду из двух") },
        { id: "any", label: t("Команды можно выполнять в любом порядке") },
      ],
      correct: "order",
      hint: t("Линейный — как линия: от первого шага к последнему, без пропусков и возвратов."),
    },
    {
      id: "g2-33-sandwich",
      kind: "order",
      objective: "2.4.2.1",
      title: t("Бутерброд"),
      prompt: t("Расставь шаги по порядку, чтобы получился бутерброд."),
      steps: [
        { id: "bread", label: t("Взять кусок хлеба") },
        { id: "butter", label: t("Намазать масло") },
        { id: "cheese", label: t("Положить сыр") },
        { id: "eat", label: t("Съесть бутерброд") },
      ],
      hint: t("Подумай, что нужно сделать в самом начале, без чего нельзя сделать следующий шаг."),
    },
    {
      id: "g2-33-third",
      kind: "choice",
      objective: "2.4.2.1",
      title: t("Какая команда третья?"),
      prompt: t("Прочитай программу. Какая команда выполнится третьей?"),
      code: t(
        "когда щёлкнут по зелёному флагу\nидти (50) шагов\nговорить [Привет!] (2) секунд\nповернуть вправо на (90) градусов\nидти (50) шагов",
      ),
      options: [
        { id: "move", label: t("идти 50 шагов") },
        { id: "say", label: t("говорить «Привет!» 2 секунды") },
        { id: "turn", label: t("повернуть вправо на 90 градусов") },
        { id: "flag", label: t("когда щёлкнут по флагу") },
      ],
      correct: "turn",
      hint: t("«Когда щёлкнут по флагу» только запускает программу. Считай команды под ним сверху вниз."),
    },
    {
      id: "g2-33-gift",
      kind: "scratch",
      objective: "2.4.2.1",
      title: t("Кот нашёл подарок"),
      prompt: t(
        "Кот должен дойти до подарка и только потом сказать «Нашёл!». Блоки уже есть, но стоят не по порядку. Поменяй их местами и нажми на флажок, чтобы проверить.",
      ),
      starter: toGift([sayFor("Нашёл!", 2), move(250)]),
      reference: toGift([move(250), sayFor("Нашёл!", 2)]),
      wrong: [
        {
          project: toGift([sayFor("Нашёл!", 2), move(250)]),
          feedback: "Кот говорит «Нашёл!» раньше, чем дошёл до подарка. Какая команда должна быть первой?",
        },
        {
          project: toGift([move(250)]),
          feedback: "Кот дошёл, но ничего не сказал. Верни блок «говорить «Нашёл!»».",
        },
      ],
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 120 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».") },
        {
          kind: "said",
          scenario: "run",
          sprite: "Кот",
          text: "Нашёл!",
          feedback: t("Кот дошёл, но ничего не сказал. Верни блок «говорить «Нашёл!»»."),
        },
        {
          kind: "said",
          scenario: "run",
          sprite: "Кот",
          text: "Нашёл!",
          where: { x: { min: 60 } },
          feedback: t("Кот говорит «Нашёл!» раньше, чем дошёл до подарка. Какая команда должна быть первой?"),
        },
      ],
    },
    {
      id: "g2-33-flower",
      kind: "order",
      objective: "2.4.2.1",
      title: t("Посадить цветок"),
      prompt: t("Расставь шаги по порядку."),
      steps: [
        { id: "soil", label: t("Насыпать землю в горшок") },
        { id: "hole", label: t("Сделать ямку") },
        { id: "seed", label: t("Положить семечко в ямку") },
        { id: "cover", label: t("Засыпать семечко землёй") },
        { id: "water", label: t("Полить") },
      ],
      hint: t("Куда класть семечко, если в горшке ещё нет земли?"),
    },
  ],
};
