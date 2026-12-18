"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { BrandMark } from "@/components/BrandMark";
import {
  favoriteToHit,
  isFavorite,
  loadFavorites,
  toggleFavorite,
} from "@/lib/favorites";
import type {
  FavoriteGame,
  GameSearchHit,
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

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [hits, setHits] = useState<GameSearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<FavoriteGame[]>([]);
  const [selected, setSelected] = useState<GameSearchHit | null>(null);

  const [mode, setMode] = useState<RecommendMode>("desempenho");
  const [targetFps, setTargetFps] = useState(120);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setFavorites(loadFavorites());
  }, []);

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
        if (!cancelled) setHwError("Não foi possível detectar o hardware.");
      } finally {
        if (!cancelled) setHwLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const q = deferredQuery.trim();
    if (q.length < 1) {
      setHits([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/games/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("Falha na busca");
        const data = (await res.json()) as { games: GameSearchHit[] };
        if (!cancelled) setHits(data.games);
      } catch {
        if (!cancelled) {
          setHits([]);
          setSearchError("Busca indisponível. Tente de novo.");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [deferredQuery]);

  useEffect(() => {
    if (!hardware || !selected) {
      setResult(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setRecLoading(true);
      setRecError(null);
      try {
        const res = await fetch("/api/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameId: selected.id,
            gameName: selected.name,
            steamAppId: selected.steamAppId,
            genre: selected.genre,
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
  }, [hardware, selected, mode, targetFps]);

  function pickGame(game: GameSearchHit) {
    startTransition(() => {
      setSelected(game);
      setQuery(game.name);
      setHits([]);
    });
  }

  function onToggleFavorite(game: GameSearchHit | FavoriteGame) {
    const next = toggleFavorite(game);
    setFavorites(next);
  }

  const selectedIsFav = selected ? isFavorite(selected.id, favorites) : false;

  return (
    <div className="relative min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 pb-20 pt-10 sm:px-8">
        {/* Hero — one composition: brand + line + search CTA */}
        <header className="fade-up relative flex flex-col items-start gap-8 sm:gap-10">
          <div className="flex items-center gap-4">
            <div className="needle-sweep text-ink">
              <BrandMark size={64} />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-faint">
                beta · bancada de fps
              </p>
              <h1 className="brand-mark mt-1 font-display text-5xl leading-[0.9] text-ink sm:text-7xl">
                BEST CONFIGS
                <span className="text-[var(--accent)]">4</span>
                GAMES
              </h1>
            </div>
          </div>

          <p className="max-w-xl text-lg text-muted sm:text-xl">
            Digite o jogo. Receba settings que jogadores reconhecem — com fontes
            públicas e interpretador leve (sem LLM pesada na sua GPU).
          </p>

          <div className="hero-search fade-up-delay-1 relative w-full max-w-2xl rounded-2xl p-2 sm:p-3">
            <label className="sr-only" htmlFor="game-search">
              Buscar jogo
            </label>
            <div className="flex items-center gap-3">
              <span
                className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--steel)] sm:inline"
                aria-hidden
              >
                search
              </span>
              <input
                id="game-search"
                type="search"
                autoComplete="off"
                placeholder="Ex.: Path of Exile 2, RDR2, Cyberpunk…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent px-2 py-3 font-display text-2xl text-ink outline-none placeholder:text-faint sm:text-3xl"
              />
              {searching && (
                <span className="scan-pulse shrink-0 font-mono text-xs text-accent">
                  buscando…
                </span>
              )}
            </div>

            {(hits.length > 0 || searchError) && (
              <ul
                className="mt-2 max-h-72 overflow-auto border-t border-line pt-2"
                role="listbox"
                aria-label="Resultados da busca"
              >
                {searchError && (
                  <li className="px-3 py-2 text-sm text-[var(--danger)]">{searchError}</li>
                )}
                {hits.map((game) => (
                  <li key={game.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected?.id === game.id}
                      onClick={() => pickGame(game)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[var(--bg-soft)]"
                    >
                      <span>
                        <span className="block font-medium text-ink">{game.name}</span>
                        <span className="font-mono text-[11px] text-faint">
                          {game.genre ?? "PC"} · {game.source}
                          {game.steamAppId ? ` · app ${game.steamAppId}` : ""}
                        </span>
                      </span>
                      {game.demanding && (
                        <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
                          {game.demanding}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        {/* Favorites */}
        <section className="fade-up fade-up-delay-2 mt-10" aria-label="Favoritos">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl tracking-wide text-ink">Favoritos</h2>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
              localStorage
            </span>
          </div>
          {favorites.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              Salve um jogo com a estrela para reabrir depois — fica neste
              navegador.
            </p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2">
              {favorites.map((fav) => (
                <li key={fav.id}>
                  <button
                    type="button"
                    onClick={() => pickGame(favoriteToHit(fav))}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      selected?.id === fav.id
                        ? "border-accent bg-[var(--accent-dim)] text-ink"
                        : "border-line text-muted hover:border-[rgba(255,229,102,0.45)] hover:text-ink"
                    }`}
                  >
                    {fav.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Hardware strip — not a card grid competing with brand */}
        <section className="mt-10 border-y border-line py-5" aria-label="Hardware">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl tracking-wide">Hardware</h2>
            {hwLoading ? (
              <span className="scan-pulse font-mono text-xs text-accent">sondando…</span>
            ) : (
              <span className="font-mono text-xs text-faint">
                {hardware?.source === "probe" ? "sonda real" : "perfil demo"}
              </span>
            )}
          </div>
          {hwError && (
            <p className="mt-3 text-sm text-[var(--danger)]" role="alert">
              {hwError}
            </p>
          )}
          {hardware && !hwLoading && (
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
              <Spec label="CPU" value={hardware.cpu} />
              <Spec label="GPU" value={hardware.gpu} />
              <Spec
                label="VRAM"
                value={hardware.vramGb != null ? `${hardware.vramGb} GB` : "—"}
              />
              <Spec label="RAM" value={`${hardware.ramGb} GB`} />
              <Spec label="Refresh" value={`${hardware.refreshHz} Hz`} />
              <Spec label="OS" value={hardware.platform} />
            </dl>
          )}
        </section>

        {/* Modes + recommendation — interaction surface */}
        <section className="bench fade-up fade-up-delay-2 mt-8 rounded-2xl p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl tracking-wide">
                {selected ? selected.name : "Escolha um jogo"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {selected
                  ? "Modo de recomendação + FPS alvo"
                  : "Busque acima ou reabra um favorito."}
              </p>
            </div>
            {selected && (
              <button
                type="button"
                onClick={() => onToggleFavorite(selected)}
                className={`rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] transition ${
                  selectedIsFav
                    ? "border-accent bg-[var(--accent-dim)] text-accent"
                    : "border-line text-muted hover:text-ink"
                }`}
                aria-pressed={selectedIsFav}
              >
                {selectedIsFav ? "★ favorito" : "☆ favoritar"}
              </button>
            )}
          </div>

          <div className="mode-rail mt-6 grid gap-2 sm:grid-cols-3" role="group" aria-label="Modos">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                disabled={!selected}
                className="rounded-xl border border-line px-4 py-4 text-left transition enabled:hover:border-[rgba(255,229,102,0.4)] disabled:opacity-40"
              >
                <span className="block font-display text-lg tracking-wide">{m.title}</span>
                <span className="mt-1 block text-sm opacity-80">{m.blurb}</span>
              </button>
            ))}
          </div>

          {mode !== "maximo-grafico" && selected && (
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

          <div className="mt-8 border-t border-line pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-xl tracking-wide">Recomendação</h3>
                {result && (
                  <p className="mt-1 max-w-2xl text-sm text-muted">{result.summary}</p>
                )}
              </div>
              {result && (
                <div className="font-mono text-xs text-faint">
                  {result.interpreter} · tier {result.hardwareTier}
                  {result.latencyMs != null ? ` · ${result.latencyMs}ms` : ""}
                </div>
              )}
            </div>

            {result?.fpsEstimate && (
              <div
                className="mt-4 rounded-xl border border-line bg-[var(--bg-soft)] px-4 py-3"
                role="status"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                  {result.fpsEstimate.label}
                </p>
                <p className="mt-1 font-display text-2xl tracking-wide text-accent">
                  {result.fpsEstimate.band}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Confiança {result.fpsEstimate.confidence} ·{" "}
                  {result.fpsEstimate.method}. Não é medição de frame time.
                </p>
              </div>
            )}

            {recLoading && (
              <p className="scan-pulse mt-6 font-mono text-sm text-accent">
                interpretando fontes…
              </p>
            )}
            {recError && (
              <p className="mt-6 text-sm text-[var(--danger)]" role="alert">
                {recError}
              </p>
            )}
            {!recLoading && result && (
              <>
                <ol className="mt-6 divide-y divide-line">
                  {result.settings.map((setting) => (
                    <li
                      key={setting.name}
                      className="grid gap-1 py-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,1.4fr)] sm:gap-4"
                    >
                      <span className="font-medium text-ink">{setting.name}</span>
                      <span className="font-mono text-sm text-accent">{setting.value}</span>
                      <span className="text-sm text-muted">{setting.rationale}</span>
                    </li>
                  ))}
                </ol>
                <details className="mt-6 text-sm text-muted">
                  <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-faint">
                    Fontes ({result.sources.length})
                  </summary>
                  <ul className="mt-3 space-y-2">
                    {result.sources.map((s) => (
                      <li key={s.id}>
                        <span className="text-ink">{s.title}</span>
                        {s.note ? ` — ${s.note}` : ""}
                        {s.url ? (
                          <>
                            {" "}
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--steel)] underline-offset-2 hover:underline"
                            >
                              link
                            </a>
                          </>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}
          </div>
        </section>

        <footer className="mt-12 border-t border-line pt-6 text-sm text-faint">
          Best Configs4Games · beta. Busca + favoritos · fontes públicas + cache ·
          AI leve opcional (GROQ_API_KEY). Sem Ollama/GPU LLM.
        </footer>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        {label}
      </dt>
      <dd className="mt-1 text-sm leading-snug text-ink">{value}</dd>
    </div>
  );
}
