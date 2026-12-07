import {
  LIBRARY_COSTUMES as C, answer, ask, equals, ifElse, ifThen, say, sprite, whenFlag, type Block, type ProjectSpec,
} from "../../grader/build-project";
import type { PrimaryLesson } from "../types";
import { t } from "../text";

/**
 * 3 класс, КТП 33–34, 12.01.2027 — «Алгоритмы в Scratch».
 *   3.4.2.1 объяснять структуру алгоритма ветвления
 *   3.4.2.2 приводить примеры алгоритма ветвления в реальной жизни
 *   3.4.2.3 строить алгоритм с использованием ветвления для эффективного решения задачи
 */

const quiz = (rest: Block[]): ProjectSpec => ({
  sprites: [sprite("Кот", { x: -100, y: -40, costumes: [C.cat] }, [[whenFlag(), ask("Сколько будет 3 + 4?"), ...rest]])],
});
const isSeven = () => equals(answer(), 7);

export const g3_33: PrimaryLesson = {
  id: "g3-33",
  grade: 3,
  ktp: [33, 34],
  date: "2027-01-12",
  title: t("Ветвление: «если … то … иначе»"),
  objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3"],
  status: "published",
  tasks: [
    {
      id: "g3-33-umbrella",
      kind: "choice",
      objective: "3.4.2.1",
      title: t("Зонт или кепка?"),
      prompt: t("Алгоритм: «Если идёт дождь, то возьми зонт, иначе надень кепку». На улице солнце. Что ты сделаешь?"),
      options: [
        { id: "umbrella", label: t("Возьму зонт") },
        { id: "cap", label: t("Надену кепку") },
        { id: "both", label: t("Возьму зонт и надену кепку") },
        { id: "none", label: t("Ничего") },
      ],
      correct: "cap",
      hint: t("Условие — «идёт дождь». Оно сейчас верно или нет? Если нет, выполняется часть после «иначе»."),
    },
    {
      id: "g3-33-life",
      kind: "choice",
      objective: "3.4.2.2",
      title: t("Где ветвление?"),
      prompt: t("Какой из этих алгоритмов — ветвление?"),
      options: [
        { id: "light", label: t("Если горит зелёный — переходим дорогу, иначе ждём") },
        { id: "teeth", label: t("Утром чищу зубы, потом завтракаю") },
        { id: "song", label: t("Пою припев три раза") },
        { id: "walk", label: t("Иду 10 шагов вперёд") },
      ],
      correct: "light",
      hint: t("В ветвлении есть выбор: смотрим на условие и делаем одно ИЛИ другое."),
    },
    {
      id: "g3-33-predict",
      kind: "choice",
      objective: "3.4.2.1",
      title: t("Что скажет кот?"),
      prompt: t("Кот спросил «Сколько будет 2 + 2?», а ученик ответил 5. Что скажет кот?"),
      code: t(
        "когда щёлкнут по зелёному флагу\nспросить [Сколько будет 2 + 2?] и ждать\nесли <(ответ) = [4]> , то\n  сказать [Верно!]\nиначе\n  сказать [Подумай ещё]\nконец",
      ),
      options: [
        { id: "right", label: t("«Верно!»") },
        { id: "again", label: t("«Подумай ещё»") },
        { id: "both", label: t("Обе фразы") },
        { id: "none", label: t("Ничего не скажет") },
      ],
      correct: "again",
      hint: t("Ответ равен 4? Если нет, кот выполняет то, что после «иначе»."),
    },
    {
      id: "g3-33-quiz",
      kind: "scratch",
      objective: "3.4.2.3",
      title: t("Кот проверяет ответ"),
      prompt: t(
        "Кот спрашивает «Сколько будет 3 + 4?». Добавь блок «если … то … иначе»: если ответ равен 7, кот говорит «Верно!», иначе — «Подумай ещё».",
      ),
      starter: quiz([]),
      reference: quiz([ifElse(isSeven(), [say("Верно!")], [say("Подумай ещё")])]),
      wrong: [
        {
          project: quiz([say("Верно!")]),
          feedback: "Кот должен выбирать, что сказать. Возьми блок «если … то … иначе» из «Управления».",
        },
        {
          project: quiz([ifThen(isSeven(), [say("Верно!")])]),
          feedback: "На неправильный ответ кот молчит. Что он должен сказать «иначе»?",
        },
        {
          project: quiz([ifElse(isSeven(), [say("Подумай ещё")], [say("Верно!")])]),
          feedback: "Ответили 7, а кот не сказал «Верно!». Проверь условие и что стоит после «то».",
        },
      ],
      scenarios: [
        { id: "right", answers: [7], steps: [{ op: "flag" }, { op: "frames", count: 60 }] },
        { id: "wrong", answers: [8], steps: [{ op: "flag" }, { op: "frames", count: 60 }] },
      ],
      checks: [
        { kind: "spriteExists", sprite: "Кот", feedback: t("Не переименовывай кота — верни ему имя «Кот».") },
        {
          kind: "usesBlock",
          opcode: ["control_if_else", "control_if"],
          sprite: "Кот",
          feedback: t("Кот должен выбирать, что сказать. Возьми блок «если … то … иначе» из «Управления»."),
        },
        {
          kind: "said",
          scenario: "right",
          sprite: "Кот",
          text: "Верно!",
          feedback: t("Ответили 7, а кот не сказал «Верно!». Проверь условие и что стоит после «то»."),
        },
        {
          kind: "said",
          scenario: "wrong",
          sprite: "Кот",
          text: "Подумай ещё",
          feedback: t("На неправильный ответ кот молчит. Что он должен сказать «иначе»?"),
        },
        {
          kind: "said",
          scenario: "wrong",
          sprite: "Кот",
          text: "Верно!",
          absent: true,
          feedback: t("Ответили 8, а кот сказал «Верно!». Кот хвалит только за 7."),
        },
      ],
    },
    {
      id: "g3-33-crossing",
      kind: "order",
      objective: "3.4.2.2",
      title: t("Переходим дорогу"),
      prompt: t("Расставь шаги по порядку."),
      steps: [
        { id: "come", label: t("Подойти к пешеходному переходу") },
        { id: "look", label: t("Посмотреть на светофор") },
        { id: "branch", label: t("Если горит зелёный — перейти дорогу, иначе подождать") },
      ],
      hint: t("Сначала нужно оказаться у перехода, потом узнать, какой свет, и только потом решать."),
    },
  ],
};
