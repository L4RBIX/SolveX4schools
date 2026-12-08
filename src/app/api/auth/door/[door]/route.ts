import { NextResponse } from "next/server";
import { doorPage, doorSignIn } from "@schools/primary/sign-in";

/**
 * The class door: a primary class's sign-in page for picture codes.
 *
 * GET  → { className, grade, learners: [{ userId, name }] }  first names only
 * POST { userId, pictures: [n, n, n] } → session cookie
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ door: string }> }) {
  const { door } = await params;
  return doorPage(door);
}

export async function POST(request: Request, { params }: { params: Promise<{ door: string }> }) {
  const { door } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  return doorSignIn(door, body);
}
