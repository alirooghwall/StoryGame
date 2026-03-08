import { NextRequest, NextResponse } from "next/server";
import { createStory, getStories } from "@/lib/store";
import { ANON_USER_COOKIE, generateUserId } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const userId =
    request.cookies.get(ANON_USER_COOKIE)?.value ?? generateUserId();
  const stories = getStories().map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    authorId: s.authorId,
    createdAt: s.createdAt,
    segmentCount: s.segments.length,
    isOwn: s.authorId === userId,
  }));

  const res = NextResponse.json({ stories });
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}

export async function POST(request: NextRequest) {
  let userId = request.cookies.get(ANON_USER_COOKIE)?.value;
  if (!userId) userId = generateUserId();

  const body = await request.json();
  const { title, description } = body as {
    title?: string;
    description?: string;
  };

  if (!title || title.trim().length === 0) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const story = createStory(
    title.trim(),
    (description ?? "").trim(),
    userId
  );

  const res = NextResponse.json({ story }, { status: 201 });
  res.cookies.set(ANON_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
