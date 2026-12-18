"use client";

import {
  useDeferredValue,
  useEffect,
  useState,
  useTransition,
  type ReactNode,
} from "react";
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
  SteamLaunchAdvice,
} from "@/lib/types";

const MODES: {
  id: RecommendMode;
  title: string;
  short: string;
  icon: "gauge" | "balance" | "spark";
}[] = [
  { id: "desempenho", title: "Desempenho", short: "Meta FPS", icon: "gauge" },
  {
    id: "maximo-sem-perder",
    title: "Máximo sem perder",
    short: "Meta FPS",
    icon: "balance",
  },
  { id: "maximo-grafico", title: "Máximo gráfico", short: "Beleza", icon: "spark" },
];

function interpreterLabel(raw: string): string {
  if (raw === "structured") return "base local";
  if (raw === "ollama" || raw.startsWith("ollama")) return "Ollama local";
  if (raw === "remote-free") return "nuvem";
  return raw.replace(/structured/gi, "base local");
}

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
  const [steamOptionId, setSteamOptionId] = useState<string>("empty");
  const [steamDetailId, setSteamDetailId] = useState<string | null>(null);
  const [steamCopied, setSteamCopied] = useState(false);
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
        if (!cancelled) {
          setResult(data as RecommendationResult);
          setSteamOptionId("empty");
          setSteamDetailId(null);
          setSteamCopied(false);
        }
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
            <dl className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
              <HwChip
                icon="os"
                label="SO"
                value={hardware.distro ?? hardware.platform}
              />
              <HwChip icon="gpu" label="GPU" value={hardware.gpu} />
              <HwChip
                icon="vram"
                label="VRAM"
                value={hardware.vramGb != null ? `${hardware.vramGb} GB` : "—"}
              />
              <HwChip icon="driver" label="Driver" value={hardware.driver ?? "—"} />
              <HwChip icon="cpu" label="CPU" value={hardware.cpu} />
              <HwChip
                icon="display"
                label="Tela"
                value={
                  hardware.resolution
                    ? `${hardware.resolution} · ${hardware.refreshHz} Hz`
                    : `${hardware.refreshHz} Hz`
                }
              />
              <HwChip
                icon="vulkan"
                label="Vulkan"
                value={hardware.vulkan ? "sim" : "não"}
              />
              <HwChip
                icon="probe"
                label="Detecção"
                value={hardware.source === "probe" ? "automática" : "demo"}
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
                  title={m.short}
                  className="rounded-full border border-line px-4 py-2 font-display text-lg tracking-wide transition enabled:hover:border-[rgba(255,229,102,0.45)] disabled:opacity-40"
                >
                  <ModeIcon kind={m.icon} />
                  {m.title}
                </button>
              ))}
            </div>

            {mode !== "maximo-grafico" && selected && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                  Meta FPS
                </span>
                {[60, 100, 120, 144].map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => setTargetFps(fps)}
                    className={`rounded-lg px-3 py-1.5 font-mono text-sm ${
                      targetFps === fps
                        ? "bg-accent text-[var(--accent-ink)]"
                        : "border border-line text-ink"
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
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                      {result.fpsEstimate.label}
                    </p>
                    <p className="font-display text-4xl tracking-wide text-accent">
                      {result.fpsEstimate.band}
                    </p>
                    {result.fpsEstimate.withLimiterBand && (
                      <p className="mt-1 text-sm text-ink">
                        <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                          Com {result.fpsEstimate.limiterLabel} ·{" "}
                        </span>
                        {result.fpsEstimate.withLimiterBand}
                      </p>
                    )}
                    <p className="mt-1 max-w-xl text-sm text-muted">
                      {result.fpsEstimate.bandNote}
                    </p>
                    <p className="mt-1 max-w-lg text-sm text-muted">
                      {result.summary}
                    </p>
                    <p className="mt-1 max-w-md text-xs text-muted">
                      Sem garantia de FPS · {interpreterLabel(result.interpreter)}
                      {result.latencyMs != null ? ` · ${result.latencyMs}ms` : ""}
                    </p>
                  </div>
                  {result.fpsEstimate.vsTarget && (
                    <div
                      className="hold-badge"
                      data-status={result.fpsEstimate.vsTarget}
                      role="status"
                    >
                      <HoldIcon status={result.fpsEstimate.vsTarget} />
                      <span>
                        {result.fpsEstimate.vsTarget === "holds"
                          ? "Na meta (estimativa)"
                          : result.fpsEstimate.vsTarget === "below"
                            ? "Abaixo da meta"
                            : "Incerto vs meta"}
                      </span>
                    </div>
                  )}
                </div>

                {(result.fpsEstimate.vsTarget === "below" ||
                  result.fpsEstimate.vsTarget === "uncertain") &&
                  result.fpsEstimate.cutFirst.length > 0 && (
                    <p className="mt-3 text-sm text-ink">
                      <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                        Baixar primeiro ·{" "}
                      </span>
                      {result.fpsEstimate.cutFirst.slice(0, 3).join(" → ")}
                    </p>
                  )}

                <div className="mt-6 space-y-5">
                  {groupSettingsBySection(result.settings).map((group) => (
                    <div key={group.section}>
                      <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                        {group.section}
                      </h3>
                      <ul className="mt-1 divide-y divide-line">
                        {group.items.map((s) => {
                          const open = openWhy === s.name;
                          const inactive = Boolean(s.inactive);
                          return (
                            <li
                              key={s.name}
                              className={`py-2.5 ${inactive ? "opacity-55" : ""}`}
                            >
                              <button
                                type="button"
                                className="flex w-full items-baseline justify-between gap-4 text-left"
                                onClick={() =>
                                  setOpenWhy(open ? null : s.name)
                                }
                                aria-expanded={open}
                              >
                                <span className="text-sm text-ink">
                                  {s.name}
                                  {inactive ? (
                                    <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                                      inativo
                                    </span>
                                  ) : null}
                                </span>
                                <span
                                  className={`font-mono text-sm ${
                                    inactive
                                      ? "text-muted line-through"
                                      : "text-accent"
                                  }`}
                                >
                                  {s.value}
                                </span>
                              </button>
                              {(open || inactive) && (
                                <p className="mt-2 text-sm text-muted">
                                  {inactive && s.inactiveReason
                                    ? s.inactiveReason
                                    : s.rationale}
                                  {s.conditionNote && !inactive
                                    ? ` · ${s.conditionNote}`
                                    : ""}
                                  {open && inactive ? (
                                    <span className="block mt-1">{s.rationale}</span>
                                  ) : null}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>

                {result.steamLaunch && (
                  <SteamLaunchSection
                    advice={result.steamLaunch}
                    selectedId={steamOptionId}
                    detailId={steamDetailId}
                    copied={steamCopied}
                    onSelect={setSteamOptionId}
                    onToggleDetail={(id) =>
                      setSteamDetailId((cur) => (cur === id ? null : id))
                    }
                    onCopied={() => {
                      setSteamCopied(true);
                      window.setTimeout(() => setSteamCopied(false), 1600);
                    }}
                  />
                )}

                <details className="mt-6 text-xs text-muted">
                  <summary className="cursor-pointer font-mono uppercase tracking-[0.14em]">
                    Fontes · {result.sources.length}
                  </summary>
                  <ul className="mt-2 space-y-1">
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

function groupSettingsBySection(
  settings: RecommendationResult["settings"],
): Array<{ section: string; items: RecommendationResult["settings"] }> {
  const order: string[] = [];
  const map = new Map<string, RecommendationResult["settings"]>();
  for (const s of settings) {
    const section = s.section?.trim() || "Graphics";
    if (!map.has(section)) {
      map.set(section, []);
      order.push(section);
    }
    map.get(section)!.push(s);
  }
  return order.map((section) => ({ section, items: map.get(section)! }));
}

function HwChip({
  icon,
  label,
  value,
}: {
  icon: HwIconKind;
  label: string;
  value: string;
}) {
  return (
    <div className="hw-chip min-w-0">
      <dt className="font-mono uppercase">
        <HwIcon kind={icon} />
        {label}
      </dt>
      <dd className="truncate text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}

type HwIconKind =
  | "os"
  | "gpu"
  | "vram"
  | "driver"
  | "cpu"
  | "display"
  | "vulkan"
  | "probe";

function iconBox(children: ReactNode) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0 opacity-90"
    >
      {children}
    </svg>
  );
}

function SteamLaunchSection({
  advice,
  selectedId,
  detailId,
  copied,
  onSelect,
  onToggleDetail,
  onCopied,
}: {
  advice: SteamLaunchAdvice;
  selectedId: string;
  detailId: string | null;
  copied: boolean;
  onSelect: (id: string) => void;
  onToggleDetail: (id: string) => void;
  onCopied: () => void;
}) {
  const visible = advice.options;
  const selected =
    visible.find((o) => o.id === selectedId && o.applicable) ??
    visible.find((o) => o.defaultSelected) ??
    visible[0];
  const showValue = selected?.applicable ? (selected.value ?? "") : "";

  return (
    <section
      className="mt-8 border-t border-line pt-5"
      aria-label="Inicialização no Steam"
    >
      <h3 className="font-display text-2xl tracking-wide text-ink">
        Inicialização no Steam
      </h3>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Padrão: campo vazio. Opções abaixo são selecionáveis e copiáveis — nada
        é executado daqui.
      </p>

      <p className="mt-3 text-sm text-ink">
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
          AppID
        </span>{" "}
        {advice.steamAppId != null ? advice.steamAppId : "indisponível"}
        <span className="mx-2 text-muted">·</span>
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
          Caminho
        </span>{" "}
        {advice.runModeLabel}
        {advice.protondb.tier ? (
          <>
            <span className="mx-2 text-muted">·</span>
            ProtonDB {advice.protondb.tier}
          </>
        ) : null}
        {advice.steamAppId != null && (
          <>
            <span className="mx-2 text-muted">·</span>
            <a
              href={advice.protondb.url}
              className="text-[var(--steel)] underline-offset-2 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              ProtonDB
            </a>
          </>
        )}
      </p>
      <p className="mt-1 text-sm text-muted">{advice.runModeNote}</p>
      <p className="mt-1 text-sm text-muted">
        {advice.protonTool.label}: {advice.protonTool.recommendation}
      </p>

      <ul className="mt-4 space-y-2" role="listbox" aria-label="Opções de lançamento">
        {visible.map((opt) => {
          const active = selected?.id === opt.id;
          return (
            <li key={opt.id}>
              <button
                type="button"
                role="option"
                aria-selected={active}
                disabled={!opt.applicable}
                onClick={() => opt.applicable && onSelect(opt.id)}
                className={`w-full border-l-2 px-3 py-2 text-left transition ${
                  active
                    ? "border-accent bg-[var(--bg-soft)]"
                    : "border-transparent hover:border-line hover:bg-[var(--bg-soft)]/60"
                } ${!opt.applicable ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <span className="block text-sm font-medium text-ink">
                  {opt.label}
                  {opt.defaultSelected ? (
                    <span className="ml-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted">
                      padrão
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-sm text-muted">
                  {opt.summary}
                </span>
                {opt.warning && opt.applicable ? (
                  <span className="mt-1 block text-xs text-accent">
                    {opt.warning}
                  </span>
                ) : null}
              </button>
              {(opt.detail || opt.sourceUrl) && (
                <button
                  type="button"
                  className="ml-3 mt-1 text-xs text-[var(--steel)] underline-offset-2 hover:underline"
                  onClick={() => onToggleDetail(opt.id)}
                >
                  {detailId === opt.id ? "Ocultar detalhes" : "Detalhes e fonte"}
                </button>
              )}
              {detailId === opt.id && (
                <div className="ml-3 mt-1 max-w-xl text-xs text-muted">
                  {opt.detail}
                  <a
                    href={opt.sourceUrl}
                    className="mt-1 block text-[var(--steel)] underline-offset-2 hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {opt.sourceTitle}
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="min-w-[12rem] flex-1 whitespace-pre-wrap rounded-lg border border-line bg-[var(--bg-soft)] px-3 py-2 font-mono text-sm text-accent">
          {showValue || "(vazio)"}
        </code>
        <button
          type="button"
          className="border border-line px-3 py-2 text-sm text-ink hover:border-accent hover:text-accent"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(showValue);
              onCopied();
            } catch {
              /* clipboard may be blocked; value still visible */
            }
          }}
        >
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">
        {advice.launchOptionsField.explanation}
      </p>
    </section>
  );
}

function ModeIcon({ kind }: { kind: "gauge" | "balance" | "spark" }) {
  if (kind === "gauge") {
    return iconBox(
      <>
        <path d="M12 21a9 9 0 1 1 9-9" />
        <path d="M12 12l5-3" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      </>,
    );
  }
  if (kind === "balance") {
    return iconBox(
      <>
        <path d="M12 3v18" />
        <path d="M5 8h14" />
        <path d="M7 8l-3 6h6z" />
        <path d="M17 8l-3 6h6z" />
      </>,
    );
  }
  return iconBox(
    <>
      <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
      <path d="M18 15l.7 2.3L21 18l-2.3.7L18 21l-.7-2.3L15 18l2.3-.7z" />
    </>,
  );
}

function HoldIcon({ status }: { status: "holds" | "below" | "uncertain" }) {
  if (status === "holds") {
    return iconBox(<path d="M5 12l5 5L20 7" />);
  }
  if (status === "below") {
    return iconBox(
      <>
        <path d="M12 5v10" />
        <path d="M7 11l5 5 5-5" />
      </>,
    );
  }
  return iconBox(
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5" />
      <circle cx="12" cy="16.5" r="0.8" fill="currentColor" stroke="none" />
    </>,
  );
}

function HwIcon({ kind }: { kind: HwIconKind }) {
  switch (kind) {
    case "os":
      return iconBox(
        <>
          <rect x="4" y="5" width="16" height="12" rx="1.5" />
          <path d="M8 21h8" />
          <path d="M12 17v4" />
        </>,
      );
    case "gpu":
      return iconBox(
        <>
          <rect x="3" y="7" width="18" height="10" rx="1.5" />
          <path d="M7 7V5" />
          <path d="M12 7V4" />
          <path d="M17 7V5" />
          <circle cx="9" cy="12" r="1.5" />
          <circle cx="15" cy="12" r="1.5" />
        </>,
      );
    case "vram":
      return iconBox(
        <>
          <rect x="4" y="6" width="16" height="12" rx="1" />
          <path d="M8 6v12" />
          <path d="M12 6v12" />
          <path d="M16 6v12" />
        </>,
      );
    case "driver":
      return iconBox(
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3" />
          <path d="M12 18v3" />
          <path d="M3 12h3" />
          <path d="M18 12h3" />
          <path d="M5.6 5.6l2.1 2.1" />
          <path d="M16.3 16.3l2.1 2.1" />
          <path d="M5.6 18.4l2.1-2.1" />
          <path d="M16.3 7.7l2.1-2.1" />
        </>,
      );
    case "cpu":
      return iconBox(
        <>
          <rect x="7" y="7" width="10" height="10" rx="1" />
          <path d="M9 3v4" />
          <path d="M15 3v4" />
          <path d="M9 17v4" />
          <path d="M15 17v4" />
          <path d="M3 9h4" />
          <path d="M3 15h4" />
          <path d="M17 9h4" />
          <path d="M17 15h4" />
        </>,
      );
    case "display":
      return iconBox(
        <>
          <rect x="3" y="5" width="18" height="12" rx="1.5" />
          <path d="M8 21h8" />
          <path d="M12 17v4" />
        </>,
      );
    case "vulkan":
      return iconBox(
        <>
          <path d="M4 6l4 12h2l4-10 4 10h2L16 6h-2l-3 8L8 6z" />
        </>,
      );
    case "probe":
      return iconBox(
        <>
          <circle cx="11" cy="11" r="6" />
          <path d="M20 20l-3.5-3.5" />
        </>,
      );
  }
}
