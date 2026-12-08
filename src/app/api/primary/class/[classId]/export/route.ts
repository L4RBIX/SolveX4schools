import { practiceCsv } from "@schools/primary/teacher";
import { primaryClassAccess } from "@schools/primary/teacher-access";

/** The class's practice results as CSV (UTF-8 BOM, «;»), for Excel. */
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const a = await primaryClassAccess((await params).classId);
  if (a instanceof Response) return a;
  const csv = await practiceCsv(a.sql, a.schoolId, a.classId, a.className, a.grade);
  const day = new Date().toISOString().slice(0, 10);
  const ascii = `scratch-${a.classId}-${day}.csv`;
  const nice = encodeURIComponent(`Scratch ${a.className} ${day}.csv`);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${nice}`,
      "cache-control": "no-store",
    },
  });
}
