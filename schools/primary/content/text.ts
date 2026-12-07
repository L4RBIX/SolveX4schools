import type { Localized } from "./types";

/**
 * Russian text. Kazakh is added per string, by a person who writes Kazakh,
 * as `{ ru, kk }`; until then the screen shows Russian.
 */
export const t = (ru: string): Localized => ({ ru });
