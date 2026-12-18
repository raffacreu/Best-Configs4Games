"use client";

import { useEffect, useState } from "react";
import type {
  DetectedGame,
  HardwareProfile,
  RecommendMode,
  RecommendationResult,
} from "@/lib/types";

const MODES: {
  id: RecommendMode;
  title: string;
  blurb: string;
}[] = [
  {
    id: "desempenho",
    title: "Desempenho",
    blurb: "Atingir um FPS alvo com settings práticos.",
  },
  {
    id: "maximo-sem-perder",
    title: "Máximo sem perder",
    blurb: "Beleza alta segurando 120 / 100 / 60 Hz.",
  },
  {
    id: "maximo-grafico",
    title: "Máximo gráfico",
    blurb: "Beleza no teto. FPS é consequência.",
  },
];

export function Studio() {
  const [hardware, setHardware] = useState<HardwareProfile | null>(null);
  const [hwError, setHwError] = useState<string | null>(null);
  const [hwLoading, setHwLoading] = useState(true);

  const [games, setGames] = useState<DetectedGame[]>([]);
  const [gamesError, setGamesError] = useState<string | null>(null);
  const [gamesLoading, setGamesLoading] = useState(true);

  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [mode, setMode] = useState<RecommendMode>("desempenho");
  const [targetFps, setTargetFps] = useState(120);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setHwLoading(true);
      setHwError(null);
      try {
        const res = await fetch("/api/hardware");
        if (!res.ok) throw new Error("Falha ao sondar hardware");
        const data = (await res.json()) as HardwareProfile;
        if (!cancelled) {
          setHardware(data);
          if (data.refreshHz >= 120) setTargetFps(120);
          else if (data.refreshHz >= 100) setTargetFps(100);
          else setTargetFps(60);
        }
      } catch {
        if (!cancelled) setHwError("Não foi possível detectar o hardware. Tente de novo.");
      } finally {
        if (!cancelled) setHwLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setGamesLoading(true);
      setGamesError(null);
      try {
        const res = await fetch("/api/games");
        if (!res.ok) throw new Error("Falha ao descobrir jogos");
        const data = (await res.json()) as { games: DetectedGame[] };
        if (!cancelled) {
          setGames(data.games);
          const firstInstalled = data.games.find((g) => g.installed);
          setSelectedGameId(firstInstalled?.id ?? data.games[0]?.id ?? null);
        }
      } catch {
        if (!cancelled) setGamesError("Não foi possível listar jogos. Tente de novo.");
      } finally {
        if (!cancelled) setGamesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hardware || !selectedGameId) return;
    let cancelled = false;
    (async () => {
      setRecLoading(true);
      setRecError(null);
      try {
        const res = await fetch("/api/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameId: selectedGameId,
            mode,
            targetFps,
            hardware,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Falha na recomendação");
        if (!cancelled) setResult(data as RecommendationResult);
      } catch (err) {
        if (!cancelled) {
          setResult(null);
          setRecError(err instanceof Error ? err.message : "Erro na recomendação");
        }
      } finally {
        if (!cancelled) setRecLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hardware, selectedGameId, mode, targetFps]);

  const installed = games.filter((g) => g.installed);
  const selected = games.find((g) => g.id === selectedGameId) ?? null;

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 pb-16 pt-8 sm:px-8">
      <header className="fade-up flex items-start justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-faint">
            beta · cachyos first
          </p>
          <h1 className="brand-mark mt-2 font-display text-4xl font-extrabold leading-none text-ink sm:text-5xl">
            Best Configs
            <span className="text-accent">4</span>
            Games
          </h1>
          <p className="mt-3 max-w-xl text-base text-muted sm:text-lg">
            Detecta seu PC e seus jogos. Recomenda gráficos que jogadores
            reconhecem — com motivo ligado ao hardware.
          </p>
        </div>
        <div className="hidden rounded-full border border-line px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-faint sm:block">
          web beta
        </div>
      </header>

      <section className="fade-up fade-up-delay-1 mt-10 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Hardware</h2>
            {hwLoading ? (
              <span className="scan-pulse font-mono text-xs text-accent">
                sondando…
              </span>
            ) : (
              <span className="font-mono text-xs text-faint">
                {hardware?.source === "probe" ? "sonda real" : "perfil demo"}
              </span>
            )}
          </div>
          {hwError && (
            <p className="mt-4 text-sm text-[var(--danger)]" role="alert">
              {hwError}
            </p>
          )}
          {hardware && !hwLoading && (
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <Spec label="CPU" value={hardware.cpu} />
              <Spec label="GPU" value={hardware.gpu} />
              <Spec
                label="VRAM"
                value={hardware.vramGb != null ? `${hardware.vramGb} GB` : "—"}
              />
              <Spec label="RAM" value={`${hardware.ramGb} GB`} />
              <Spec label="Refresh" value={`${hardware.refreshHz} Hz`} />
              <Spec label="OS alvo" value={hardware.platform} />
            </dl>
          )}
          {hardware?.notes?.length ? (
            <ul className="mt-5 space-y-1 border-t border-line pt-4 text-sm text-muted">
              {hardware.notes.map((n) => (
                <li key={n}>· {n}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Jogos detectados</h2>
            {gamesLoading ? (
              <span className="scan-pulse font-mono text-xs text-accent">
                varrendo…
              </span>
            ) : (
              <span className="font-mono text-xs text-faint">
                {installed.length} instalados
              </span>
            )}
          </div>
          {gamesError && (
            <p className="mt-4 text-sm text-[var(--danger)]" role="alert">
              {gamesError}
            </p>
          )}
          {!gamesLoading && installed.length === 0 && !gamesError && (
            <p className="mt-4 text-sm text-muted">
              Nenhum jogo da biblioteca encontrado. No beta, use o catálogo demo
              ou instale Steam no Linux.
            </p>
          )}
          <ul className="mt-4 space-y-2" role="listbox" aria-label="Jogos">
            {(installed.length ? installed : games).map((game) => {
              const active = game.id === selectedGameId;
              return (
                <li key={game.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => setSelectedGameId(game.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition ${
                      active
                        ? "bg-[var(--accent-dim)] shadow-accent"
                        : "hover:bg-[var(--bg-soft)]"
                    }`}
                  >
                    <span>
                      <span className="block font-medium text-ink">
                        {game.name}
                      </span>
                      <span className="font-mono text-[11px] text-faint">
                        {game.genre} · {game.source}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
                      {game.demanding}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="fade-up fade-up-delay-2 mt-4 panel p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">Modo de recomendação</h2>
        <p className="mt-1 text-sm text-muted">
          {selected
            ? `Para ${selected.name}`
            : "Selecione um jogo para continuar."}
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-2xl border px-4 py-4 text-left transition ${
                  active
                    ? "border-accent bg-[var(--accent-dim)]"
                    : "border-line hover:border-[rgba(182,242,74,0.35)]"
                }`}
              >
                <span className="font-display text-lg font-bold text-ink">
                  {m.title}
                </span>
                <span className="mt-1 block text-sm text-muted">{m.blurb}</span>
              </button>
            );
          })}
        </div>

        {mode !== "maximo-grafico" && (
          <div className="mt-6 flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-2 text-sm text-muted">
              FPS / Hz alvo
              <input
                type="number"
                min={30}
                max={360}
                step={5}
                value={targetFps}
                onChange={(e) => setTargetFps(Number(e.target.value))}
                className="w-32 rounded-xl border border-line bg-[var(--bg)] px-3 py-2 font-mono text-ink outline-none focus:border-accent"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {[60, 100, 120, 144, 165, 240].map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => setTargetFps(fps)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs transition ${
                    targetFps === fps
                      ? "bg-accent text-[var(--accent-ink)]"
                      : "border border-line text-muted hover:text-ink"
                  }`}
                >
                  {fps}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="fade-up fade-up-delay-3 mt-4 panel p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Recomendação</h2>
            {result && (
              <p className="mt-1 max-w-2xl text-sm text-muted">
                {result.summary}
              </p>
            )}
          </div>
          {result && (
            <div className="font-mono text-xs text-faint">
              tier {result.hardwareTier} · faixa {result.expectedFpsBand}
            </div>
          )}
        </div>

        {recLoading && (
          <p className="scan-pulse mt-6 font-mono text-sm text-accent">
            calculando settings…
          </p>
        )}
        {recError && (
          <p className="mt-6 text-sm text-[var(--danger)]" role="alert">
            {recError}
          </p>
        )}
        {!recLoading && result && (
          <ol className="mt-6 divide-y divide-line">
            {result.settings.map((setting) => (
              <li
                key={setting.name}
                className="grid gap-1 py-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,1.4fr)] sm:gap-4"
              >
                <span className="font-medium text-ink">{setting.name}</span>
                <span className="font-mono text-sm text-accent">
                  {setting.value}
                </span>
                <span className="text-sm text-muted">{setting.rationale}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <footer className="mt-10 border-t border-line pt-6 text-sm text-faint">
        Best Configs4Games · beta web. Desktop Windows/Linux fica para depois —
        ver <span className="text-muted">docs/decisions</span>.
      </footer>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-3">
      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-ink">{value}</dd>
    </div>
  );
}
