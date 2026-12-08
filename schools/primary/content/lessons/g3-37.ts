import {
  LIBRARY_COSTUMES as C, answer, ask, equals, forever, ifElse, ifThen, move, say, sayFor, stopAll, touching, whenFlag, type Block,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { apple, cat, keepName, seconds } from "./scenes";

/**
 * 3 класс, КТП 37–38, 26.01.2027 — «Программирование в Scratch: сценарий с ветвлением».
 *   3.4.3.3 разрабатывать сценарий для реализации алгоритма ветвления в среде программирования Scratch
 *
 * Two scenarios a child can tell apart by watching: a cat that walks until it
 * touches the apple (the condition is checked every step), and a guard that
 * lets in only the right password (the condition is the answer). Each is run
 * on both sides of its branch.
 */

const O = "3.4.3.3";
const YUM = ["Ням!", "Ням-ням!"];
const PASS = ["Проходи!", "Өт!", "Кір!"];
const STOP = ["Не пущу!", "Кіргізбеймін!", "Өтпейсің!"];

const F = {
  branch: t("Кот должен сам решать на каждом шаге. Возьми «если … то … иначе» и положи его внутрь «повторять всегда».", "Мысық әр қадамда өзі шешуі керек. «егер … онда … әйтпесе» блогын алып, «әрқашан қайталау» ішіне сал."),
  yum: t("Коснувшись яблока, кот говорит «Ням!». Проверь, что стоит после «то».", "Алмаға тигенде мысық «Ням!» дейді. «онда» сөзінен кейін не тұрғанын тексер."),
  early: t("Кот сказал «Ням!» ещё до яблока. Условие — «касается [Яблоко]?».", "Мысық алмаға жетпей «Ням!» деді. Шарт — «[Алма]-ға тиіп тұр ма?»."),
  stop: t("Кот прошёл мимо яблока. После «Ням!» останови программу: «стоп [все]».", "Мысық алманың жанынан өтіп кетті. «Ням!» деп болған соң бағдарламаны тоқтат: «тоқта [барлығы]»."),
  ifElse: t("Охраннику нужен выбор из двух: «если … то … иначе».", "Күзетшіге екі нұсқадан таңдау керек: «егер … онда … әйтпесе»."),
  yes: t("Ввели 2027, а охранник не сказал «Проходи!». Проверь условие: «ответ = 2027».", "2027 енгізді, ал күзетші «Өт!» демеді. Шартты тексер: «жауап = 2027»."),
  no: t("Ввели неверный пароль, а охранник молчит. Что он говорит «иначе»?", "Қате құпиясөз енгізді, ал күзетші үндемейді. Ол «әйтпесе» не дейді?"),
  leak: t("С неверным паролем охранник всё равно пускает. «Проходи!» — только после «то».", "Қате құпиясөзбен де күзетші кіргізеді. «Өт!» — тек «онда» сөзінен кейін."),
};

const walk = (script: Block[]) => ({ backdrops: [C.woods], sprites: [cat(-180, -60, [[whenFlag(), ...script]]), apple(100, -60)] });
const isApple = () => touching("Яблоко");

const hungry: ScratchTask = {
  id: "g3-37-apple",
  kind: "scratch",
  objective: O,
  title: t("Кот и яблоко", "Мысық және алма"),
  prompt: t(
    "Сценарий: кот идёт вправо по 5 шагов. На каждом шаге он проверяет: если касается яблока — говорит «Ням!» и всё останавливает, иначе — идёт дальше.",
    "Сценарий: мысық оңға 5 қадамнан жүреді. Әр қадамда тексереді: алмаға тиіп тұрса — «Ням!» деп, бәрін тоқтатады, әйтпесе — әрі қарай жүреді.",
  ),
  starter: walk([]),
  reference: walk([forever([ifElse(isApple(), [sayFor("Ням!", 1), stopAll()], [move(5)])])]),
  wrong: [
    { project: walk([move(230), sayFor("Ням!", 1)]), feedback: F.branch.ru },
    { project: walk([forever([ifElse(isApple(), [stopAll()], [move(5)])])]), feedback: F.yum.ru },
    { project: walk([forever([ifElse(isApple(), [move(5)], [say("Ням!"), move(5)])])]), feedback: F.early.ru },
    { project: walk([forever([ifThen(isApple(), [say("Ням!")]), move(5)])]), feedback: F.stop.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(5) }] }],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.branch },
    { kind: "said", scenario: "run", sprite: "Кот", text: YUM, feedback: F.yum },
    { kind: "said", scenario: "run", sprite: "Кот", text: YUM, where: { x: { max: -20 } }, absent: true, feedback: F.early },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: -20, max: 100 }, feedback: F.stop },
  ],
};

const gate = (script: Block[]) => ({
  sprites: [cat(0, -60, [[whenFlag(), ask("Пароль?"), ...script]])],
});
const right = () => equals(answer(), 2027);

const guard: ScratchTask = {
  id: "g3-37-guard",
  kind: "scratch",
  objective: O,
  title: t("Охранник", "Күзетші"),
  prompt: t(
    "Кот-охранник спрашивает «Пароль?». Если ответ 2027 — говорит «Проходи!», иначе — «Не пущу!».",
    "Күзетші мысық «Құпиясөз?» деп сұрайды. Жауап 2027 болса — «Өт!» дейді, әйтпесе — «Кіргізбеймін!».",
  ),
  starter: gate([]),
  reference: gate([ifElse(right(), [say("Проходи!")], [say("Не пущу!")])]),
  wrong: [
    { project: gate([say("Проходи!")]), feedback: F.ifElse.ru },
    { project: gate([ifElse(right(), [say("Не пущу!")], [say("Проходи!")])]), feedback: F.yes.ru },
    { project: gate([ifThen(right(), [say("Проходи!")])]), feedback: F.no.ru },
  ],
  scenarios: [
    { id: "right", answers: [2027], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
    { id: "wrong", answers: [1234], steps: [{ op: "flag" }, { op: "frames", count: 30 }] },
  ],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["control_if_else", "control_if"], sprite: "Кот", feedback: F.ifElse },
    { kind: "said", scenario: "right", sprite: "Кот", text: PASS, feedback: F.yes },
    { kind: "said", scenario: "wrong", sprite: "Кот", text: STOP, feedback: F.no },
    { kind: "said", scenario: "wrong", sprite: "Кот", text: PASS, absent: true, feedback: F.leak },
  ],
};

export const g3_37: PrimaryLesson = {
  id: "g3-37",
  grade: 3,
  ktp: [37, 38],
  date: "2027-01-26",
  icon: "🔀",
  title: t("Сценарий с ветвлением", "Тармақталуы бар сценарий"),
  objectives: [O],
  status: "published",
  tasks: [
    learn(
      "g3-37-learn",
      O,
      t("Сценарий, который решает сам", "Өзі шешетін сценарий"),
      [
        t("Сценарий — это план: что происходит в проекте и в каком порядке.", "Сценарий — жоспар: жобада не болатыны және қандай ретпен."),
        t("В сценарии с ветвлением есть развилка: «если условие верно — одно, иначе — другое».", "Тармақталуы бар сценарийде айырық бар: «шарт дұрыс болса — бірі, әйтпесе — екіншісі»."),
        t("Если условие нужно проверять всё время (коснулся? нажали?), ветвление кладут внутрь «повторять всегда».", "Шартты үнемі тексеру керек болса (тиді ме? басты ма?), тармақталуды «әрқашан қайталау» ішіне салады."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nповторять всегда\n  если <касается [Яблоко v]?> , то\n    говорить [Ням!] (1) секунд\n    стоп [все v]\n  иначе\n    идти (5) шагов\n  конец\nконец") },
    ),
    order(
      "g3-37-plan",
      O,
      t("План сценария", "Сценарий жоспары"),
      t("Расставь план сценария «Кот и яблоко» по порядку.", "«Мысық және алма» сценарийінің жоспарын ретімен қой."),
      [
        ["start", t("Нажали флажок", "Жалаушаны басты")],
        ["check", t("Кот проверяет: касается яблока?", "Мысық тексереді: алмаға тиді ме?")],
        ["no", t("Нет — делает шаг и снова проверяет", "Жоқ — бір қадам жасап, қайта тексереді")],
        ["yes", t("Да — говорит «Ням!» и останавливается", "Иә — «Ням!» деп, тоқтайды")],
      ],
      t("Сначала событие, потом проверка. Что бывает чаще — «нет» или «да»?", "Алдымен оқиға, содан кейін тексеру. Не жиі болады — «жоқ» па, әлде «иә» ма?"),
    ),
    hungry,
    choice(
      "g3-37-where",
      O,
      t("Где ветвление?", "Тармақталу қайда?"),
      t("Кот должен говорить «Ой!» каждый раз, когда касается края. Где поставить «если касается края, то»?", "Мысық шетке тиген сайын «Ой!» деуі керек. «егер шетке тисе, онда» блогын қайда қою керек?"),
      [
        ["forever", t("Внутрь «повторять всегда»", "«әрқашан қайталау» ішіне")],
        ["once", t("Один раз сразу после флажка", "Жалаушадан кейін бірден бір рет")],
        ["end", t("В самый конец программы", "Бағдарламаның ең соңына")],
      ],
      "forever",
      t("Один раз проверить — значит пропустить все следующие касания.", "Бір рет тексеру — келесі тиюлердің бәрін өткізіп алу деген сөз."),
    ),
    guard,
  ],
};
