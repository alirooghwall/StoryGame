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
}

interface StoryDetail {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: string;
  isOwn: boolean;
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
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-gray-100 leading-tight">
            {story.title}
          </h1>
          {story.isOwn && (
            <span className="shrink-0 text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded-full">
              yours
            </span>
          )}
        </div>
        {story.description && (
          <p className="text-gray-400 mt-2">{story.description}</p>
        )}
        <p className="text-xs text-gray-600 mt-3">
          Started {timeAgo(story.createdAt)} ·{" "}
          {story.segments.length === 0
            ? "no segments yet"
            : `${story.segments.length} ${
                story.segments.length === 1 ? "segment" : "segments"
              }`}
        </p>
      </div>

      {/* Segments */}
      {story.segments.length === 0 ? (
        <p className="text-center text-gray-500 py-8">
          No story segments yet — add the first one!
        </p>
      ) : (
        <ol className="space-y-4">
          {story.segments.map((seg, idx) => (
            <li key={seg.id} className="flex gap-4">
              {/* Segment number */}
              <div className="shrink-0 w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-xs text-gray-500 font-mono mt-1">
                {idx + 1}
              </div>

              {/* Content + voting */}
              <div className="flex-1 bg-gray-900 border border-gray-700 rounded-xl p-5">
                <p className="text-gray-100 leading-relaxed whitespace-pre-wrap">
                  {seg.content}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  {/* Vote */}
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
      )}

      {/* Add segment form */}
      <div className="bg-gray-900 border border-indigo-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-gray-200">
          Continue the story
        </h2>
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
