import {
  LIBRARY_COSTUMES as C, answer, ask, changeX, forever, gt, ifElse, ifThen, keyPressed, say, sprite, whenFlag, whenKey, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice, match } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName } from "./scenes";

/**
 * 3 класс, КТП 43–44, 16.02.2027 — тренировка к СОР 1 по разделу «3.3А
 * Алгоритмы в Scratch». The KTP puts СОР1 in the same row as the first
 * robotics lesson, so the practice test is its own entry next to g3-43.
 * Practice, not the school's СОР: hints, retries, a review at the end.
 */

const F = {
  branch: t("Кот должен выбирать по ответу: возьми «если … то … иначе».", "Мысық жауапқа қарай таңдауы керек: «егер … онда … әйтпесе» блогын ал."),
  weekend: t("Ввели 6 — это суббота. Кот говорит «Выходной!». Проверь условие «ответ > 5».", "6 енгізді — бұл сенбі. Мысық «Демалыс!» дейді. «жауап > 5» шартын тексер."),
  study: t("Ввели 3 — это среда. Что кот говорит «иначе»? «Учимся!».", "3 енгізді — бұл сәрсенбі. Мысық «әйтпесе» не дейді? «Оқимыз!»."),
  name: t("Добавь собаку из библиотеки и назови спрайт «Шарик» в поле «Спрайт».", "Кітапханадан ит қосып, «Спрайт» өрісінде оны «Шарик» деп ата."),
  size: t("Размер Шарика — 60. Его меняют в поле «Размер» под сценой.", "Шариктің өлшемі — 60. Оны сахна астындағы «Өлшем» өрісінде өзгертеді."),
  right: t("Нажали стрелку вправо, а кот не пошёл вправо. Возьми «когда клавиша [стрелка вправо] нажата» и «изменить x на 10».", "Оң жақ көрсеткіні басты, ал мысық оңға жүрмеді. «[оң жақ көрсеткі] пернесі басылғанда» мен «x-ті 10-ға өзгерту» блоктарын ал."),
  left: t("Влево кот не ходит: для стрелки влево x меняется на -10.", "Мысық солға жүрмейді: сол жақ көрсеткі үшін x -10-ға өзгереді."),
  wait: t("Пока пробел не нажат, кот говорит «Жду…». Это часть «иначе».", "Бос орын басылмағанша мысық «Күтемін…» дейді. Бұл «әйтпесе» бөлігі."),
  jump: t("Пробел нажали, а кот не сказал «Прыг!». Проверять пробел нужно всё время — внутри «повторять всегда».", "Бос орынды басты, ал мысық «Секір!» демеді. Бос орынды үнемі — «әрқашан қайталау» ішінде тексеру керек."),
  idle: t("Кот говорит «Прыг!», хотя пробел не нажат. «Прыг!» — только после «то».", "Бос орын басылмаса да, мысық «Секір!» дейді. «Секір!» — тек «онда» сөзінен кейін."),
};

const day = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ask("Какой сегодня день недели (1–7)?"), ...script]])] });

const weekday: ScratchTask = {
  id: "g3-43-mock-day",
  kind: "scratch",
  objective: "3.4.2.3",
  title: t("Выходной или нет", "Демалыс па, жоқ па"),
  prompt: t(
    "Кот спрашивает номер дня недели. Если ответ больше 5 — говорит «Выходной!», иначе — «Учимся!».",
    "Мысық апта күнінің нөмірін сұрайды. Жауап 5-тен үлкен болса — «Демалыс!» дейді, әйтпесе — «Оқимыз!».",
  ),
  starter: day([]),
  reference: day([ifElse(gt(answer(), 5), [say("Выходной!")], [say("Учимся!")])]),
  wrong: [
    { project: day([say("Учимся!")]), feedback: F.branch.ru },
    { project: day([ifThen(gt(answer(), 5), [say("Выходной!")])]), feedback: F.study.ru },
  ],
  scenarios: [
    { id: "sat", answers: [6], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
    { id: "wed", answers: [3], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.branch },
    { kind: "said", scenario: "sat", sprite: "Кот", text: ["Выходной!", "Демалыс!"], feedback: F.weekend },
    { kind: "said", scenario: "wed", sprite: "Кот", text: ["Учимся!", "Оқимыз!"], feedback: F.study },
  ],
};

const sharik = (name: string, props: Partial<SpriteSpec> = {}) => sprite(name, { x: 100, y: -60, size: 60, costumes: [C.dog], ...props });

const hero: ScratchTask = {
  id: "g3-43-mock-hero",
  kind: "scratch",
  objective: "3.4.3.1",
  title: t("Персонаж Шарик", "Шарик кейіпкері"),
  prompt: t("Добавь из библиотеки собаку, назови спрайт «Шарик» и поставь размер 60.", "Кітапханадан ит қос, спрайтты «Шарик» деп ата және өлшемін 60 қой."),
  starter: { sprites: [cat(-120, -60)] },
  reference: { sprites: [cat(-120, -60), sharik("Шарик")] },
  wrong: [
    { project: { sprites: [cat(-120, -60), sharik("Dog2")] }, feedback: F.name.ru },
    { project: { sprites: [cat(-120, -60), sharik("Шарик", { size: 100 })] }, feedback: F.size.ru },
  ],
  aliases: { Шарик: [] },
  scenarios: [{ id: "run", steps: [{ op: "frames", count: 2 }] }],
  checks: [
    { kind: "spriteExists", sprite: "Шарик", feedback: F.name },
    { kind: "position", scenario: "run", sprite: "Шарик", size: { min: 55, max: 65 }, feedback: F.size },
  ],
};

const press = (key: string, id: string) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 3 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: 20 }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 3 }],
});
const drive = (scripts: Block[][]) => ({ sprites: [cat(0, -60, scripts)] });

const keys: ScratchTask = {
  id: "g3-43-mock-keys",
  kind: "scratch",
  objective: "3.4.3.2",
  title: t("Управление стрелками", "Көрсеткілермен басқару"),
  prompt: t("Стрелка вправо — кот идёт вправо, стрелка влево — влево.", "Оң жақ көрсеткі — мысық оңға жүреді, сол жақ көрсеткі — солға."),
  starter: drive([]),
  reference: drive([
    [whenKey("right arrow"), changeX(10)],
    [whenKey("left arrow"), changeX(-10)],
  ]),
  wrong: [{ project: drive([[whenKey("right arrow"), changeX(10)]]), feedback: F.left.ru }],
  scenarios: [press("right arrow", "right"), press("left arrow", "left")],
  checks: [
    keepName("Кот"),
    { kind: "moved", scenario: "right", sprite: "Кот", dx: { min: 1 }, feedback: F.right },
    { kind: "moved", scenario: "left", sprite: "Кот", dx: { max: -1 }, feedback: F.left },
  ],
};

const JUMP = ["Прыг!", "Секір!"];
const WAIT = ["Жду…", "Жду...", "Жду", "Күтемін…", "Күтемін...", "Күтемін"];
const listen = (script: Block[]) => ({ sprites: [cat(0, -60, [[whenFlag(), ...script]])] });

const scenario: ScratchTask = {
  id: "g3-43-mock-space",
  kind: "scratch",
  objective: "3.4.3.3",
  title: t("Ждёт или прыгает", "Күтеді ме, секіре ме"),
  prompt: t(
    "Сценарий: кот всё время проверяет пробел. Если пробел нажат — говорит «Прыг!», иначе — «Жду…».",
    "Сценарий: мысық үнемі бос орынды тексереді. Бос орын басылса — «Секір!» дейді, әйтпесе — «Күтемін…».",
  ),
  starter: listen([]),
  reference: listen([forever([ifElse(keyPressed("space"), [say("Прыг!")], [say("Жду…")])])]),
  wrong: [
    { project: listen([ifElse(keyPressed("space"), [say("Прыг!")], [say("Жду…")])]), feedback: F.jump.ru },
    { project: listen([forever([say("Прыг!")])]), feedback: F.wait.ru },
  ],
  scenarios: [
    { id: "idle", steps: [{ op: "flag" }, { op: "frames", count: 15 }] },
    { id: "press", steps: [{ op: "flag" }, { op: "frames", count: 10 }, { op: "keyDown", key: "space" }, { op: "frames", count: 10 }, { op: "keyUp", key: "space" }, { op: "frames", count: 3 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "said", scenario: "idle", sprite: "Кот", text: WAIT, feedback: F.wait },
    { kind: "said", scenario: "idle", sprite: "Кот", text: JUMP, absent: true, feedback: F.idle },
    { kind: "said", scenario: "press", sprite: "Кот", text: JUMP, feedback: F.jump },
  ],
};

export const g3_43_mock: PrimaryLesson = {
  id: "g3-43-mock",
  grade: 3,
  ktp: [43, 44],
  date: "2027-02-16",
  kind: "mock",
  icon: "📝",
  title: t("Тренировка к СОР 1: алгоритмы в Scratch", "1-БЖБ-ға дайындық: Scratch-тағы алгоритмдер"),
  objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1"],
  status: "published",
  prep: { for: "sor", number: 1, section: t("3.3А Алгоритмы в Scratch", "3.3А Scratch-тағы алгоритмдер") },
  tasks: [
    choice(
      "g3-43-mock-which",
      "3.4.2.1",
      t("Какая ветка?", "Қай тармақ?"),
      t("«Если на улице меньше 0 градусов, то надень шапку, иначе — кепку». Сегодня +5. Что выполнится?", "«Егер далада 0 градустан төмен болса, онда бөрік ки, әйтпесе — кепка». Бүгін +5. Не орындалады?"),
      [
        ["then", t("Надеть шапку", "Бөрік кию")],
        ["else", t("Надеть кепку", "Кепка кию")],
        ["both", t("И то, и другое", "Екеуі де")],
      ],
      "else",
      t("Условие — «меньше 0 градусов». +5 — это меньше 0?", "Шарт — «0 градустан төмен». +5 — 0-ден төмен бе?"),
    ),
    match(
      "g3-43-mock-life",
      "3.4.2.2",
      t("Условие и действие", "Шарт және әрекет"),
      t("Соедини условие с действием.", "Шартты әрекетпен сәйкестендір."),
      [
        ["bell", t("Если прозвенел звонок", "Егер қоңырау соғылса"), t("иди на урок", "сабаққа бар"), { emoji: "🔔" }],
        ["hungry", t("Если проголодался", "Егер қарның ашса"), t("поешь", "тамақ іш"), { emoji: "🍎" }],
        ["dirty", t("Если руки грязные", "Егер қолың лас болса"), t("вымой их", "оларды жу"), { emoji: "🧼" }],
      ],
      t("Что разумно сделать именно в этой ситуации?", "Дәл осы жағдайда не істеген дұрыс?"),
    ),
    weekday,
    hero,
    keys,
    scenario,
    choice(
      "g3-43-mock-predict",
      "3.4.4.1",
      t("Предскажи", "Болжа"),
      t("Ввели 5. Что скажет кот?", "5 енгізді. Мысық не дейді?"),
      [
        ["weekend", t("«Выходной!»", "«Демалыс!»")],
        ["study", t("«Учимся!»", "«Оқимыз!»")],
        ["none", t("Ничего", "Ештеңе")],
      ],
      "study",
      t("5 больше 5? Если нет — выполняется «иначе».", "5 саны 5-тен үлкен бе? Жоқ болса — «әйтпесе» орындалады."),
      {
        code: t(
          "если <(ответ) > [5]> , то\n  сказать [Выходной!]\nиначе\n  сказать [Учимся!]\nконец",
          "если <(ответ) > [5]> , то\n  сказать [Демалыс!]\nиначе\n  сказать [Оқимыз!]\nконец",
        ),
      },
    ),
  ],
};
