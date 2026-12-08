import type { Grade } from "./types";

/**
 * The third-term rows of the school's КТП, one per pair of lessons, copied
 * from the KTP files of International Steppe School (2026–2027) by
 * scripts/primary-ktp-extract.py. Only what the course needs: row numbers,
 * date, the label in the topic column (section, СОР/СОЧ, Повторение) and the
 * ЦО codes. The KTP's own spelling is kept, its slips included (grade 4
 * writes "3.3А" for its own section 4.3А).
 *
 * Terms 1, 2 and 4 are not part of the course and are not listed.
 */

export interface KtpRow {
  grade: Grade;
  ktp: [number, number];
  /** yyyy-mm-dd, as the KTP has it. */
  date: string;
  label: string;
  /** Empty when the KTP leaves the cell blank ("СОР2. Повторение"). */
  objectives: string[];
}

export const KTP_TERM3: readonly KtpRow[] = [
  { grade: 1, ktp: [33, 34], date: "2027-01-12", label: "Команды и алгоритмы", objectives: ["1.4.2.1"] },
  { grade: 1, ktp: [35, 36], date: "2027-01-19", label: "Основные устройства компьютера", objectives: ["1.2.1.1"] },
  { grade: 1, ktp: [37, 38], date: "2027-01-26", label: "", objectives: ["1.4.2.2"] },
  { grade: 1, ktp: [39, 40], date: "2027-02-02", label: "", objectives: ["1.4.2.3"] },
  { grade: 1, ktp: [41, 42], date: "2027-02-16", label: "Учимся программировать", objectives: ["1.4.3.1"] },
  { grade: 1, ktp: [43, 44], date: "2027-02-23", label: "", objectives: ["1.4.3.2"] },
  { grade: 1, ktp: [45, 46], date: "2027-03-02", label: "", objectives: ["1.4.3.3"] },
  { grade: 1, ktp: [47, 48], date: "2027-03-09", label: "Проверка результата", objectives: ["1.4.4.1"] },
  { grade: 1, ktp: [49, 50], date: "2027-03-16", label: "Повторение", objectives: ["1.4.2.1", "1.2.1.1", "1.4.2.2", "1.4.2.3", "1.4.3.1", "1.4.3.2", "1.4.3.3", "1.4.4.1"] },
  { grade: 2, ktp: [33, 34], date: "2027-01-12", label: "Алгоритмы", objectives: ["2.4.2.1"] },
  { grade: 2, ktp: [35, 36], date: "2027-01-19", label: "", objectives: ["2.4.2.2"] },
  { grade: 2, ktp: [37, 38], date: "2027-01-26", label: "", objectives: ["2.4.2.3"] },
  { grade: 2, ktp: [39, 40], date: "2027-02-02", label: "Программирование", objectives: ["2.4.3.1"] },
  { grade: 2, ktp: [41, 42], date: "2027-02-07", label: "", objectives: ["2.4.3.2"] },
  { grade: 2, ktp: [43, 44], date: "2027-02-16", label: "", objectives: ["2.4.3.3"] },
  { grade: 2, ktp: [45, 46], date: "2027-02-23", label: "Тестирование", objectives: ["2.4.4.1"] },
  { grade: 2, ktp: [47, 48], date: "2027-03-02", label: "СОР", objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"] },
  { grade: 2, ktp: [49, 50], date: "2027-03-09", label: "Повторение", objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"] },
  { grade: 2, ktp: [51, 52], date: "2027-03-16", label: "СОЧ", objectives: ["2.4.2.1", "2.4.2.2", "2.4.2.3", "2.4.3.1", "2.4.3.2", "2.4.3.3", "2.4.4.1"] },
  { grade: 3, ktp: [33, 34], date: "2027-01-12", label: "3.3А Алгоритмы в Scratch", objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3"] },
  { grade: 3, ktp: [35, 36], date: "2027-01-19", label: "Программирование в Scratch: сценарий с ветвлением.", objectives: ["3.4.3.1", "3.4.3.2"] },
  { grade: 3, ktp: [37, 38], date: "2027-01-26", label: "", objectives: ["3.4.3.3"] },
  { grade: 3, ktp: [39, 40], date: "2027-02-02", label: "", objectives: ["3.4.4.1"] },
  { grade: 3, ktp: [41, 42], date: "2027-02-07", label: "Повторение", objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1"] },
  { grade: 3, ktp: [43, 44], date: "2027-02-16", label: "СОР1. 3.3В Моделирование и программирование в Робототехнике", objectives: ["3.4.1.1", "3.4.1.2"] },
  { grade: 3, ktp: [45, 46], date: "2027-02-23", label: "", objectives: ["3.7.1.1", "3.7.1.2"] },
  { grade: 3, ktp: [47, 48], date: "2027-03-02", label: "", objectives: ["3.7.2.1", "3.7.2.2", "3.7.2.3"] },
  { grade: 3, ktp: [49, 50], date: "2027-03-09", label: "СОР2. Повторение", objectives: [] },
  { grade: 3, ktp: [51, 52], date: "2027-03-16", label: "СОЧ", objectives: ["3.4.2.1", "3.4.2.2", "3.4.2.3", "3.4.3.1", "3.4.3.2", "3.4.3.3", "3.4.4.1", "3.4.1.1", "3.4.1.2", "3.7.1.1", "3.7.1.2", "3.7.2.1", "3.7.2.2", "3.7.2.3"] },
  { grade: 4, ktp: [33, 34], date: "2027-01-12", label: "3.3А Программирование в Scratch", objectives: ["4.4.3.1", "4.4.3.2"] },
  { grade: 4, ktp: [35, 36], date: "2027-01-19", label: "", objectives: ["4.4.2.1", "4.4.2.2", "4.4.2.3"] },
  { grade: 4, ktp: [37, 38], date: "2027-01-26", label: "Тестирование программы", objectives: ["4.4.4.1", "4.4.4.2"] },
  { grade: 4, ktp: [39, 40], date: "2027-02-02", label: "Повторение", objectives: ["4.4.3.1", "4.4.3.2", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.4.1", "4.4.4.2"] },
  { grade: 4, ktp: [41, 42], date: "2027-02-07", label: "СОР1. 4.3В Робототехника", objectives: ["4.4.1.1"] },
  { grade: 4, ktp: [43, 44], date: "2027-02-16", label: "", objectives: ["4.7.1.1"] },
  { grade: 4, ktp: [45, 46], date: "2027-02-23", label: "", objectives: ["4.7.2.1", "4.7.2.2"] },
  { grade: 4, ktp: [47, 48], date: "2027-03-02", label: "Повторение", objectives: ["4.4.1.1", "4.7.1.1", "4.7.2.1", "4.7.2.2"] },
  { grade: 4, ktp: [49, 50], date: "2027-03-09", label: "СОР2. Повторение", objectives: [] },
  { grade: 4, ktp: [51, 52], date: "2027-03-16", label: "СОЧ", objectives: ["4.4.3.1", "4.4.3.2", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.4.1", "4.4.4.2", "4.4.1.1", "4.7.1.1", "4.7.2.1", "4.7.2.2"] },
  { grade: 5, ktp: [33, 34], date: "2027-01-12", label: "5.3А Алгоритмы в Scratch", objectives: ["5.4.1.1"] },
  { grade: 5, ktp: [35, 36], date: "2027-01-19", label: "", objectives: ["5.4.2.3", "5.4.2.2", "5.4.2.1"] },
  { grade: 5, ktp: [37, 38], date: "2027-01-26", label: "Программирование в Scratch", objectives: ["5.4.3.1"] },
  { grade: 5, ktp: [39, 40], date: "2027-02-02", label: "", objectives: ["5.3.3.4", "5.4.3.2", "5.4.3.3"] },
  { grade: 5, ktp: [41, 42], date: "2027-02-07", label: "", objectives: ["5.4.4.1", "5.4.4.2"] },
  { grade: 5, ktp: [43, 44], date: "2027-02-16", label: "СОР1. 5.3В Моделирование и программирование в Робототехнике", objectives: ["5.7.1.1", "5.7.1.2"] },
  { grade: 5, ktp: [45, 46], date: "2027-02-23", label: "", objectives: ["5.7.2.1", "5.7.2.2", "5.7.2.3"] },
  { grade: 5, ktp: [47, 48], date: "2027-03-02", label: "Повторение", objectives: ["5.7.1.1", "5.7.1.2", "5.7.2.1", "5.7.2.2", "5.7.2.3"] },
  { grade: 5, ktp: [49, 50], date: "2027-03-09", label: "СОР2. Повторение", objectives: [] },
  { grade: 5, ktp: [51, 52], date: "2027-03-16", label: "СОЧ", objectives: ["5.4.1.1", "5.4.2.3", "5.4.2.2", "5.4.2.1", "5.4.3.1", "5.3.3.4", "5.4.3.2", "5.4.3.3", "5.4.4.1", "5.4.4.2", "5.7.1.1", "5.7.1.2", "5.7.2.1", "5.7.2.2", "5.7.2.3"] },
];
