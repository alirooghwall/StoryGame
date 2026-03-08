"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { use } from "react";

interface SegmentData {
  id: string;
  storyId: string;
  content: string;
  authorId: string;
  createdAt: string;
  score: number;
  userVote: 1 | -1 | 0;
  isOwn: boolean;
  status: "pending" | "selected" | "archived";
  round: number;
}

interface StoryDetail {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: string;
  isOwn: boolean;
  currentRound: number;
  nextSelectionAt: string;
  genre: string | null;
  segments: SegmentData[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function timeUntil(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "voting ending soon…";
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

function VoteButton({
  direction,
  active,
  onClick,
}: {
  direction: "up" | "down";
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-1 rounded-md text-sm font-bold transition-colors ${
        active
          ? direction === "up"
            ? "bg-green-700 text-white"
            : "bg-red-700 text-white"
          : "bg-gray-700 hover:bg-gray-600 text-gray-300"
      }`}
      title={direction === "up" ? "Upvote" : "Downvote"}
    >
      {direction === "up" ? "▲" : "▼"}
    </button>
  );
}

function StatusBadge({ status }: { status: SegmentData["status"] }) {
  if (status === "selected") {
    return (
      <span className="text-xs bg-green-900/60 text-green-300 border border-green-700 px-2 py-0.5 rounded-full">
        ✓ Canon
      </span>
    );
  }
  if (status === "archived") {
    return (
      <span className="text-xs bg-gray-800 text-gray-500 border border-gray-700 px-2 py-0.5 rounded-full">
        archived
      </span>
    );
  }
  return (
    <span className="text-xs bg-yellow-900/40 text-yellow-400 border border-yellow-800 px-2 py-0.5 rounded-full">
      voting
    </span>
  );
}

export default function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [story, setStory] = useState<StoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // AI features state
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState("");
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const fetchStory = useCallback(async () => {
    try {
      const res = await fetch(`/api/stories/${id}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      const data = await res.json();
      setStory(data.story);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStory();
  }, [fetchStory]);

  async function handleAddSegment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (!newContent.trim()) {
      setSubmitError("Please write something first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/stories/${id}/segments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newContent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Failed to add segment");
        return;
      }
      setNewContent("");
      setSuggestions([]);
      setStory((prev) =>
        prev
          ? { ...prev, segments: [...prev.segments, data.segment] }
          : prev
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVote(segmentId: string, value: 1 | -1) {
    const res = await fetch(
      `/api/stories/${id}/segments/${segmentId}/vote`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      }
    );
    if (!res.ok) return;
    const data = await res.json();
    setStory((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id === segmentId
            ? { ...seg, score: data.segment.score, userVote: data.segment.userVote }
            : seg
        ),
      };
    });
  }

  async function handleSuggest() {
    setSuggestLoading(true);
    setSuggestError("");
    setSuggestions([]);
    try {
      const res = await fetch(`/api/stories/${id}/suggest`);
      const data = await res.json();
      if (data.error) {
        setSuggestError(data.error);
      } else {
        setSuggestions(data.suggestions ?? []);
      }
    } finally {
      setSuggestLoading(false);
    }
  }

  async function handleSummary() {
    setSummaryLoading(true);
    setSummaryError("");
    setSummary("");
    try {
      const res = await fetch(`/api/stories/${id}/summary`);
      const data = await res.json();
      if (data.error) {
        setSummaryError(data.error);
      } else {
        setSummary(data.summary ?? "");
      }
    } finally {
      setSummaryLoading(false);
    }
  }

  function applySuggestion(text: string) {
    setNewContent(text);
    setSuggestions([]);
    document
      .getElementById("add-segment-form")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  if (loading) {
    return (
      <div className="text-center text-gray-500 py-24">Loading story…</div>
    );
  }

  if (notFound || !story) {
    return (
      <div className="text-center py-24">
        <p className="text-2xl font-bold text-gray-400 mb-4">Story not found</p>
        <Link href="/" className="text-indigo-400 hover:underline">
          ← Back to stories
        </Link>
      </div>
    );
  }

  const canonicalSegments = story.segments
    .filter((s) => s.status === "selected")
    .sort((a, b) => a.round - b.round);
  const pendingSegments = story.segments.filter((s) => s.status === "pending");
  const archivedSegments = story.segments.filter(
    (s) => s.status === "archived"
  );
  const selectionDue = new Date(story.nextSelectionAt).getTime() <= Date.now();

  return (
    <div className="space-y-8">
      {/* Back */}
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-400 transition-colors"
      >
        ← All stories
      </Link>

      {/* Story header */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-extrabold text-gray-100 leading-tight">
                {story.title}
              </h1>
              {story.genre && (
                <span className="text-xs bg-purple-900/60 text-purple-300 border border-purple-700 px-2 py-0.5 rounded-full">
                  {story.genre}
                </span>
              )}
              {story.isOwn && (
                <span className="text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded-full">
                  yours
                </span>
              )}
            </div>
            {story.description && (
              <p className="text-gray-400 mt-2">{story.description}</p>
            )}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <span>Started {timeAgo(story.createdAt)}</span>
          <span>·</span>
          <span>
            {story.segments.length === 0
              ? "no segments yet"
              : `${story.segments.length} ${
                  story.segments.length === 1 ? "segment" : "segments"
                }`}
          </span>
          <span>·</span>
          <span>Round {story.currentRound}</span>
        </div>

        {/* Round / voting countdown */}
        <div
          className={`mt-3 flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
            selectionDue
              ? "bg-yellow-950/40 border-yellow-700 text-yellow-400"
              : "bg-indigo-950/40 border-indigo-800 text-indigo-300"
          }`}
        >
          <span>⏰</span>
          {selectionDue ? (
            <span>Voting is ending soon — winner will be selected automatically!</span>
          ) : (
            <span>
              Round {story.currentRound} voting closes in{" "}
              <strong>{timeUntil(story.nextSelectionAt)}</strong> — vote for
              your favourite continuation!
            </span>
          )}
        </div>

        {/* AI Summary */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={handleSummary}
            disabled={summaryLoading || canonicalSegments.length === 0}
            title={
              canonicalSegments.length === 0
                ? "No canonical segments yet"
                : "Generate AI synopsis"
            }
            className="text-xs bg-purple-900/50 hover:bg-purple-900/80 disabled:opacity-50 text-purple-300 border border-purple-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            {summaryLoading ? "Generating…" : "✨ AI Synopsis"}
          </button>
        </div>
        {summaryError && (
          <p className="mt-2 text-xs text-red-400">{summaryError}</p>
        )}
        {summary && (
          <div className="mt-3 bg-purple-950/40 border border-purple-800 rounded-lg px-4 py-3">
            <p className="text-sm text-purple-200 italic">{summary}</p>
          </div>
        )}
      </div>

      {/* Canonical story arc */}
      {canonicalSegments.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-green-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span>📖</span> Canonical Story Arc
          </h2>
          <ol className="space-y-4">
            {canonicalSegments.map((seg, idx) => (
              <li key={seg.id} className="flex gap-4">
                <div className="shrink-0 w-8 h-8 rounded-full bg-green-900/60 border border-green-700 flex items-center justify-center text-xs text-green-400 font-mono mt-1">
                  {idx + 1}
                </div>
                <div className="flex-1 bg-gray-900 border border-green-800 rounded-xl p-5">
                  <p className="text-gray-100 leading-relaxed whitespace-pre-wrap">
                    {seg.content}
                  </p>
                  <div className="mt-3 flex items-center flex-wrap gap-2 text-xs text-gray-600">
                    <StatusBadge status={seg.status} />
                    <span>Round {seg.round}</span>
                    <span>·</span>
                    <span
                      className={
                        seg.score > 0
                          ? "text-green-400"
                          : seg.score < 0
                          ? "text-red-400"
                          : "text-gray-500"
                      }
                    >
                      {seg.score > 0 ? `+${seg.score}` : seg.score} votes
                    </span>
                    <span className="ml-auto">
                      {seg.isOwn && (
                        <span className="mr-2 text-indigo-400">you ·</span>
                      )}
                      {timeAgo(seg.createdAt)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Pending segments */}
      {pendingSegments.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-yellow-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span>🗳️</span> Round {story.currentRound} — Vote for the best
            continuation
          </h2>
          <ol className="space-y-4">
            {pendingSegments
              .slice()
              .sort((a, b) => b.score - a.score)
              .map((seg) => (
                <li key={seg.id} className="flex gap-4">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-yellow-900/40 border border-yellow-800 flex items-center justify-center text-xs text-yellow-500 font-mono mt-1">
                    ?
                  </div>

                  <div className="flex-1 bg-gray-900 border border-gray-700 hover:border-yellow-800 rounded-xl p-5 transition-colors">
                    <p className="text-gray-100 leading-relaxed whitespace-pre-wrap">
                      {seg.content}
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <VoteButton
                        direction="up"
                        active={seg.userVote === 1}
                        onClick={() => handleVote(seg.id, 1)}
                      />
                      <span
                        className={`text-sm font-bold min-w-[2rem] text-center ${
                          seg.score > 0
                            ? "text-green-400"
                            : seg.score < 0
                            ? "text-red-400"
                            : "text-gray-400"
                        }`}
                      >
                        {seg.score > 0 ? `+${seg.score}` : seg.score}
                      </span>
                      <VoteButton
                        direction="down"
                        active={seg.userVote === -1}
                        onClick={() => handleVote(seg.id, -1)}
                      />
                      <StatusBadge status={seg.status} />
                      <span className="ml-auto text-xs text-gray-600">
                        {seg.isOwn && (
                          <span className="mr-2 text-indigo-400">you ·</span>
                        )}
                        {timeAgo(seg.createdAt)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
          </ol>
        </section>
      )}

      {/* Empty state */}
      {story.segments.length === 0 && (
        <p className="text-center text-gray-500 py-8">
          No story segments yet — add the first one below!
        </p>
      )}

      {/* Archived segments */}
      {archivedSegments.length > 0 && (
        <section>
          <button
            onClick={() => setShowArchived((v) => !v)}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors flex items-center gap-1"
          >
            {showArchived ? "▼" : "▶"} {archivedSegments.length} archived{" "}
            {archivedSegments.length === 1 ? "segment" : "segments"}
          </button>
          {showArchived && (
            <ol className="space-y-3 mt-3">
              {archivedSegments.map((seg) => (
                <li
                  key={seg.id}
                  className="flex gap-4 opacity-50 hover:opacity-70 transition-opacity"
                >
                  <div className="shrink-0 w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-xs text-gray-600 font-mono mt-1">
                    ✗
                  </div>
                  <div className="flex-1 bg-gray-900 border border-gray-800 rounded-xl p-4">
                    <p className="text-gray-400 leading-relaxed whitespace-pre-wrap text-sm">
                      {seg.content}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                      <StatusBadge status={seg.status} />
                      <span>Round {seg.round}</span>
                      <span>·</span>
                      <span>{seg.score} votes</span>
                      <span className="ml-auto">{timeAgo(seg.createdAt)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* AI Suggestions */}
      <div className="bg-gray-900 border border-purple-900 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-purple-300 flex items-center gap-2">
            <span>🤖</span> AI Story Suggestions
          </h2>
          <button
            onClick={handleSuggest}
            disabled={suggestLoading}
            className="text-xs bg-purple-700 hover:bg-purple-600 disabled:opacity-60 text-white font-semibold px-4 py-1.5 rounded-lg transition-colors"
          >
            {suggestLoading ? "Generating…" : "✨ Generate Ideas"}
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Get AI-generated ideas for how the story could continue. Click a
          suggestion to use it as your starting point.
        </p>
        {suggestError && (
          <p className="text-xs text-red-400">{suggestError}</p>
        )}
        {suggestions.length > 0 && (
          <ul className="space-y-3">
            {suggestions.map((s, i) => (
              <li key={i}>
                <button
                  onClick={() => applySuggestion(s)}
                  className="w-full text-left bg-gray-800 hover:bg-gray-700 border border-gray-600 hover:border-purple-600 rounded-lg px-4 py-3 text-sm text-gray-200 transition-all"
                >
                  <span className="text-purple-400 font-bold mr-2">
                    {i + 1}.
                  </span>
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Add segment form */}
      <div
        id="add-segment-form"
        className="bg-gray-900 border border-indigo-800 rounded-xl p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-gray-200">
          Continue the story
        </h2>
        <p className="text-xs text-gray-500">
          The segment with the most votes at the end of each round becomes part
          of the canonical story. Be creative!
        </p>
        <form onSubmit={handleAddSegment} className="space-y-3">
          {submitError && (
            <p className="text-red-400 text-sm">{submitError}</p>
          )}
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="What happens next…"
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">
              {newContent.length}/2000
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
            >
              {submitting ? "Adding…" : "Add Segment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
