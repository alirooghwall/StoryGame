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
  selectedCount: number;
  currentRound: number;
  nextSelectionAt: string;
  genre: string | null;
  isOwn: boolean;
}

const GENRES = [
  "Fantasy",
  "Sci-Fi",
  "Horror",
  "Mystery",
  "Romance",
  "Adventure",
  "Thriller",
  "Comedy",
  "Drama",
  "Other",
];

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
  const [genre, setGenre] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [filterGenre, setFilterGenre] = useState<string>("");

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
        body: JSON.stringify({ title, description, genre: genre || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create story");
        return;
      }
      setTitle("");
      setDescription("");
      setGenre("");
      setShowCreate(false);
      fetchStories();
    } finally {
      setCreating(false);
    }
  }

  const displayed = stories
    .slice()
    .reverse()
    .filter((s) => !filterGenre || s.genre === filterGenre);

  const allGenres = Array.from(
    new Set(stories.map((s) => s.genre).filter(Boolean))
  ) as string[];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center py-8">
        <h1 className="text-4xl font-extrabold text-indigo-400 mb-3">
          Tell a story together
        </h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Write anonymously. Add to any story. Vote for the best contributions.
          The winner each round becomes the canonical story arc.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Genre filter */}
        {allGenres.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterGenre("")}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                filterGenre === ""
                  ? "bg-indigo-700 border-indigo-500 text-white"
                  : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
              }`}
            >
              All
            </button>
            {allGenres.map((g) => (
              <button
                key={g}
                onClick={() => setFilterGenre(g === filterGenre ? "" : g)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                  filterGenre === g
                    ? "bg-purple-700 border-purple-500 text-white"
                    : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="ml-auto bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Genre (optional)
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">— pick a genre —</option>
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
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
      ) : displayed.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-lg mb-4">
            {filterGenre ? `No ${filterGenre} stories yet.` : "No stories yet."}
          </p>
          <p className="text-gray-600">Be the first to start one!</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {displayed.map((story) => (
            <li key={story.id}>
              <Link
                href={`/stories/${story.id}`}
                className="block bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-indigo-600 rounded-xl p-5 transition-all group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-gray-100 group-hover:text-indigo-300 transition-colors truncate">
                        {story.title}
                      </h2>
                      {story.genre && (
                        <span className="shrink-0 text-xs bg-purple-900/60 text-purple-300 border border-purple-700 px-2 py-0.5 rounded-full">
                          {story.genre}
                        </span>
                      )}
                      {story.isOwn && (
                        <span className="shrink-0 text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded-full">
                          yours
                        </span>
                      )}
                    </div>
                    {story.description && (
                      <p className="text-gray-400 text-sm mt-1 line-clamp-2">
                        {story.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500">
                  <span>
                    📝 {story.segmentCount}{" "}
                    {story.segmentCount === 1 ? "segment" : "segments"}
                  </span>
                  {story.selectedCount > 0 && (
                    <span className="text-green-600">
                      ✓ {story.selectedCount} canonical
                    </span>
                  )}
                  <span>📅 Round {story.currentRound}</span>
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
