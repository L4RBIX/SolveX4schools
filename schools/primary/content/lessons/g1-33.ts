import type { PrimaryLesson } from "../types";
import { t } from "../text";

/**
 * 1 класс, КТП 33–34, 12.01.2027 — «Команды и алгоритмы».
 *   1.4.2.1 объяснять понятия алгоритм, действие и команда
 *
 * No Scratch editor yet: first grade meets Scratch at KTP 41–48. Every text
 * here is short enough for the teacher to read aloud in one breath.
 */

export const g1_33: PrimaryLesson = {
  id: "g1-33",
  grade: 1,
  ktp: [33, 34],
  date: "2027-01-12",
  title: t("Команды и алгоритмы"),
  objectives: ["1.4.2.1"],
  status: "published",
  tasks: [
    {
      id: "g1-33-command",
      kind: "choice",
      objective: "1.4.2.1",
      title: t("Найди команду"),
      prompt: t("Команда говорит, что надо сделать. Что из этого команда?"),
      options: [
        { id: "go", label: t("Иди вперёд") },
        { id: "ball", label: t("Красный мяч") },
        { id: "cat", label: t("Весёлый кот") },
        { id: "house", label: t("Большой дом") },
      ],
      correct: "go",
      hint: t("Команду можно выполнить. Что из этого можно сделать?"),
    },
    {
      id: "g1-33-teeth",
      kind: "order",
      objective: "1.4.2.1",
      title: t("Чистим зубы"),
      prompt: t("Расставь шаги по порядку."),
      steps: [
        { id: "brush", label: t("Взять щётку") },
        { id: "paste", label: t("Выдавить пасту") },
        { id: "clean", label: t("Почистить зубы") },
        { id: "rinse", label: t("Прополоскать рот") },
      ],
      hint: t("Что нужно сделать до того, как чистить зубы?"),
    },
    {
      id: "g1-33-algorithm",
      kind: "choice",
      objective: "1.4.2.1",
      title: t("Что такое алгоритм?"),
      prompt: t("Алгоритм — это…"),
      options: [
        { id: "steps", label: t("Команды по порядку, которые приводят к цели") },
        { id: "picture", label: t("Красивая картинка") },
        { id: "one", label: t("Одно слово") },
      ],
      correct: "steps",
      hint: t("Вспомни, как мы чистили зубы: сначала одно, потом другое, и в конце — чистые зубы."),
    },
    {
      id: "g1-33-flower",
      kind: "order",
      objective: "1.4.2.1",
      title: t("Сажаем цветок"),
      prompt: t("Расставь шаги по порядку."),
      steps: [
        { id: "soil", label: t("Насыпать землю") },
        { id: "seed", label: t("Положить семечко") },
        { id: "cover", label: t("Засыпать землёй") },
        { id: "water", label: t("Полить") },
      ],
      hint: t("Что нужно положить в горшок самым первым?"),
    },
    {
      id: "g1-33-cat",
      kind: "choice",
      objective: "1.4.2.1",
      title: t("Команды для кота"),
      prompt: t("Это команды для кота. Что сделает кот, когда нажмём на флажок?"),
      code: t("когда щёлкнут по зелёному флагу\nидти (10) шагов\nсказать [Привет!]"),
      options: [
        { id: "both", label: t("Пройдёт вперёд и скажет «Привет!»") },
        { id: "reverse", label: t("Скажет «Привет!» и потом пройдёт") },
        { id: "nothing", label: t("Ничего не сделает") },
      ],
      correct: "both",
      hint: t("Кот выполняет команды сверху вниз, по очереди."),
    },
  ],
};
