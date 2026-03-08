import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { v4 as uuidv4 } from "uuid";

export interface Vote {
  userId: string;
  value: 1 | -1;
}

export interface Segment {
  id: string;
  storyId: string;
  content: string;
  authorId: string;
  createdAt: string;
  votes: Vote[];
}

export interface Story {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: string;
  segments: Segment[];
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
  authorId: string
): Story {
  const story: Story = {
    id: uuidv4(),
    title,
    description,
    authorId,
    createdAt: new Date().toISOString(),
    segments: [],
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
