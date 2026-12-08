import { move, sayFor, turnLeft, whenFlag, type Block } from "../../grader/build-project";
import { choice, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, gift, keepName, seconds, star } from "./scenes";

/**
 * 2 класс, КТП 45–46, 23.02.2027 — «Тестирование».
 *   2.4.4.1 проверять алгоритм при изменении условия и вносить исправления для получения результата
 *
 * Each task starts from a program that WAS right, then the condition changes
 * (the gift moved, the star went up). The child runs it, sees where it stops
 * being right, and changes only what the new condition needs.
 */

const O = "2.4.4.1";
const FOUND = ["Нашёл!", "Таптым!"];

const F = {
  moved: t("Подарок теперь дальше — на x: 170. Нажми флажок: где остановился кот? Измени число шагов.", "Сыйлық енді алысырақ — x: 170-те. Жалаушаны бас: мысық қайда тоқтады? Қадам санын өзгерт."),
  far: t("Кот проскочил подарок. Число шагов слишком большое.", "Мысық сыйлықтан өтіп кетті. Қадам саны тым көп."),
  said: t("У подарка кот, как и раньше, говорит «Нашёл!».", "Сыйлықтың жанында мысық бұрынғыдай «Таптым!» дейді."),
  up: t("Звезда теперь не справа, а наверху. Кот должен повернуть вверх перед тем, как идти.", "Жұлдыз енді оң жақта емес, жоғарыда. Мысық жүрер алдында жоғары бұрылуы керек."),
  upFar: t("Кот повернул, но остановился не у звезды. До неё 150 шагов.", "Мысық бұрылды, бірақ жұлдыздың жанында тоқтамады. Оған дейін 150 қадам."),
};

const giftScene = (script: Block[]) => ({ sprites: [cat(-150, -60, [[whenFlag(), ...script]]), gift(170, -70)] });

const moved: ScratchTask = {
  id: "g2-45-moved",
  kind: "scratch",
  objective: O,
  title: t("Подарок переложили", "Сыйлықты басқа жерге қойды"),
  prompt: t(
    "Вчера программа работала: подарок лежал на x: 100, кот шёл 250 шагов и говорил «Нашёл!». Сегодня подарок переложили на x: 170. Проверь программу и исправь её.",
    "Кеше бағдарлама жұмыс істеді: сыйлық x: 100-де жатты, мысық 250 қадам жүріп, «Таптым!» деді. Бүгін сыйлықты x: 170-ке қойды. Бағдарламаны тексеріп, түзет.",
  ),
  starter: giftScene([move(250), sayFor("Нашёл!", 2)]),
  reference: giftScene([move(320), sayFor("Нашёл!", 2)]),
  wrong: [
    { project: giftScene([move(400), sayFor("Нашёл!", 2)]), feedback: F.far.ru },
    { project: giftScene([move(320)]), feedback: F.said.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 145 }, feedback: F.moved },
    { kind: "position", scenario: "run", sprite: "Кот", x: { max: 195 }, feedback: F.far },
    { kind: "said", scenario: "run", sprite: "Кот", text: FOUND, where: { x: { min: 145 } }, feedback: F.said },
  ],
};

const upScene = (script: Block[]) => ({ sprites: [cat(-100, -100, [[whenFlag(), ...script]]), star(-100, 50)] });

const turned: ScratchTask = {
  id: "g2-45-up",
  kind: "scratch",
  objective: O,
  title: t("Звезда наверху", "Жұлдыз жоғарыда"),
  prompt: t(
    "Программа вела кота к звезде направо. Но звезду повесили наверх, прямо над котом, на 150 шагов выше. Исправь алгоритм под новое условие.",
    "Бағдарлама мысықты оң жақтағы жұлдызға апаратын. Бірақ жұлдызды жоғарыға, тура мысықтың үстіне, 150 қадам жоғары ілді. Алгоритмді жаңа шартқа сай түзет.",
  ),
  starter: upScene([move(150)]),
  reference: upScene([turnLeft(90), move(150)]),
  wrong: [{ project: upScene([turnLeft(90), move(60)]), feedback: F.upFar.ru }],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(1) }] }],
  checks: [
    keepName("Кот"),
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: -115, max: -85 }, feedback: F.up },
    { kind: "position", scenario: "run", sprite: "Кот", y: { min: 35, max: 65 }, feedback: F.upFar },
  ],
};

export const g2_45: PrimaryLesson = {
  id: "g2-45",
  grade: 2,
  ktp: [45, 46],
  date: "2027-02-23",
  icon: "🔧",
  title: t("Условие изменилось — проверяем", "Шарт өзгерді — тексереміз"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g2-45-learn",
      O,
      t("Когда условие меняется", "Шарт өзгергенде"),
      [
        t("Программа была правильной для одного условия. Условие поменялось — и она может перестать работать.", "Бағдарлама бір шарт үшін дұрыс болды. Шарт өзгерді — ол жұмыс істеуін тоқтатуы мүмкін."),
        t("Проверяем так: запускаем, смотрим, где результат расходится с новым условием, и меняем только то, что нужно.", "Былай тексереміз: іске қосамыз, нәтиже жаңа шарттан қай жерде алшақтайтынын көреміз және тек керегін өзгертеміз."),
        t("После исправления — снова запускаем. Проверка без запуска — не проверка.", "Түзеткеннен кейін қайта іске қосамыз. Іске қоспай тексеру — тексеру емес."),
      ],
    ),
    choice(
      "g2-45-what",
      O,
      t("Что поменять?", "Нені өзгерту керек?"),
      t("Кот шёл 100 шагов до яблока. Яблоко отодвинули ещё на 50 шагов дальше. Что исправить?", "Мысық алмаға дейін 100 қадам жүрді. Алманы тағы 50 қадам алысқа жылжытты. Нені түзету керек?"),
      [
        ["150", t("Поставить 150 шагов", "150 қадам қою")],
        ["50", t("Поставить 50 шагов", "50 қадам қою")],
        ["turn", t("Добавить поворот", "Бұрылыс қосу")],
      ],
      "150",
      t("Было 100, добавили ещё 50. Сколько стало?", "100 болды, тағы 50 қосылды. Қанша болды?"),
      { code: t("когда щёлкнут по зелёному флагу\nидти (100) шагов") },
    ),
    moved,
    turned,
  ],
};
