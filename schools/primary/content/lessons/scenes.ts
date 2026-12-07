import {
  art,
  LIBRARY_COSTUMES as C,
  LIBRARY_SOUNDS as S,
  sprite,
  type Block,
  type SpriteSpec,
} from "../../grader/build-project";
import type { Check } from "../../grader/checks";
import { t } from "../text";

/**
 * Sprites and feedback shared by many lessons. Names are Russian because the
 * class works in the Russian editor; a child renaming «Кот» breaks the checks,
 * so every task that names a sprite starts with `keepName`.
 */

export const cat = (x = 0, y = 0, scripts: Block[][] = [], extra: Partial<SpriteSpec> = {}) =>
  sprite("Кот", { x, y, costumes: [C.cat], sounds: [S.meow], ...extra }, scripts);

export const apple = (x = 100, y = 0) => sprite("Яблоко", { x, y, costumes: [C.apple] });
export const star = (x = 150, y = 0) => sprite("Звезда", { x, y, costumes: [C.star] });
export const gift = (x = 130, y = -80) => sprite("Подарок", { x, y, costumes: [C.gift] });
export const dog = (x = 120, y = -40, scripts: Block[][] = []) =>
  sprite("Собака", { x, y, costumes: [C.dog], sounds: [S.bark], direction: -90, rotationStyle: "left-right" }, scripts);

/** The virtual robot: drives right at direction 90. */
export const robot = (x = -180, y = -60, scripts: Block[][] = [], extra: Partial<SpriteSpec> = {}) =>
  sprite("Робот", { x, y, costumes: [art("robot")], sounds: [S.beep], rotationStyle: "left-right", ...extra }, scripts);

export const wall = (x = 170, y = 0) => sprite("Стена", { x, y, costumes: [art("wall")] });
export const garage = (x = 150, y = -50) => sprite("Гараж", { x, y, costumes: [art("garage")] });
export const line = (colour: "red" | "green" | "blue" | "black" | "yellow", x: number, name: string) =>
  sprite(name, { x, y: 0, costumes: [art(`line-${colour}`)] });
export const pad = (colour: "red" | "green" | "blue" | "black" | "yellow", x: number, y: number, name: string) =>
  sprite(name, { x, y, costumes: [art(`pad-${colour}`)] });

/** Cat costume names, in a starter (costume1) and from the editor's library (Cat-a). */
export const CAT_COSTUMES = ["costume1", "costume2", "Cat-a", "Cat-b"];

export const keepName = (name: string): Check => ({
  kind: "spriteExists",
  sprite: name,
  feedback: t(
    `Не переименовывай спрайт «${name}» — верни ему имя «${name}».`,
    `«${name}» спрайтының атын өзгертпе — оған «${name}» деген атты қайтар.`,
  ),
});

/** One frame is 1/30 s of stage time. */
export const seconds = (s: number) => Math.round(s * 30);
