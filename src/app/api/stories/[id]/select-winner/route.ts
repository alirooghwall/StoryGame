import { NextRequest, NextResponse } from "next/server";
import {
  getStory,
  selectRoundWinner,
  getVoteScore,
  getUserVote,
} from "@/lib/store";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function POST(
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

  const winner = selectRoundWinner(id);

  // Refresh story after mutation
  const updated = getStory(id)!;

  const res = NextResponse.json({
    winner: winner
      ? {
          id: winner.id,
          content: winner.content,
          score: getVoteScore(winner),
          userVote: getUserVote(winner, userId),
          round: winner.round,
        }
      : null,
    currentRound: updated.currentRound,
    nextSelectionAt: updated.nextSelectionAt,
  });

  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
