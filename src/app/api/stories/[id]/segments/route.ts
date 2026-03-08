import { NextRequest, NextResponse } from "next/server";
import { addSegment, getVoteScore, getUserVote } from "@/lib/store";
import { moderateContent } from "@/lib/llm";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let userId = request.cookies.get(ANON_USER_COOKIE)?.value;
  if (!userId) userId = generateUserId();

  const body = await request.json();
  const { content } = body as { content?: string };

  if (!content || content.trim().length === 0) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  // Content moderation (non-blocking: only reject if explicitly flagged)
  const modResult = await moderateContent(content.trim());
  if (modResult.flagged) {
    return NextResponse.json(
      {
        error: `Your segment was flagged by our content filter: ${modResult.reason}. Please revise and try again.`,
      },
      { status: 422 }
    );
  }

  const segment = addSegment(id, content.trim(), userId);
  if (!segment) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }

  const payload = {
    id: segment.id,
    storyId: segment.storyId,
    content: segment.content,
    authorId: segment.authorId,
    createdAt: segment.createdAt,
    score: getVoteScore(segment),
    userVote: getUserVote(segment, userId),
    isOwn: true,
    status: segment.status,
    round: segment.round,
  };

  const res = NextResponse.json({ segment: payload }, { status: 201 });
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
