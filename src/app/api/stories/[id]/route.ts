import { NextRequest, NextResponse } from "next/server";
import { getStory, getVoteScore, getUserVote, runScheduledSelections } from "@/lib/store";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let userId = request.cookies.get(ANON_USER_COOKIE)?.value;
  if (!userId) userId = generateUserId();

  // Run any due scheduled selections (lightweight check)
  runScheduledSelections();

  const story = getStory(id);
  if (!story) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }

  const payload = {
    id: story.id,
    title: story.title,
    description: story.description,
    authorId: story.authorId,
    createdAt: story.createdAt,
    isOwn: story.authorId === userId,
    currentRound: story.currentRound,
    nextSelectionAt: story.nextSelectionAt,
    genre: story.genre ?? null,
    segments: story.segments.map((seg) => ({
      id: seg.id,
      storyId: seg.storyId,
      content: seg.content,
      authorId: seg.authorId,
      createdAt: seg.createdAt,
      score: getVoteScore(seg),
      userVote: getUserVote(seg, userId!),
      isOwn: seg.authorId === userId,
      status: seg.status,
      round: seg.round,
    })),
  };

  const res = NextResponse.json({ story: payload });
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
