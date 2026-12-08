// Writes docs/primary/KTP_COVERAGE.md from the course and the KTP rows.
// Usage: npx tsx scripts/primary-ktp-coverage.ts
import { writeFileSync } from "node:fs";
import { coverageMarkdown } from "../schools/primary/content/coverage";

writeFileSync(new URL("../docs/primary/KTP_COVERAGE.md", import.meta.url), coverageMarkdown() + "\n");
console.log("docs/primary/KTP_COVERAGE.md written");
