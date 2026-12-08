import { NextResponse } from "next/server";
import { cardSignIn } from "@schools/primary/sign-in";

/**
 * Sign in with a primary learner's card: POST { token } → session cookie.
 * The token comes from the QR code's #fragment, read by /card in the browser,
 * so it never appears in a server log or a Referer header.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  return cardSignIn(body);
}
