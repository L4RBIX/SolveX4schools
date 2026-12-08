import { LIBRARY_COSTUMES as C, sayFor, sprite, whenFlag } from "../../grader/build-project";
import { art, choice, emoji, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { CAT_COSTUMES, cat, seconds } from "./scenes";

/**
 * 2 класс, КТП 41–42, 07.02.2027 — «Программирование».
 *   2.4.3.2 создавать, сохранять и открывать проект в среде программирования Scratch
 *
 * On the platform a project saves itself; saving to and opening from the
 * computer are the two buttons under every Scratch task (an .sb3 file, the
 * same one desktop Scratch's File menu writes). Opening a file is practised in
 * class, so the СОР descriptor for it is the teacher's mark. What the
 * platform checks is "create": a backdrop, a character and a script.
 */

const O = "2.4.3.2";
const WHITE = ["backdrop1", "фон1", "фон 1"];

const F = {
  backdrop: t("Выбери фон для своего проекта.", "Жобаңа фон таңда."),
  hero: t("Добавь героя из библиотеки — не кота.", "Кітапханадан кейіпкер қос — мысық емес."),
  talk: t("Пусть кто-нибудь в проекте что-нибудь скажет, когда нажмут флажок.", "Жалауша басылғанда жобадағы біреу бірдеңе айтсын."),
};

const own: ScratchTask = {
  id: "g2-41-own",
  kind: "scratch",
  objective: O,
  title: t("Мой первый проект", "Менің алғашқы жобам"),
  prompt: t(
    "Создай свой проект: выбери фон, добавь нового героя и сделай так, чтобы при нажатии на флажок он что-нибудь сказал.",
    "Өз жобаңды құр: фон таңда, жаңа кейіпкер қос және жалауша басылғанда ол бірдеңе айтатындай ет.",
  ),
  showMe: [
    { picture: art("ui-backdrop"), text: t("Фон", "Фон") },
    { picture: art("ui-sprite"), text: t("Герой", "Кейіпкер") },
    { picture: emoji("💬"), text: t("Говорит", "Сөйлейді") },
  ],
  starter: { sprites: [cat(-120, -60)] },
  reference: {
    backdrops: [C.woods],
    sprites: [cat(-120, -60), sprite("Penguin 2", { x: 100, y: -60, costumes: [C.penguin] }, [[whenFlag(), sayFor("Привет! Я пингвин.", 2)]])],
  },
  wrong: [
    { project: { sprites: [cat(-120, -60), sprite("Penguin 2", { x: 100, costumes: [C.penguin] }, [[whenFlag(), sayFor("Привет!", 2)]])] }, feedback: F.backdrop.ru },
    { project: { backdrops: [C.woods], sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2)]])] }, feedback: F.hero.ru },
    { project: { backdrops: [C.woods], sprites: [cat(-120, -60), sprite("Penguin 2", { x: 100, costumes: [C.penguin] })] }, feedback: F.talk.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(3) }] }],
  checks: [
    { kind: "backdrop", scenario: "run", name: WHITE, not: true, feedback: F.backdrop },
    { kind: "spriteCount", scenario: "run", min: 1, excludeCostumes: CAT_COSTUMES, feedback: F.hero },
    { kind: "said", scenario: "run", text: [], match: "any", feedback: F.talk },
  ],
};

export const g2_41: PrimaryLesson = {
  id: "g2-41",
  grade: 2,
  ktp: [41, 42],
  date: "2027-02-07",
  icon: "💾",
  title: t("Создаём и сохраняем проект", "Жоба құрып, сақтаймыз"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g2-41-learn",
      O,
      t("Проект: создать, сохранить, открыть", "Жоба: құру, сақтау, ашу"),
      [
        t("Проект в Scratch — это всё вместе: сцена, фон, герои и их программы.", "Scratch-тағы жоба — бәрі бірге: сахна, фон, кейіпкерлер және олардың бағдарламалары."),
        t("Создать: открываем Scratch, выбираем фон и героев, собираем программы. На нашей платформе проект сохраняется сам.", "Құру: Scratch-ты ашып, фон мен кейіпкерлерді таңдап, бағдарламаларды құрастырамыз. Біздің платформада жоба өзі сақталады."),
        t("Сохранить на компьютер: кнопка «💾 Сохранить на компьютер» под заданием. Появится файл проекта с окончанием .sb3.", "Компьютерге сақтау: тапсырманың астындағы «💾 Компьютерге сақтау» түймесі. Соңы .sb3 болатын жоба файлы пайда болады."),
        t("Открыть: кнопка «📂 Открыть с компьютера» и выбрать этот файл. В Scratch на компьютере то же самое делает меню «Файл».", "Ашу: «📂 Компьютерден ашу» түймесін басып, сол файлды таңдау. Компьютердегі Scratch-та мұны «Файл» мәзірі істейді."),
      ],
      { pictures: [{ picture: emoji("📁"), caption: t("Файл", "Файл") }, { picture: emoji("💾"), caption: t("Сохранить", "Сақтау") }, { picture: emoji("📂"), caption: t("Открыть", "Ашу") }] },
    ),
    choice(
      "g2-41-menu",
      O,
      t("Где сохранить?", "Қайда сақтау керек?"),
      t("В Scratch на компьютере: в каком меню есть команда «Сохранить на своём компьютере»?", "Компьютердегі Scratch-та: қай мәзірде «Компьютерге сақтау» командасы бар?"),
      [
        ["file", t("Файл", "Файл"), emoji("📁")],
        ["edit", t("Редактировать", "Өңдеу"), emoji("✏️")],
        ["help", t("Обучалки", "Оқулықтар"), emoji("🎓")],
      ],
      "file",
      t("Это меню отвечает за весь проект целиком: создать, открыть, сохранить.", "Бұл мәзір бүкіл жобаға жауап береді: жасау, ашу, сақтау."),
    ),
    choice(
      "g2-41-open",
      O,
      t("Как открыть?", "Қалай ашу керек?"),
      t("Вчера ты сохранил проект на компьютер. Как открыть его сегодня?", "Кеше жобаңды компьютерге сақтадың. Оны бүгін қалай ашуға болады?"),
      [
        ["load", t("«📂 Открыть с компьютера» и выбрать файл", "«📂 Компьютерден ашу» және файлды таңдау"), emoji("📂")],
        ["new", t("Начать новый проект", "Жаңа жоба бастау"), emoji("🆕")],
        ["flag", t("Нажать зелёный флажок", "Жасыл жалаушаны басу"), emoji("🟢")],
      ],
      "load",
      t("Новый проект будет пустым. А нам нужен сохранённый файл.", "Жаңа жоба бос болады. Ал бізге сақталған файл керек."),
    ),
    order(
      "g2-41-steps",
      O,
      t("От идеи до файла", "Идеядан файлға дейін"),
      t("Расставь шаги работы над проектом по порядку.", "Жобамен жұмыс қадамдарын ретімен қой."),
      [
        ["idea", t("Придумать, что будет в проекте", "Жобада не болатынын ойлап табу"), emoji("💡")],
        ["make", t("Выбрать фон и героев", "Фон мен кейіпкерлерді таңдау"), emoji("🎭")],
        ["code", t("Собрать программы", "Бағдарламаларды құрастыру"), emoji("🧩")],
        ["test", t("Нажать флажок и проверить", "Жалаушаны басып, тексеру"), emoji("🟢")],
        ["save", t("Сохранить проект", "Жобаны сақтау"), emoji("💾")],
      ],
      t("Что нужно сделать раньше: проверить проект или сохранить его готовым?", "Не бұрын істеу керек: жобаны тексеру ме, әлде дайынын сақтау ма?"),
    ),
    own,
  ],
};
