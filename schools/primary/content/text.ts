import type { Localized } from "./types";

/**
 * Russian, and Kazakh where written. Kazakh in this directory was written
 * with an AI model and has NOT been reviewed by a native-speaking teacher;
 * docs/primary/KAZAKH_REVIEW.md lists it for review before the pilot.
 */
export const t = (ru: string, kk?: string): Localized => (kk ? { ru, kk } : { ru });
