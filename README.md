# StoryGame – Anonymous Collaborative Storytelling

An anonymous collaborative storytelling app built with **Next.js 16**, **TypeScript**, **Tailwind CSS v4**, and the **App Router**.

## Features

- 📖 **Create stories** – Start a new story with a title and optional description
- ✍️ **Add segments** – Anyone can continue any story by adding the next segment
- 🗳️ **Vote on segments** – Upvote (▲) or downvote (▼) contributions; toggle your vote by clicking again
- 👤 **Fully anonymous** – No accounts or sign-ups required; anonymous identity tracked via a secure HTTP-only cookie
- 💾 **Persistent storage** – Stories and segments are saved to a local `data.json` file and kept in memory
- 🌑 **Dark UI** – Clean dark-themed interface built with Tailwind CSS

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stories` | List all stories |
| POST | `/api/stories` | Create a new story (`{ title, description? }`) |
| GET | `/api/stories/:id` | Get a story with all its segments and vote data |
| POST | `/api/stories/:id/segments` | Add a segment to a story (`{ content }`) |
| POST | `/api/stories/:id/segments/:segmentId/vote` | Vote on a segment (`{ value: 1 \| -1 }`) |

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   └── stories/          # REST API routes
│   │       ├── route.ts       # GET /api/stories, POST /api/stories
│   │       └── [id]/
│   │           ├── route.ts   # GET /api/stories/:id
│   │           └── segments/
│   │               ├── route.ts                     # POST /api/stories/:id/segments
│   │               └── [segmentId]/vote/route.ts    # POST vote
│   ├── stories/[id]/page.tsx  # Story detail page
│   ├── layout.tsx             # Root layout with header/footer
│   ├── page.tsx               # Home page (story list + create)
│   └── globals.css
└── lib/
    ├── store.ts               # In-memory data store with JSON file persistence
    └── auth.ts                # Anonymous user ID utilities
```

## Tech Stack

- [Next.js 16](https://nextjs.org/) – React framework with App Router
- [TypeScript](https://www.typescriptlang.org/) – Type safety
- [Tailwind CSS v4](https://tailwindcss.com/) – Utility-first styling
- [uuid](https://github.com/uuidjs/uuid) – Anonymous user/story/segment identifiers
