import { LIBRARY_COSTUMES as C, sprite } from "../../grader/build-project";
import { art, choice, emoji, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, cat } from "./scenes";

/**
 * 1 класс, КТП 43–44, 23.02.2027 — «Учимся программировать».
 *   1.4.3.2 выбирать фон из библиотеки для сцены
 */

const O = "1.4.3.2";
const run = [{ id: "run", steps: [{ op: "flag" as const }, { op: "frames" as const, count: 5 }] }];
/** The white backdrop a new project starts with: in our starters and in the editor's own. */
const WHITE = ["backdrop1", "фон1", "фон 1"];

const showPick = [
  { picture: art("ui-backdrop"), text: t("Нажми эту кнопку справа внизу", "Оң жақ төмендегі осы түймені бас") },
  { picture: emoji("🌲"), text: t("Выбери фон", "Фонды таңда") },
  { picture: art("ui-check"), text: t("Нажми «Проверить»", "«Тексеру» түймесін бас") },
];

const F = {
  white: t("Сцена пока белая. Нажми кнопку с картинкой справа внизу и выбери фон.", "Сахна әлі ақ. Оң жақ төмендегі сурет түймесін басып, фон таңда."),
  hero: t("Не забудь героя: добавь спрайт из библиотеки — не кота.", "Кейіпкерді ұмытпа: кітапханадан спрайт қос — мысық емес."),
};

/** Our builder shows the FIRST backdrop, so a reference lists the chosen one first. */
const scene: ScratchTask = {
  id: "g1-43-scene",
  kind: "scratch",
  objective: O,
  title: t("Где гуляет кот?", "Мысық қайда серуендейді?"),
  prompt: t("Кот стоит на белом листе. Выбери для сцены фон из библиотеки: лес, море, город — какой нравится.", "Мысық ақ парақта тұр. Кітапханадан сахнаға фон таңда: орман, теңіз, қала — қайсысы ұнайды."),
  showMe: showPick,
  starter: { sprites: [cat(0, -40)] },
  reference: { backdrops: [C.woods, C.backdrop], sprites: [cat(0, -40)] },
  wrong: [{ project: { backdrops: [C.backdrop, C.woods], sprites: [cat(0, -40)] }, feedback: F.white.ru }],
  scenarios: run,
  checks: [{ kind: "backdrop", scenario: "run", name: WHITE, not: true, feedback: F.white }],
};

const story: ScratchTask = {
  ...scene,
  id: "g1-43-story",
  title: t("Сцена для сказки", "Ертегіге арналған сахна"),
  prompt: t("Сделай сцену для сказки: выбери фон и добавь одного нового героя из библиотеки.", "Ертегіге сахна жаса: фон таңда және кітапханадан бір жаңа кейіпкер қос."),
  starter: { sprites: [cat(-100, -40)] },
  reference: {
    backdrops: [C.blueSky, C.backdrop],
    sprites: [cat(-100, -40), sprite("Penguin 2", { x: 100, y: -40, costumes: [C.penguin] })],
  },
  wrong: [
    { project: { sprites: [cat(-100, -40), sprite("Penguin 2", { x: 100, costumes: [C.penguin] })] }, feedback: F.white.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-100, -40)] }, feedback: F.hero.ru },
  ],
  checks: [
    { kind: "backdrop", scenario: "run", name: WHITE, not: true, feedback: F.white },
    { kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.hero },
  ],
};

export const g1_43: PrimaryLesson = {
  id: "g1-43",
  grade: 1,
  ktp: [43, 44],
  date: "2027-02-23",
  title: t("Выбираем фон", "Фон таңдаймыз"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g1-43-learn",
      O,
      t("Сцена и фон", "Сахна және фон"),
      [
        t("Сцена — это место, где играют герои. Картинка сцены называется фон.", "Сахна — кейіпкерлер ойнайтын жер. Сахнаның суреті фон деп аталады."),
        t("Фон стоит позади всех героев. Это может быть лес, море, город или космос.", "Фон барлық кейіпкерлердің артында тұрады. Ол орман, теңіз, қала немесе ғарыш болуы мүмкін."),
        t("Фон выбирают в библиотеке. Её открывает кнопка с картинкой справа внизу.", "Фонды кітапханадан таңдайды. Оны оң жақ төмендегі сурет түймесі ашады."),
      ],
      { pictures: [{ picture: art("ui-backdrop"), caption: t("Выбрать фон", "Фон таңдау") }] },
    ),
    choice(
      "g1-43-button",
      O,
      t("Какая кнопка?", "Қай түйме?"),
      t("Какая кнопка открывает библиотеку фонов?", "Фондар кітапханасын қай түйме ашады?"),
      [
        ["sprite", t("Котик", "Мысық"), art("ui-sprite")],
        ["backdrop", t("Картинка", "Сурет"), art("ui-backdrop")],
        ["flag", t("Флажок", "Жалауша"), art("ui-flag")],
      ],
      "backdrop",
      t("Посмотри на значки: на каком нарисован пейзаж, как на сцене?", "Белгілерге қара: қайсысында сахнадағыдай көрініс салынған?"),
    ),
    choice(
      "g1-43-where",
      O,
      t("Где фон?", "Фон қайда?"),
      t("Где находится фон?", "Фон қайда орналасқан?"),
      [
        ["behind", t("На сцене, позади всех героев", "Сахнада, барлық кейіпкерлердің артында"), emoji("🎭")],
        ["front", t("Впереди кота, закрывает его", "Мысықтың алдында, оны жабады"), emoji("🐱")],
        ["blocks", t("Среди блоков", "Блоктардың арасында"), emoji("🧩")],
      ],
      "behind",
      t("Если бы фон был впереди, мы бы не увидели героев.", "Егер фон алдында болса, біз кейіпкерлерді көрмес едік."),
    ),
    scene,
    story,
  ],
};
