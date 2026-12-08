import { LIBRARY_COSTUMES as C, sprite } from "../../grader/build-project";
import { art, choice, emoji, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, cat } from "./scenes";

/**
 * 1 класс, КТП 41–42, 16.02.2027 — «Учимся программировать».
 *   1.4.3.1 выбирать Спрайт из библиотеки для фигуры персонажа
 *
 * The first time in the editor. The only skill asked for is the one in the
 * objective: open the sprite library and pick a character. The checks count
 * characters that are not the cat, so duplicating the cat does not count.
 */

const O = "1.4.3.1";
const run = [{ id: "run", steps: [{ op: "flag" as const }, { op: "frames" as const, count: 5 }] }];

const showPick = [
  { picture: art("ui-sprite"), text: t("Нажми эту кнопку внизу справа", "Оң жақ төмендегі осы түймені бас") },
  { picture: emoji("🐶"), text: t("Выбери героя", "Кейіпкерді таңда") },
  { picture: art("ui-check"), text: t("Нажми «Проверить»", "«Тексеру» түймесін бас") },
];

const F = {
  newOne: t("Нажми кнопку с котиком внизу справа и выбери нового героя — не кота.", "Оң жақ төмендегі мысық түймесін басып, жаңа кейіпкер таңда — мысық емес."),
  two: t("В команде должно быть два новых героя. Добавь ещё одного.", "Командада екі жаңа кейіпкер болуы керек. Тағы біреуін қос."),
};

const friend: ScratchTask = {
  id: "g1-41-friend",
  kind: "scratch",
  objective: O,
  title: t("Новый герой", "Жаңа кейіпкер"),
  prompt: t("Коту скучно одному. Добавь из библиотеки нового героя — любое животное.", "Мысыққа жалғыз қызықсыз. Кітапханадан жаңа кейіпкер қос — кез келген жануар."),
  showMe: showPick,
  starter: { sprites: [cat(-80, 0)] },
  reference: { sprites: [cat(-80, 0), sprite("Dog2", { x: 100, y: 0, costumes: [C.dog] })] },
  wrong: [
    { project: { sprites: [cat(-80, 0), sprite("Кот2", { x: 80, costumes: [C.cat] })] }, feedback: F.newOne.ru },
  ],
  scenarios: run,
  checks: [{ kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.newOne }],
};

const team: ScratchTask = {
  id: "g1-41-team",
  kind: "scratch",
  objective: O,
  title: t("Команда друзей", "Достар командасы"),
  prompt: t("Собери команду для сказки: кот и ещё два новых героя из библиотеки.", "Ертегіге команда жина: мысық және кітапханадан тағы екі жаңа кейіпкер."),
  showMe: showPick,
  starter: { sprites: [cat(-120, 0)] },
  reference: {
    sprites: [
      cat(-120, 0),
      sprite("Dog2", { x: 0, y: 0, costumes: [C.dog] }),
      sprite("Penguin 2", { x: 120, y: 0, costumes: [C.penguin] }),
    ],
  },
  wrong: [
    { project: { sprites: [cat(-120, 0)] }, feedback: F.newOne.ru },
    { project: { sprites: [cat(-120, 0), sprite("Dog2", { x: 60, costumes: [C.dog] })] }, feedback: F.two.ru },
  ],
  scenarios: run,
  checks: [
    { kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.newOne },
    { kind: "spriteCount", scenario: "run", min: 2, excludeCostumes: CAT_COSTUMES, feedback: F.two },
  ],
};

export const g1_41: PrimaryLesson = {
  id: "g1-41",
  grade: 1,
  ktp: [41, 42],
  date: "2027-02-16",
  title: t("Выбираем героя", "Кейіпкер таңдаймыз"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g1-41-learn",
      O,
      t("Спрайт — это герой", "Спрайт — бұл кейіпкер"),
      [
        t("В Scratch герой называется спрайт. Кот — тоже спрайт.", "Scratch-та кейіпкерді спрайт деп атайды. Мысық та — спрайт."),
        t("Новых героев берут из библиотеки. Её открывает кнопка с котиком внизу справа.", "Жаңа кейіпкерлерді кітапханадан алады. Оны оң жақ төмендегі мысық түймесі ашады."),
        t("В библиотеке есть животные, люди, сказочные герои и предметы. Выбирай того, кто нужен твоей истории.", "Кітапханада жануарлар, адамдар, ертегі кейіпкерлері және заттар бар. Өз әңгімеңе керегін таңда."),
      ],
      { pictures: [{ picture: art("ui-sprite"), caption: t("Выбрать спрайт", "Спрайт таңдау") }] },
    ),
    choice(
      "g1-41-name",
      O,
      t("Как зовут героя?", "Кейіпкер қалай аталады?"),
      t("Как в Scratch называется герой, например кот?", "Scratch-та кейіпкер, мысалы мысық, қалай аталады?"),
      [
        ["sprite", t("Спрайт", "Спрайт")],
        ["stage", t("Сцена", "Сахна")],
        ["block", t("Блок", "Блок")],
      ],
      "sprite",
      t("Вспомни, как называлась кнопка с котиком: «Выбрать …»", "Мысық түймесі қалай аталды: «… таңдау»"),
      {
        showMe: [
          { picture: emoji("🐱"), text: t("Кот", "Мысық") },
          { picture: emoji("🐶"), text: t("Собака", "Ит") },
          { picture: emoji("🦋"), text: t("Бабочка", "Көбелек") },
        ],
      },
    ),
    choice(
      "g1-41-button",
      O,
      t("Какая кнопка?", "Қай түйме?"),
      t("Какая кнопка открывает библиотеку героев?", "Кейіпкерлер кітапханасын қай түйме ашады?"),
      [
        ["flag", t("Флажок", "Жалауша"), art("ui-flag")],
        ["sprite", t("Котик", "Мысық"), art("ui-sprite")],
        ["backdrop", t("Картинка", "Сурет"), art("ui-backdrop")],
      ],
      "sprite",
      t("Герои — это спрайты. На кнопке нарисован герой.", "Кейіпкерлер — спрайттар. Түймеде кейіпкер салынған."),
    ),
    friend,
    team,
  ],
};
