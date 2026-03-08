import { NextRequest, NextResponse } from "next/server";
import { voteSegment, getVoteScore, getUserVote } from "@/lib/store";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; segmentId: string }> }
) {
  const { id, segmentId } = await params;
  let userId = request.cookies.get(ANON_USER_COOKIE)?.value;
  if (!userId) userId = generateUserId();

  const body = await request.json();
  const { value } = body as { value?: number };

  if (value !== 1 && value !== -1) {
    return NextResponse.json(
      { error: "value must be 1 or -1" },
      { status: 400 }
    );
  }

  const segment = voteSegment(id, segmentId, userId, value as 1 | -1);
  if (!segment) {
    return NextResponse.json(
      { error: "Story or segment not found" },
      { status: 404 }
    );
  }

  const payload = {
    id: segment.id,
    score: getVoteScore(segment),
    userVote: getUserVote(segment, userId),
  };

  const res = NextResponse.json({ segment: payload });
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
