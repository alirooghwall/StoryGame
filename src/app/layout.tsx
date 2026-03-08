import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "StoryGame – Anonymous Collaborative Storytelling",
  description:
    "Write stories together anonymously. Add segments, vote on contributions, and collaboratively craft amazing tales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-950 text-gray-100 min-h-screen">
        <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="text-2xl">📖</span>
              <span className="font-bold text-xl text-indigo-400 group-hover:text-indigo-300 transition-colors">
                StoryGame
              </span>
            </Link>
            <div className="flex items-center gap-4">
              <span className="text-xs text-gray-500 hidden sm:block">
                Anonymous collaborative storytelling
              </span>
              <Link
                href="/admin"
                className="text-xs text-gray-600 hover:text-indigo-400 transition-colors"
              >
                Admin
              </Link>
            </div>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-8">{children}</main>
        <footer className="border-t border-gray-800 mt-16 py-6 text-center text-xs text-gray-600">
          All contributions are anonymous · StoryGame
        </footer>
      </body>
    </html>
  );
}
