import { NextRequest, NextResponse } from "next/server";
import {
  getStories,
  selectRoundWinner,
  getVoteScore,
  runScheduledSelections,
} from "@/lib/store";

function isAdminAuthorized(request: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_SECRET;
  if (!adminSecret) return true; // open if not configured
  const header = request.headers.get("x-admin-secret");
  return header === adminSecret;
}

export async function GET(request: NextRequest) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  runScheduledSelections();

  const stories = getStories().map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    genre: s.genre ?? null,
    authorId: s.authorId,
    createdAt: s.createdAt,
    currentRound: s.currentRound,
    nextSelectionAt: s.nextSelectionAt,
    segmentCount: s.segments.length,
    selectedCount: s.segments.filter((seg) => seg.status === "selected").length,
    archivedCount: s.segments.filter((seg) => seg.status === "archived").length,
    pendingCount: s.segments.filter((seg) => seg.status === "pending").length,
    topPendingScore: Math.max(
      0,
      ...s.segments
        .filter((seg) => seg.status === "pending")
        .map((seg) => getVoteScore(seg))
    ),
  }));

  return NextResponse.json({ stories });
}

export async function POST(request: NextRequest) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { action, storyId } = body as { action?: string; storyId?: string };

  if (action === "select-winner" && storyId) {
    const winner = selectRoundWinner(storyId);
    return NextResponse.json({ ok: true, winner });
  }

  if (action === "run-all") {
    const count = runScheduledSelections();
    return NextResponse.json({ ok: true, storiesProcessed: count });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
