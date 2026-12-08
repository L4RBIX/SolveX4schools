import "server-only";
import { createHash } from "node:crypto";

/** Opaque per-learner key for the browser's offline copy of projects (src/components/primary/project-backup.ts). */
export function backupScopeFor(userId: string): string {
  return createHash("sha256").update(`primary-backup:${userId}`).digest("hex").slice(0, 16);
}
