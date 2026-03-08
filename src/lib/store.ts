import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { v4 as uuidv4 } from "uuid";

export const SELECTION_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface Vote {
  userId: string;
  value: 1 | -1;
}

export type SegmentStatus = "pending" | "selected" | "archived";

export interface Segment {
  id: string;
  storyId: string;
  content: string;
  authorId: string;
  createdAt: string;
  votes: Vote[];
  status: SegmentStatus;
  round: number;
}

export interface Story {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: string;
  segments: Segment[];
  currentRound: number;
  nextSelectionAt: string;
  genre?: string;
}

interface StoreData {
  stories: Story[];
}

const DATA_FILE = join(process.cwd(), "data.json");

function loadData(): StoreData {
  try {
    if (existsSync(DATA_FILE)) {
      const raw = readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw) as StoreData;
    }
  } catch {
    // fall through to default
  }
  return { stories: [] };
}

function saveData(data: StoreData): void {
  try {
    writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // silently ignore write errors in read-only environments
  }
}

// In-memory cache initialized from disk
const memoryStore: StoreData = loadData();

function persist() {
  saveData(memoryStore);
}

export function getStories(): Story[] {
  return memoryStore.stories.map((s) => ({ ...s, segments: s.segments ?? [] }));
}

export function getStory(id: string): Story | undefined {
  return memoryStore.stories.find((s) => s.id === id);
}

export function createStory(
  title: string,
  description: string,
  authorId: string,
  genre?: string
): Story {
  const story: Story = {
    id: uuidv4(),
    title,
    description,
    authorId,
    createdAt: new Date().toISOString(),
    segments: [],
    currentRound: 1,
    nextSelectionAt: new Date(Date.now() + SELECTION_INTERVAL_MS).toISOString(),
    genre: genre ?? undefined,
  };
  memoryStore.stories.push(story);
  persist();
  return story;
}

export function addSegment(
  storyId: string,
  content: string,
  authorId: string
): Segment | null {
  const story = memoryStore.stories.find((s) => s.id === storyId);
  if (!story) return null;
  const segment: Segment = {
    id: uuidv4(),
    storyId,
    content,
    authorId,
    createdAt: new Date().toISOString(),
    votes: [],
    status: "pending",
    round: story.currentRound ?? 1,
  };
  story.segments.push(segment);
  persist();
  return segment;
}

export function voteSegment(
  storyId: string,
  segmentId: string,
  userId: string,
  value: 1 | -1
): Segment | null {
  const story = memoryStore.stories.find((s) => s.id === storyId);
  if (!story) return null;
  const segment = story.segments.find((seg) => seg.id === segmentId);
  if (!segment) return null;

  const existingVoteIndex = segment.votes.findIndex((v) => v.userId === userId);
  if (existingVoteIndex >= 0) {
    if (segment.votes[existingVoteIndex].value === value) {
      // Remove vote (toggle off)
      segment.votes.splice(existingVoteIndex, 1);
    } else {
      // Change vote
      segment.votes[existingVoteIndex].value = value;
    }
  } else {
    segment.votes.push({ userId, value });
  }
  persist();
  return segment;
}

export function getVoteScore(segment: Segment): number {
  return segment.votes.reduce((sum, v) => sum + v.value, 0);
}

export function getUserVote(segment: Segment, userId: string): 1 | -1 | 0 {
  const vote = segment.votes.find((v) => v.userId === userId);
  return vote ? vote.value : 0;
}

/**
 * Returns the canonical (selected) segments of a story in order.
 */
export function getCanonicalSegments(storyId: string): Segment[] {
  const story = memoryStore.stories.find((s) => s.id === storyId);
  if (!story) return [];
  return story.segments
    .filter((seg) => seg.status === "selected")
    .sort((a, b) => a.round - b.round);
}

/**
 * Selects the winner for the current round of a story.
 * The pending segment with the highest vote score wins.
 * All other pending segments for that round are archived.
 * Returns the winning segment, or null if no pending segments exist.
 */
export function selectRoundWinner(storyId: string): Segment | null {
  const story = memoryStore.stories.find((s) => s.id === storyId);
  if (!story) return null;

  const round = story.currentRound ?? 1;
  const pending = story.segments.filter(
    (seg) => seg.status === "pending" && seg.round === round
  );

  if (pending.length === 0) {
    // No pending segments – advance round timer anyway
    story.currentRound = round + 1;
    story.nextSelectionAt = new Date(
      Date.now() + SELECTION_INTERVAL_MS
    ).toISOString();
    persist();
    return null;
  }

  // Pick winner by highest score; tie-break by earliest creation time
  const winner = pending.reduce((best, seg) => {
    const bestScore = getVoteScore(best);
    const segScore = getVoteScore(seg);
    if (segScore > bestScore) return seg;
    if (segScore === bestScore && seg.createdAt < best.createdAt) return seg;
    return best;
  });

  // Mark winner as selected, rest as archived
  for (const seg of pending) {
    seg.status = seg.id === winner.id ? "selected" : "archived";
  }

  // Advance to next round
  story.currentRound = round + 1;
  story.nextSelectionAt = new Date(
    Date.now() + SELECTION_INTERVAL_MS
  ).toISOString();

  persist();
  return winner;
}

/**
 * Auto-selects winners for all stories whose nextSelectionAt time has passed.
 * Returns the number of stories processed.
 */
export function runScheduledSelections(): number {
  const now = new Date();
  let count = 0;
  for (const story of memoryStore.stories) {
    const selectionTime = new Date(story.nextSelectionAt ?? 0);
    if (selectionTime <= now) {
      selectRoundWinner(story.id);
      count++;
    }
  }
  return count;
}

/**
 * Migrate legacy stories that lack the new fields.
 */
export function migrateLegacyStories(): void {
  let changed = false;
  for (const story of memoryStore.stories) {
    if (story.currentRound === undefined) {
      story.currentRound = 1;
      changed = true;
    }
    if (!story.nextSelectionAt) {
      story.nextSelectionAt = new Date(
        Date.now() + SELECTION_INTERVAL_MS
      ).toISOString();
      changed = true;
    }
    for (const seg of story.segments) {
      if (seg.status === undefined) {
        seg.status = "pending";
        changed = true;
      }
      if (seg.round === undefined) {
        seg.round = 1;
        changed = true;
      }
    }
  }
  if (changed) persist();
}

// Run migration on module load
migrateLegacyStories();
