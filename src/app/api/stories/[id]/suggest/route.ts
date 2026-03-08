import { NextRequest, NextResponse } from "next/server";
import { getStory, getCanonicalSegments } from "@/lib/store";
import { suggestContinuation } from "@/lib/llm";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let userId = request.cookies.get(ANON_USER_COOKIE)?.value;
  if (!userId) userId = generateUserId();

  const story = getStory(id);
  if (!story) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }

  const canonical = getCanonicalSegments(id);
  const result = await suggestContinuation(
    story.title,
    story.description,
    canonical,
    story.genre
  );

  const res = NextResponse.json(result);
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
