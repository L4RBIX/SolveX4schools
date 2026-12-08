import {
  LIBRARY_COSTUMES as C, changeX, changeY, sayFor, sprite, whenFlag, whenKey, type Block, type SpriteSpec,
} from "../../grader/build-project";
import { choice, learn } from "../dsl";
import type { PrimaryLesson, ScratchTask } from "../types";
import { t } from "../text";
import { cat, keepName, seconds } from "./scenes";

/**
 * 3 класс, КТП 35–36, 19.01.2027 — «Программирование в Scratch: сценарий с ветвлением».
 *   3.4.3.1 создавать персонажа в среде программирования Scratch
 *   3.4.3.2 организовать управление спрайтом с клавиатуры в среде программирования Scratch
 *
 * "Create a character" is the whole of it: take a hero from the library, give
 * it a name, a size and a place, and a line of its own. Keyboard control is
 * graded by pressing the keys in the headless stage, so "when key pressed"
 * hats and a forever loop with "key pressed?" both pass.
 */

const O1 = "3.4.3.1";
const O2 = "3.4.3.2";

const F = {
  name: t("Добавь пингвина из библиотеки и назови спрайт «Пингвин» (поле «Спрайт» под сценой).", "Кітапханадан пингвин қос та, спрайтты «Пингвин» деп ата (сахна астындағы «Спрайт» өрісі)."),
  size: t("Размер пингвина — 70. Его меняют в поле «Размер» под сценой.", "Пингвиннің өлшемі — 70. Оны сахна астындағы «Өлшем» өрісінде өзгертеді."),
  place: t("Поставь пингвина в точку x: 0, y: -50.", "Пингвинді x: 0, y: -50 нүктесіне қой."),
  talk: t("По флажку пингвин говорит, кто он. Например: «Привет, я Пингвин!».", "Жалауша басылғанда пингвин өзінің кім екенін айтады. Мысалы: «Сәлем, мен Пингвинмін!»."),
  right: t("Нажали стрелку вправо, а кот стоит. Добавь «когда клавиша [стрелка вправо] нажата» и «изменить x на 10».", "Оң жақ көрсеткіні басты, ал мысық тұр. «[нұсқары оңға] пернесі басылғанда» мен «x мәнін 10-ға өзгерту» блоктарын қос."),
  left: t("Влево кот не ходит. Для стрелки влево x меняется на минус: «изменить x на -10».", "Мысық солға жүрмейді. Сол жақ көрсеткі үшін x минусқа өзгереді: «x мәнін -10-ға өзгерту»."),
  wrongWay: t("Кот идёт не в ту сторону. Вправо — x больше, влево — x меньше.", "Мысық басқа жаққа жүреді. Оңға — x үлкейеді, солға — x кішірейеді."),
  up: t("Стрелка вверх должна поднимать кота: «изменить y на 10».", "Жоғары көрсеткі мысықты көтеруі керек: «y-ті 10-ға өзгерту»."),
  down: t("Стрелка вниз должна опускать кота: «изменить y на -10».", "Төмен көрсеткі мысықты түсіруі керек: «y-ті -10-ға өзгерту»."),
};

const penguin = (props: Partial<SpriteSpec>, name = "Пингвин", script: Block[] = [sayFor("Привет, я Пингвин!", 2)]) =>
  sprite(name, { x: 0, y: -50, size: 70, costumes: [C.penguin], ...props }, script.length ? [[whenFlag(), ...script]] : []);

const hero: ScratchTask = {
  id: "g3-35-hero",
  kind: "scratch",
  objective: O1,
  title: t("Новый персонаж", "Жаңа кейіпкер"),
  prompt: t(
    "Создай персонажа: добавь из библиотеки пингвина, назови спрайт «Пингвин», поставь размер 70 и место x: 0, y: -50. По флажку пингвин представляется.",
    "Кейіпкер құр: кітапханадан пингвин қос, спрайтты «Пингвин» деп ата, өлшемін 70, орнын x: 0, y: -50 қой. Жалауша басылғанда пингвин өзін таныстырады.",
  ),
  starter: { backdrops: [C.blueSky], sprites: [cat(-150, -60)] },
  reference: { backdrops: [C.blueSky], sprites: [cat(-150, -60), penguin({})] },
  wrong: [
    { project: { backdrops: [C.blueSky], sprites: [cat(-150, -60), penguin({}, "Penguin 2")] }, feedback: F.name.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-150, -60), penguin({ size: 100 })] }, feedback: F.size.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-150, -60), penguin({ x: 120, y: 40 })] }, feedback: F.place.ru },
    { project: { backdrops: [C.blueSky], sprites: [cat(-150, -60), penguin({}, "Пингвин", [])] }, feedback: F.talk.ru },
  ],
  aliases: { Пингвин: [] },
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: seconds(1) }] }],
  checks: [
    { kind: "spriteExists", sprite: "Пингвин", feedback: F.name },
    { kind: "position", scenario: "run", sprite: "Пингвин", size: { min: 65, max: 75 }, feedback: F.size },
    { kind: "position", scenario: "run", sprite: "Пингвин", x: { min: -10, max: 10 }, y: { min: -60, max: -40 }, feedback: F.place },
    { kind: "said", scenario: "run", sprite: "Пингвин", text: [], match: "any", feedback: F.talk },
  ],
};

const press = (key: string, id: string) => ({
  id,
  steps: [{ op: "flag" as const }, { op: "frames" as const, count: 3 }, { op: "keyDown" as const, key }, { op: "frames" as const, count: 30 }, { op: "keyUp" as const, key }, { op: "frames" as const, count: 3 }],
});

const arrows = (scripts: Block[][]) => ({ sprites: [cat(0, 0, scripts)] });

const keys: ScratchTask = {
  id: "g3-35-keys",
  kind: "scratch",
  objective: O2,
  title: t("Кот на стрелках", "Көрсеткідегі мысық"),
  prompt: t(
    "Сделай так, чтобы котом можно было управлять стрелками: вправо, влево, вверх и вниз.",
    "Мысықты көрсеткілермен басқаруға болатындай ет: оңға, солға, жоғары және төмен.",
  ),
  starter: arrows([]),
  reference: arrows([
    [whenKey("right arrow"), changeX(10)],
    [whenKey("left arrow"), changeX(-10)],
    [whenKey("up arrow"), changeY(10)],
    [whenKey("down arrow"), changeY(-10)],
  ]),
  wrong: [
    { project: arrows([[whenKey("right arrow"), changeX(10)]]), feedback: F.left.ru },
    { project: arrows([[whenKey("right arrow"), changeX(-10)], [whenKey("left arrow"), changeX(10)]]), feedback: F.wrongWay.ru },
    { project: arrows([[whenKey("right arrow"), changeX(10)], [whenKey("left arrow"), changeX(-10)], [whenKey("up arrow"), changeY(10)]]), feedback: F.down.ru },
  ],
  scenarios: [press("right arrow", "right"), press("left arrow", "left"), press("up arrow", "up"), press("down arrow", "down")],
  checks: [
    keepName("Кот"),
    { kind: "usesBlock", opcode: ["event_whenkeypressed", "sensing_keypressed"], sprite: "Кот", feedback: F.right },
    { kind: "moved", scenario: "right", sprite: "Кот", dx: { min: 1 }, feedback: F.wrongWay },
    { kind: "moved", scenario: "left", sprite: "Кот", dx: { max: -1 }, feedback: F.left },
    { kind: "moved", scenario: "up", sprite: "Кот", dy: { min: 1 }, feedback: F.up },
    { kind: "moved", scenario: "down", sprite: "Кот", dy: { max: -1 }, feedback: F.down },
  ],
};

export const g3_35: PrimaryLesson = {
  id: "g3-35",
  grade: 3,
  ktp: [35, 36],
  date: "2027-01-19",
  icon: "🎮",
  title: t("Свой персонаж и управление с клавиатуры", "Өз кейіпкерің және пернетақтамен басқару"),
  objectives: [O1, O2],
  status: "published",
  tasks: [
    learn(
      "g3-35-learn",
      O1,
      t("Персонаж и клавиши", "Кейіпкер және пернелер"),
      [
        t("Персонаж в Scratch — это спрайт. У него есть имя, костюмы, размер, место на сцене и свои программы.", "Scratch-тағы кейіпкер — спрайт. Оның аты, костюмдері, өлшемі, сахнадағы орны және өз бағдарламалары бар."),
        t("Создать персонажа: выбрать его в библиотеке или нарисовать, дать имя, поставить размер и место (поля под сценой).", "Кейіпкер құру: оны кітапханадан таңдау немесе салу, ат беру, өлшемі мен орнын қою (сахна астындағы өрістер)."),
        t("Управлять с клавиатуры: блок «когда клавиша [ ] нажата» из «Событий». Под ним — что делать: «изменить x на 10» — шаг вправо.", "Пернетақтамен басқару: «Оқиғалар» ішіндегі «[ ] пернесі басылғанда» блогы. Оның астына — не істеу керегі: «x мәнін 10-ға өзгерту» — оңға бір қадам."),
      ],
      { code: t("когда клавиша [стрелка вправо v] нажата\nизменить x на (10)\n\nкогда клавиша [стрелка влево v] нажата\nизменить x на (-10)") },
    ),
    choice(
      "g3-35-hat",
      O2,
      t("Какой блок?", "Қай блок?"),
      t("Какой блок запускает программу, когда нажали клавишу?", "Перне басылғанда бағдарламаны қай блок іске қосады?"),
      [
        ["key", t("«когда клавиша [пробел] нажата»", "«[пробел] пернесі басылғанда»")],
        ["flag", t("«когда щёлкнут по зелёному флагу»", "«жасыл жалаушаны басқанда»")],
        ["move", t("«идти 10 шагов»", "«10 қадамға жылжу»")],
      ],
      "key",
      t("Программу запускает событие. Какое событие — нажатие клавиши?", "Бағдарламаны оқиға іске қосады. Қай оқиға — перне басу?"),
    ),
    hero,
    choice(
      "g3-35-predict",
      O2,
      t("Куда уйдёт кот?", "Мысық қайда кетеді?"),
      t("Кот стоит в x: 0. Стрелку вправо нажали 3 раза. Где кот?", "Мысық x: 0-де тұр. Оң жақ көрсеткіні 3 рет басты. Мысық қайда?"),
      [
        ["30", t("x: 30", "x: 30")],
        ["10", t("x: 10", "x: 10")],
        ["-30", t("x: -30", "x: -30")],
      ],
      "30",
      t("Каждое нажатие — плюс 10 к x. Сколько будет после трёх?", "Әр басу — x-ке қосу 10. Үшеуінен кейін қанша болады?"),
      { code: t("когда клавиша [стрелка вправо v] нажата\nизменить x на (10)") },
    ),
    keys,
  ],
};

