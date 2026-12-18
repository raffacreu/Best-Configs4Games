import { NextResponse } from "next/server";
import { recommendSettings } from "@/lib/recommend";
import type { HardwareProfile, RecommendMode } from "@/lib/types";

export const dynamic = "force-dynamic";

type Body = {
  gameId?: string;
  gameName?: string;
  steamAppId?: number;
  genre?: string;
  mode?: RecommendMode;
  targetFps?: number;
  hardware?: HardwareProfile;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if ((!body.gameId && !body.gameName) || !body.mode || !body.hardware) {
    return NextResponse.json(
      { error: "Campos obrigatórios: gameId ou gameName, mode, hardware" },
      { status: 400 },
    );
  }

  const allowed: RecommendMode[] = [
    "desempenho",
    "maximo-sem-perder",
    "maximo-grafico",
  ];
  if (!allowed.includes(body.mode)) {
    return NextResponse.json({ error: "Modo inválido" }, { status: 400 });
  }

  try {
    const result = await recommendSettings({
      gameId: body.gameId,
      gameName: body.gameName,
      steamAppId: body.steamAppId,
      genre: body.genre,
      hardware: body.hardware,
      mode: body.mode,
      targetFps: body.targetFps,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha na recomendação";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
