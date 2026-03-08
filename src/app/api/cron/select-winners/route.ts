import { NextRequest, NextResponse } from "next/server";
import { runScheduledSelections } from "@/lib/store";

// This endpoint is called by an external cron service (e.g. Vercel Cron or GitHub Actions).
// Secure it with a secret token: set CRON_SECRET env var and pass it as the Authorization header.
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("Authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const processed = runScheduledSelections();
  return NextResponse.json({ ok: true, storiesProcessed: processed });
}
