"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface StoryMeta {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: string;
  segmentCount: number;
  isOwn: boolean;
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

export default function HomePage() {
  const [stories, setStories] = useState<StoryMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const fetchStories = useCallback(async () => {
    try {
      const res = await fetch("/api/stories");
      const data = await res.json();
      setStories(data.stories ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create story");
        return;
      }
      setTitle("");
      setDescription("");
      setShowCreate(false);
      fetchStories();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center py-8">
        <h1 className="text-4xl font-extrabold text-indigo-400 mb-3">
          Tell a story together
        </h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Write anonymously. Add to any story. Vote for the best contributions.
          No accounts needed.
        </p>
      </div>

      {/* Create button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
        >
          {showCreate ? "Cancel" : "+ New Story"}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-gray-900 border border-gray-700 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-gray-100">Start a new story</h2>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="The last lighthouse keeper…"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Short description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="A story about…"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
          >
            {creating ? "Creating…" : "Create Story"}
          </button>
        </form>
      )}

      {/* Story list */}
      {loading ? (
        <div className="text-center text-gray-500 py-16">Loading stories…</div>
      ) : stories.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-lg mb-4">No stories yet.</p>
          <p className="text-gray-600">Be the first to start one!</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {stories
            .slice()
            .reverse()
            .map((story) => (
              <li key={story.id}>
                <Link
                  href={`/stories/${story.id}`}
                  className="block bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-indigo-600 rounded-xl p-5 transition-all group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg font-bold text-gray-100 group-hover:text-indigo-300 transition-colors truncate">
                        {story.title}
                      </h2>
                      {story.description && (
                        <p className="text-gray-400 text-sm mt-1 line-clamp-2">
                          {story.description}
                        </p>
                      )}
                    </div>
                    {story.isOwn && (
                      <span className="shrink-0 text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded-full">
                        yours
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                    <span>
                      📝 {story.segmentCount}{" "}
                      {story.segmentCount === 1 ? "segment" : "segments"}
                    </span>
                    <span>🕐 {timeAgo(story.createdAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
