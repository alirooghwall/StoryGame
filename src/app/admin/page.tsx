"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface StoryAdmin {
  id: string;
  title: string;
  description: string;
  genre: string | null;
  authorId: string;
  createdAt: string;
  currentRound: number;
  nextSelectionAt: string;
  segmentCount: number;
  selectedCount: number;
  archivedCount: number;
  pendingCount: number;
  topPendingScore: number;
}

function timeUntil(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "due now";
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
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

export default function AdminPage() {
  const [stories, setStories] = useState<StoryAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchStories = useCallback(async () => {
    try {
      const res = await fetch("/api/admin");
      if (!res.ok) return;
      const data = await res.json();
      setStories(data.stories ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  async function forceSelect(storyId: string, title: string) {
    setBusy(storyId);
    setMessage(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select-winner", storyId }),
      });
      const data = await res.json();
      if (data.winner) {
        setMessage(
          `✅ Winner selected for "${title}": "${data.winner.content.slice(0, 60)}…"`
        );
      } else {
        setMessage(`ℹ️ No pending segments to select for "${title}"`);
      }
      fetchStories();
    } finally {
      setBusy(null);
    }
  }

  async function runAll() {
    setBusy("all");
    setMessage(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run-all" }),
      });
      const data = await res.json();
      setMessage(
        `✅ Scheduled selections run. Stories processed: ${data.storiesProcessed}`
      );
      fetchStories();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-indigo-400">
            Admin Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage stories, rounds, and winner selection.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={runAll}
            disabled={busy !== null}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            {busy === "all" ? "Running…" : "⚡ Run Scheduled Selections"}
          </button>
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-indigo-400 transition-colors"
          >
            ← Back to site
          </Link>
        </div>
      </div>

      {message && (
        <div className="bg-gray-900 border border-indigo-700 rounded-xl px-4 py-3 text-sm text-gray-300">
          {message}
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-center">
          <p className="text-3xl font-extrabold text-indigo-400">
            {stories.length}
          </p>
          <p className="text-xs text-gray-500 mt-1">Total stories</p>
        </div>
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-center">
          <p className="text-3xl font-extrabold text-green-400">
            {stories.reduce((s, x) => s + x.selectedCount, 0)}
          </p>
          <p className="text-xs text-gray-500 mt-1">Selected segments</p>
        </div>
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-center">
          <p className="text-3xl font-extrabold text-yellow-400">
            {stories.reduce((s, x) => s + x.pendingCount, 0)}
          </p>
          <p className="text-xs text-gray-500 mt-1">Pending votes</p>
        </div>
      </div>

      {/* Story table */}
      {loading ? (
        <div className="text-center text-gray-500 py-16">Loading…</div>
      ) : stories.length === 0 ? (
        <div className="text-center text-gray-500 py-16">No stories yet.</div>
      ) : (
        <div className="space-y-3">
          {stories
            .slice()
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .map((story) => {
              const selectionDue =
                new Date(story.nextSelectionAt).getTime() <= Date.now();
              return (
                <div
                  key={story.id}
                  className="bg-gray-900 border border-gray-700 rounded-xl p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/stories/${story.id}`}
                          className="text-base font-bold text-gray-100 hover:text-indigo-300 transition-colors truncate"
                        >
                          {story.title}
                        </Link>
                        {story.genre && (
                          <span className="shrink-0 text-xs bg-purple-900/60 text-purple-300 border border-purple-700 px-2 py-0.5 rounded-full">
                            {story.genre}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                        <span>
                          📅 Round{" "}
                          <span className="text-gray-300">
                            {story.currentRound}
                          </span>
                        </span>
                        <span>
                          ⏰ Next selection:{" "}
                          <span
                            className={
                              selectionDue
                                ? "text-yellow-400 font-bold"
                                : "text-gray-300"
                            }
                          >
                            {selectionDue
                              ? "OVERDUE"
                              : timeUntil(story.nextSelectionAt)}
                          </span>
                        </span>
                        <span>
                          ✅{" "}
                          <span className="text-green-400">
                            {story.selectedCount}
                          </span>{" "}
                          selected
                        </span>
                        <span>
                          🗳️{" "}
                          <span className="text-yellow-400">
                            {story.pendingCount}
                          </span>{" "}
                          pending
                        </span>
                        <span>
                          🗄️{" "}
                          <span className="text-gray-400">
                            {story.archivedCount}
                          </span>{" "}
                          archived
                        </span>
                        {story.pendingCount > 0 && (
                          <span>
                            🏆 Top score:{" "}
                            <span className="text-indigo-300">
                              +{story.topPendingScore}
                            </span>
                          </span>
                        )}
                        <span className="text-gray-600">
                          created {timeAgo(story.createdAt)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => forceSelect(story.id, story.title)}
                      disabled={busy !== null}
                      className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60 ${
                        selectionDue
                          ? "bg-yellow-600 hover:bg-yellow-500 text-white"
                          : "bg-gray-700 hover:bg-gray-600 text-gray-300"
                      }`}
                    >
                      {busy === story.id ? "Selecting…" : "Force Select"}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
