import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Auto game discovery is deferred for this beta.
 * Use GET /api/games/search?q=... instead.
 */
export async function GET() {
  return NextResponse.json({
    deferred: true,
    message:
      "Descoberta automática de jogos instalados está adiada. Use /api/games/search?q=nome",
    games: [],
  });
}
