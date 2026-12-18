import { NextResponse } from "next/server";
import { discoverGames } from "@/lib/games";

export const dynamic = "force-dynamic";

export async function GET() {
  const games = await discoverGames();
  return NextResponse.json({ games });
}
