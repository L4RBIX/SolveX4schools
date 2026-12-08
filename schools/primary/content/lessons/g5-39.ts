import {
  changeSoundEffect, clearSoundEffects, forever, playSound, playSoundUntilDone, repeat, sayFor, setSoundEffect, wait, whenFlag,
  type Block,
} from "../../grader/build-project";
import { choice, learn, order } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, dog, keepName } from "./scenes";

/**
 * 5 класс, КТП 39–40, 02.02.2027 — «Проект по собственному сценарию».
 *   5.3.3.4 добавлять эффекты в звуковой файл в среде программирования Scratch
 *   5.4.3.2 создавать проект по собственному сценарию
 *   5.4.3.3 представлять созданный проект в среде программирования Scratch
 *
 * The grader has no speakers: it records every sound a sprite starts with the
 * pitch and pan in force at that moment, so "meow higher each time" is graded
 * by what would be heard, and a pan change cannot pass for a pitch change.
 *
 * Kazakh block names are the editor's own, odd ones included: pitch is
 * «лақтыру», pan «оң/сол қыздыру», "change" is spelt «өзерту». See
 * docs/primary/KAZAKH_REVIEW.md.
 */

const SOUND = "5.3.3.4";
const OWN = "5.4.3.2";
const SHOW = "5.4.3.3";

const LOOPS = ["control_repeat", "control_forever", "control_repeat_until"];
const PLAY = ["sound_play", "sound_playuntildone"];
const EFFECT = ["sound_changeeffectby", "sound_seteffectto"];

const F = {
  three: t("Кот должен мяукнуть 3 раза: «играть звук [Мяу] до конца».", "Мысық 3 рет мияулауы керек: «[Мяу] дыбысын ақталғанша ойна»."),
  loop: t("Три одинаковых мяуканья — это цикл: «повторить 3 раза», а внутри изменение эффекта и звук.", "Үш бірдей мияулау — бұл цикл: «3 рет қайталау», ішінде әсерді өзгерту және дыбыс."),
  higher: t("Каждое «Мяу» должно звучать выше прежнего: «изменить [высота тона] эффект на 20» внутри цикла, перед звуком.", "Әр «Мяу» алдыңғысынан жоғары естілуі керек: циклдің ішінде, дыбыстың алдында «[лақтыру] әсерін 20ге өзерту»."),
  two: t("В проекте должно быть хотя бы два персонажа.", "Жобада кемінде екі кейіпкер болуы керек."),
  talk: t("Персонажи должны поговорить: один что-то говорит, потом отвечает другой.", "Кейіпкерлер сөйлесуі керек: біреуі бірдеңе айтады, содан кейін екіншісі жауап береді."),
  algo: t("В сценарии нужен цикл: «повторить», «всегда» или «повторять, пока не».", "Сценарийде цикл керек: «қайталау», «әрқашан» немесе «болғанға дейін қайталау»."),
  sound: t("Добавь звук с эффектом: «изменить [высота тона] эффект на …» и «включить звук».", "Әсері бар дыбыс қос: «[лақтыру] әсерін …ге өзерту» және «дыбысын баста»."),
};

const meowing = (script: Block[]) => ({ sprites: [cat(0, -40, [[whenFlag(), ...script]])] });
const plays3 = (body: Block[]) => meowing([clearSoundEffects(), repeat(3, body)]);

const higher: ScratchTask = {
  id: "g5-39-meow",
  kind: "scratch",
  objective: SOUND,
  title: t("Всё выше и выше", "Жоғары да жоғары"),
  prompt: t(
    "Кот мяукает 3 раза, и каждый раз выше, чем раньше. Используй цикл и звуковой эффект «высота тона».",
    "Мысық 3 рет мияулайды, әр жолы алдыңғысынан жоғары. Цикл мен «лақтыру» дыбыс әсерін қолдан.",
  ),
  starter: meowing([playSoundUntilDone("Мяу")]),
  reference: plays3([changeSoundEffect("PITCH", 20), playSoundUntilDone("Мяу")]),
  also: [
    meowing([setSoundEffect("PITCH", 0), repeat(3, [playSound("Мяу"), wait(0.5), changeSoundEffect("PITCH", 50)])]),
  ],
  wrong: [
    { project: meowing([changeSoundEffect("PITCH", 20), playSoundUntilDone("Мяу")]), feedback: F.three.ru },
    {
      project: meowing([
        changeSoundEffect("PITCH", 20), playSoundUntilDone("Мяу"),
        changeSoundEffect("PITCH", 20), playSoundUntilDone("Мяу"),
        changeSoundEffect("PITCH", 20), playSoundUntilDone("Мяу"),
      ]),
      feedback: F.loop.ru,
    },
    { project: plays3([playSoundUntilDone("Мяу")]), feedback: F.higher.ru },
    { project: plays3([changeSoundEffect("PAN", 30), playSoundUntilDone("Мяу")]), feedback: F.higher.ru },
    { project: meowing([changeSoundEffect("PITCH", 20), repeat(3, [playSoundUntilDone("Мяу")])]), feedback: F.higher.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    keepName("Кот"),
    { kind: "sounds", scenario: "run", sprite: "Кот", min: 3, feedback: F.three },
    { kind: "blockInside", outer: LOOPS, inner: PLAY, sprite: "Кот", feedback: F.loop },
    { kind: "sounds", scenario: "run", sprite: "Кот", min: 3, rising: true, feedback: F.higher },
  ],
};

const scene = (catScript: Block[], dogScript: Block[]) => ({
  sprites: [cat(-120, -60, [[whenFlag(), ...catScript]]), dog(120, -60, [[whenFlag(), ...dogScript]])],
});

const ownStory: ScratchTask = {
  id: "g5-39-own",
  kind: "scratch",
  objective: OWN,
  title: t("Мой сценарий", "Менің сценарийім"),
  prompt: t(
    "Придумай свою короткую историю и собери её. Условия: хотя бы два персонажа, которые говорят по очереди; хотя бы один цикл; хотя бы один звук с эффектом. Остальное — как хочешь.",
    "Өз қысқа әңгімеңді ойлап тауып, құрастыр. Шарттар: кезекпен сөйлейтін кемінде екі кейіпкер; кемінде бір цикл; кемінде бір әсері бар дыбыс. Қалғаны — өз еркің.",
  ),
  starter: scene([], []),
  reference: scene(
    [sayFor("Привет! Ты кто?", 2), wait(2), sayFor("Какой громкий!", 2)],
    [wait(2), changeSoundEffect("PITCH", -40), repeat(2, [playSoundUntilDone("Гав"), wait(0.3)]), sayFor("Я Шарик!", 2)],
  ),
  also: [
    {
      sprites: [
        cat(-120, -60, [[whenFlag(), sayFor("Сәлем!", 2)]]),
        dog(120, -60, [[whenFlag(), wait(2), setSoundEffect("PAN", 100), sayFor("Гав!", 1), forever([playSoundUntilDone("Гав"), wait(1)])]]),
      ],
    },
  ],
  wrong: [
    { project: { sprites: [cat(-120, -60, [[whenFlag(), sayFor("Привет!", 2), changeSoundEffect("PITCH", 30), repeat(2, [playSoundUntilDone("Мяу")])]])] }, feedback: F.two.ru },
    { project: scene([sayFor("Привет!", 2), changeSoundEffect("PITCH", 30), repeat(2, [playSoundUntilDone("Мяу")])], []), feedback: F.talk.ru },
    { project: scene([sayFor("Привет!", 2)], [wait(2), changeSoundEffect("PITCH", 30), playSoundUntilDone("Гав"), sayFor("Гав!", 1)]), feedback: F.algo.ru },
    { project: scene([sayFor("Привет!", 2)], [wait(2), repeat(2, [playSoundUntilDone("Гав")]), sayFor("Гав!", 1)]), feedback: F.sound.ru },
  ],
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 200 }] }],
  checks: [
    { kind: "spriteCount", scenario: "run", min: 2, feedback: F.two },
    { kind: "dialogue", scenario: "run", lines: [{}, {}], feedback: F.talk },
    { kind: "usesBlock", opcode: LOOPS, feedback: F.algo },
    { kind: "usesBlock", opcode: EFFECT, feedback: F.sound },
    { kind: "sounds", scenario: "run", min: 1, feedback: F.sound },
  ],
};

export const g5_39: PrimaryLesson = {
  id: "g5-39",
  grade: 5,
  ktp: [39, 40],
  date: "2027-02-02",
  icon: "🎵",
  title: t("Звук и свой сценарий", "Дыбыс және өз сценарийің"),
  objectives: [SOUND, OWN, SHOW],
  status: "published",
  tasks: [
    learn(
      "g5-39-learn",
      SOUND,
      t("Эффекты звука", "Дыбыс әсерлері"),
      [
        t("У звука в Scratch два эффекта. «Высота тона»: больше — звук тоньше, меньше — ниже и басистее.", "Scratch-та дыбыстың екі әсері бар. «Лақтыру» (биіктік): көп болса — дыбыс жіңішке, аз болса — төмен, жуан."),
        t("«Звучание слева/справа»: -100 — звук только слева, 100 — только справа, 0 — посередине.", "«Оң/сол қыздыру»: -100 — дыбыс тек сол жақта, 100 — тек оң жақта, 0 — ортада."),
        t("«Изменить … эффект на …» прибавляет к нему, «установить эффект … в …» ставит число сразу. «Убрать звуковые эффекты» возвращает всё к 0.", "«… әсерін …ге өзерту» оған қосады, «…ге … әсерін беру» санды бірден қояды. «Дыбыс эффектерін жою» бәрін 0-ге қайтарады."),
      ],
      { code: t("когда щёлкнут по зелёному флагу\nубрать звуковые эффекты\nповторить (3) раз\n  изменить [высота тона v] эффект на (20)\n  играть звук [Мяу v] до конца\nконец") },
    ),
    higher,
    choice(
      "g5-39-pan",
      SOUND,
      t("Слева или справа", "Сол ма, оң ма"),
      t("Собака стоит слева. Как сделать, чтобы её «Гав» слышался из левой колонки?", "Ит сол жақта тұр. Оның «Гав»-ы сол жақ колонкадан естілуі үшін не істеу керек?"),
      [
        ["pan", t("Установить эффект «звучание слева/справа» в -100", "«Оң/сол қыздыру» әсерін -100ге беру")],
        ["pitch", t("Установить эффект «высота тона» в -100", "«Лақтыру» әсерін -100ге беру")],
        ["volume", t("Установить громкость 100%", "Дыбыс күштілігін 100% орнату")],
      ],
      "pan",
      t("Какой эффект отвечает за «откуда» звучит звук, а какой — за «как высоко»?", "Қай әсер дыбыстың «қайдан» шығатынына, қайсысы «қаншалықты жоғары» екеніне жауап береді?"),
    ),
    ownStory,
    order(
      "g5-39-present",
      SHOW,
      t("Как представить проект", "Жобаны қалай таныстыру керек"),
      t("Расставь шаги рассказа о своём проекте по порядку.", "Өз жобаң туралы әңгіменің қадамдарын ретімен қой."),
      [
        ["idea", t("Назвать проект и рассказать идею", "Жобаның атын айтып, идеясын айту")],
        ["run", t("Запустить проект и показать, что происходит", "Жобаны іске қосып, не болатынын көрсету")],
        ["code", t("Показать скрипты: где цикл, где ветвление, где звук", "Скрипттерді көрсету: қайда цикл, қайда тармақталу, қайда дыбыс")],
        ["next", t("Сказать, что получилось и что улучшить", "Не шыққанын және нені жақсартуға болатынын айту")],
      ],
      t("Слушателям сначала нужно понять, о чём проект, и только потом — как он устроен.", "Тыңдаушыларға алдымен жоба не туралы екенін, содан кейін ғана оның қалай құрылғанын түсіну керек."),
    ),
    choice(
      "g5-39-explain",
      SHOW,
      t("Объясни своими словами", "Өз сөзіңмен түсіндір"),
      t("Одноклассник спрашивает: «Почему собака гавкает два раза?» Какой ответ объясняет программу?", "Сыныптасың сұрайды: «Неге ит екі рет үреді?» Қай жауап бағдарламаны түсіндіреді?"),
      [
        ["loop", t("Звук лежит в «повторить 2 раза», поэтому играет дважды", "Дыбыс «2 рет қайталау» ішінде тұр, сондықтан екі рет ойнайды")],
        ["just", t("Так получилось само", "Өзі солай болды")],
        ["dog", t("Потому что это собака", "Себебі бұл ит")],
      ],
      "loop",
      t("Покажи блок, из-за которого это происходит.", "Мұның болуына себеп болған блокты көрсет."),
      { code: t("когда щёлкнут по зелёному флагу\nждать (2) секунд\nизменить [высота тона v] эффект на (-40)\nповторить (2) раз\n  играть звук [Гав v] до конца\n  ждать (0.3) секунд\nконец\nговорить [Я Шарик!] (2) секунд") },
    ),
  ],
};
