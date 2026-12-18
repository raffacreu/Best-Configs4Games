/**
 * Title-specific game argv — only when an official / developer-cited source
 * confirms the client accepts them for THAT AppID. Prefer empty over inventing.
 *
 * PoE 2 (2694490) intentionally absent: GGG docs are PoE 1; PoE 2 client reports
 * of UNRECOGNIZED flags exist.
 */

export type VerifiedGameArgv = {
  argv: string;
  label: string;
  summary: string;
  detail: string;
  sourceUrl: string;
  sourceTitle: string;
};

export const VERIFIED_GAME_ARGV: Record<number, VerifiedGameArgv> = {
  /** Path of Exile 1 — Chris Wilson (GGG), 2016 */
  238960: {
    argv: "--waitforpreload",
    label: "Pré-carregar zonas",
    summary: "GGG: reduz stutter ao trocar de zona em PCs mais lentos.",
    detail:
      "Chris Wilson (GGG) recomenda --waitforpreload quando há stutter leve; se o PC aguenta, deixe o campo vazio. Não use em Path of Exile 2 — documentação e cliente são do jogo 1.",
    sourceUrl: "https://www.pathofexile.com/forum/view-thread/1678815",
    sourceTitle: "GGG — Chris Wilson (Path of Exile 1)",
  },
  /** Counter-Strike 2 — Valve Developer Community (Source 2) */
  730: {
    argv: "-console",
    label: "Console do desenvolvedor",
    summary: "Abre o console Source 2. Não altera qualidade nem FPS.",
    detail:
      "Documentado na Valve Developer Community para Source 2 (inclui CS2). Útil para diagnóstico; remova se não precisar do console.",
    sourceUrl:
      "https://developer.valvesoftware.com/wiki/Command_line_options_(Source_2)",
    sourceTitle: "Valve Developer — Command line options (Source 2)",
  },
};
