"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { BrandMark } from "@/components/BrandMark";
import { steamCapsuleUrl, steamCoverUrl } from "@/lib/covers";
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

const MODES: { id: RecommendMode; title: string; short: string }[] = [
  { id: "desempenho", title: "Desempenho", short: "FPS alvo" },
  { id: "maximo-sem-perder", title: "Máximo sem perder", short: "Hz" },
  { id: "maximo-grafico", title: "Máximo gráfico", short: "Beleza" },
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

  const [mode, setMode] = useState<RecommendMode>("maximo-sem-perder");
  const [targetFps, setTargetFps] = useState(100);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [openWhy, setOpenWhy] = useState<string | null>(null);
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
          setSearchError("Busca indisponível.");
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
      setOpenWhy(null);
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
    setFavorites(toggleFavorite(game));
  }

  const selectedIsFav = selected ? isFavorite(selected.id, favorites) : false;
  const cover = steamCoverUrl(selected?.steamAppId);
  const hero = steamCapsuleUrl(selected?.steamAppId);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Atmosphere from selected cover */}
      {hero && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[52vh] opacity-35"
          style={{
            backgroundImage: `linear-gradient(to bottom, transparent 40%, var(--bg)), url(${hero})`,
            backgroundSize: "cover",
            backgroundPosition: "center top",
            filter: "saturate(0.85) contrast(1.05)",
          }}
        />
      )}

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 pb-20 pt-8 sm:px-8">
        {/* Brand + search — one composition */}
        <header className="fade-up flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="needle-sweep text-ink">
              <BrandMark size={48} />
            </div>
            <h1 className="brand-mark font-display text-4xl leading-none tracking-wide text-ink sm:text-5xl">
              BEST CONFIGS<span className="text-accent">4</span>GAMES
            </h1>
          </div>

          <div className="hero-search relative max-w-xl rounded-2xl p-2 sm:p-3">
            <label className="sr-only" htmlFor="game-search">
              Buscar jogo
            </label>
            <input
              id="game-search"
              type="search"
              autoComplete="off"
              placeholder="Path of Exile 2, RDR2…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent px-3 py-3 font-display text-2xl text-ink outline-none placeholder:text-faint"
            />
            {searching && (
              <span className="scan-pulse absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs text-accent">
                …
              </span>
            )}
            {(hits.length > 0 || searchError) && (
              <ul
                className="mt-1 max-h-72 overflow-auto border-t border-line pt-1"
                role="listbox"
              >
                {searchError && (
                  <li className="px-3 py-2 text-sm text-[var(--danger)]">{searchError}</li>
                )}
                {hits.map((game) => {
                  const thumb = steamCoverUrl(game.steamAppId);
                  return (
                    <li key={game.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected?.id === game.id}
                        onClick={() => pickGame(game)}
                        className="flex w-full items-center gap-3 px-2 py-2 text-left transition hover:bg-[var(--bg-soft)]"
                      >
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt=""
                            width={40}
                            height={60}
                            className="h-14 w-9 rounded object-cover"
                          />
                        ) : (
                          <span className="flex h-14 w-9 items-center justify-center rounded bg-[var(--bg-soft)] font-mono text-[10px] text-faint">
                            ?
                          </span>
                        )}
                        <span>
                          <span className="block font-medium text-ink">{game.name}</span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                            {game.source}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </header>

        {/* Favorites as cover strip */}
        {favorites.length > 0 && (
          <section className="fade-up fade-up-delay-1 mt-8" aria-label="Favoritos">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
              Favoritos
            </p>
            <ul className="flex gap-3 overflow-x-auto pb-1">
              {favorites.map((fav) => {
                const thumb = steamCoverUrl(fav.steamAppId);
                return (
                  <li key={fav.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => pickGame(favoriteToHit(fav))}
                      className={`block w-16 overflow-hidden rounded-lg ring-2 transition ${
                        selected?.id === fav.id
                          ? "ring-accent"
                          : "ring-transparent hover:ring-[rgba(255,229,102,0.35)]"
                      }`}
                      title={fav.name}
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={fav.name} className="h-24 w-16 object-cover" />
                      ) : (
                        <span className="flex h-24 w-16 items-center justify-center bg-[var(--bg-soft)] text-[10px] text-muted">
                          {fav.name.slice(0, 3)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Hardware — compact strip, no card grid */}
        <section
          className="fade-up fade-up-delay-1 mt-8 border-y border-line py-4"
          aria-label="Hardware"
        >
          {hwLoading && (
            <p className="scan-pulse font-mono text-xs text-accent">sondando…</p>
          )}
          {hwError && (
            <p className="text-sm text-[var(--danger)]" role="alert">
              {hwError}
            </p>
          )}
          {hardware && !hwLoading && (
            <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <HwChip label="SO" value={hardware.distro ?? hardware.platform} />
              <HwChip label="GPU" value={hardware.gpu} />
              <HwChip
                label="VRAM"
                value={hardware.vramGb != null ? `${hardware.vramGb} GB` : "—"}
              />
              <HwChip label="Driver" value={hardware.driver ?? "—"} />
              <HwChip label="CPU" value={hardware.cpu} />
              <HwChip
                label="Display"
                value={
                  hardware.resolution
                    ? `${hardware.resolution} @ ${hardware.refreshHz} Hz`
                    : `${hardware.refreshHz} Hz`
                }
              />
              <HwChip label="Vulkan" value={hardware.vulkan ? "sim" : "não"} />
              <HwChip
                label="Fonte"
                value={hardware.source === "probe" ? "sonda" : "demo"}
              />
            </dl>
          )}
        </section>

        {/* Selected game stage */}
        <section className="fade-up fade-up-delay-2 mt-8 grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
          <div className="mx-auto w-40 lg:mx-0 lg:w-full">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover}
                alt={selected?.name ?? ""}
                className="w-full rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
              />
            ) : (
              <div className="flex aspect-[2/3] items-center justify-center rounded-xl bg-[var(--bg-soft)] font-display text-3xl text-faint">
                4
              </div>
            )}
            {selected && (
              <button
                type="button"
                onClick={() => onToggleFavorite(selected)}
                className={`mt-3 w-full rounded-full border py-2 font-mono text-[11px] uppercase tracking-[0.16em] ${
                  selectedIsFav
                    ? "border-accent text-accent"
                    : "border-line text-muted"
                }`}
                aria-pressed={selectedIsFav}
              >
                {selectedIsFav ? "★ favorito" : "☆ favoritar"}
              </button>
            )}
          </div>

          <div>
            <h2 className="font-display text-3xl tracking-wide text-ink sm:text-4xl">
              {selected ? selected.name : "Escolha um jogo"}
            </h2>

            <div
              className="mode-rail mt-5 flex flex-wrap gap-2"
              role="group"
              aria-label="Modos"
            >
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  disabled={!selected}
                  onClick={() => setMode(m.id)}
                  className="rounded-full border border-line px-4 py-2 font-display text-lg tracking-wide transition enabled:hover:border-[rgba(255,229,102,0.45)] disabled:opacity-40"
                >
                  {m.title}
                </button>
              ))}
            </div>

            {mode !== "maximo-grafico" && selected && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                  Alvo Hz/FPS
                </span>
                {[60, 100, 120, 144].map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => setTargetFps(fps)}
                    className={`rounded-lg px-3 py-1.5 font-mono text-xs ${
                      targetFps === fps
                        ? "bg-accent text-[var(--accent-ink)]"
                        : "border border-line text-muted"
                    }`}
                  >
                    {fps}
                  </button>
                ))}
              </div>
            )}

            {recLoading && (
              <p className="scan-pulse mt-8 font-mono text-sm text-accent">
                interpretando…
              </p>
            )}
            {recError && (
              <p className="mt-8 text-sm text-[var(--danger)]" role="alert">
                {recError}
              </p>
            )}

            {!recLoading && result && (
              <div className="mt-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                      {result.fpsEstimate.label}
                    </p>
                    <p className="font-display text-4xl tracking-wide text-accent">
                      {result.fpsEstimate.band}
                    </p>
                    <p className="mt-1 max-w-md text-xs text-muted">
                      Sem garantia de FPS · {result.interpreter}
                      {result.latencyMs != null ? ` · ${result.latencyMs}ms` : ""}
                    </p>
                  </div>
                </div>

                <ul className="mt-6 divide-y divide-line">
                  {result.settings.map((s) => {
                    const open = openWhy === s.name;
                    return (
                      <li key={s.name} className="py-3">
                        <button
                          type="button"
                          className="flex w-full items-baseline justify-between gap-4 text-left"
                          onClick={() => setOpenWhy(open ? null : s.name)}
                          aria-expanded={open}
                        >
                          <span className="text-sm text-muted">{s.name}</span>
                          <span className="font-mono text-sm text-accent">{s.value}</span>
                        </button>
                        {open && (
                          <p className="mt-2 text-sm text-muted">{s.rationale}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <details className="mt-6 text-xs text-faint">
                  <summary className="cursor-pointer font-mono uppercase tracking-[0.14em]">
                    Fontes · {result.sources.length}
                  </summary>
                  <ul className="mt-2 space-y-1 text-muted">
                    {result.sources.map((s) => (
                      <li key={s.id}>
                        {s.title}
                        {s.note ? ` — ${s.note}` : ""}
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            )}
          </div>
        </section>

        <footer className="mt-14 border-t border-line pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
          Best Configs4Games · busca + favoritos · Ollama CPU opcional · cache
        </footer>
      </div>
    </div>
  );
}

function HwChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
        {label}
      </dt>
      <dd className="truncate text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}
