import { NextResponse } from "next/server";
import { searchGames } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) {
    return NextResponse.json({ games: [], query: q });
  }

  const games = await searchGames(q, { includeSteam: true, limit: 12 });
  return NextResponse.json({ games, query: q });
}
