import { getStoreHandle } from "@schools/store";
import { canOpen, primaryViewer } from "@schools/primary/access";
import { findTask } from "@schools/primary/content";
import { loadProject, saveProject } from "@schools/primary/store";

/**
 * The autosave of a learner's Scratch project for one task.
 *
 * GET returns the saved .sb3, or 204 when there is none (the editor then opens
 * the task's starter). PUT replaces it. Preview viewers read nothing and write
 * nothing: a teacher trying a task must not leave a project in a child's slot
 * or in their own.
 */

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

async function resolve(taskId: string) {
  const viewer = await primaryViewer();
  if (!viewer) return { error: Response.json({ error: "not_found" }, { status: 404 }) } as const;
  const found = findTask(taskId);
  if (!found || found.task.kind !== "scratch" || !canOpen(viewer, found.lesson)) {
    return { error: Response.json({ error: "not_found" }, { status: 404 }) } as const;
  }
  return { viewer } as const;
}

export async function GET(_req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const r = await resolve(taskId);
  if ("error" in r) return r.error;
  if (r.viewer.mode !== "learner") return new Response(null, { status: 204 });
  const { sql } = await getStoreHandle();
  const bytes = await loadProject(sql, r.viewer.user.userId, taskId);
  if (!bytes) return new Response(null, { status: 204 });
  return new Response(Buffer.from(bytes), {
    headers: { "content-type": "application/x.scratch.sb3", "cache-control": "no-store" },
  });
}

export async function PUT(req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const r = await resolve(taskId);
  if ("error" in r) return r.error;
  const bytes = await readBody(req);
  if (!bytes) return Response.json({ error: "too_large" }, { status: 413 });
  if (r.viewer.mode !== "learner") return new Response(null, { status: 204 });
  const { sql } = await getStoreHandle();
  await saveProject(sql, r.viewer.user.userId, taskId, bytes);
  return new Response(null, { status: 204 });
}

/** The body, or null past the cap. Reads the stream so a lying content-length cannot get past it. */
async function readBody(req: Request): Promise<Uint8Array | null> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return null;
  const buf = new Uint8Array(await req.arrayBuffer());
  return buf.byteLength > MAX_BYTES || buf.byteLength === 0 ? null : buf;
}
