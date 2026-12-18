export type OllamaChatResult = {
  ok: true;
  content: string;
  totalMs: number;
  model: string;
  numGpu: number;
};

export type OllamaChatFailure = {
  ok: false;
  error: string;
  totalMs: number;
};

function ollamaHost(): string {
  return (process.env.OLLAMA_HOST?.trim() || "http://127.0.0.1:11434").replace(/\/$/, "");
}

function ollamaModel(): string {
  return process.env.OLLAMA_MODEL?.trim() || "qwen2.5:0.5b";
}

/** 0 = CPU-only; >0 = layer offload (small models fit in ~1GB VRAM). */
function ollamaNumGpu(): number {
  const raw = process.env.OLLAMA_NUM_GPU?.trim();
  if (raw === undefined || raw === "") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

/** Opt-in: BCG_USE_OLLAMA=1/true, or OLLAMA_MODEL explicitly set. */
export function isOllamaEnabled(): boolean {
  const flag = process.env.BCG_USE_OLLAMA?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off") return false;
  if (flag === "1" || flag === "true" || flag === "on") return true;
  return Boolean(process.env.OLLAMA_MODEL?.trim());
}

export async function ollamaIsReachable(timeoutMs = 800): Promise<boolean> {
  try {
    const res = await fetch(`${ollamaHost()}/api/tags`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Chat completion via native Ollama HTTP API.
 * Pass numGpuOverride to force CPU (0) or GPU layer offload for benches.
 */
export async function ollamaChatJson(input: {
  system: string;
  user: string;
  timeoutMs?: number;
  numGpuOverride?: number;
  modelOverride?: string;
}): Promise<OllamaChatResult | OllamaChatFailure> {
  const started = Date.now();
  const model = input.modelOverride ?? ollamaModel();
  const numGpu = input.numGpuOverride ?? ollamaNumGpu();
  const timeoutMs = input.timeoutMs ?? 45_000;

  try {
    const res = await fetch(`${ollamaHost()}/api/chat`, {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
        options: {
          temperature: 0.2,
          num_gpu: numGpu,
        },
      }),
    });

    const totalMs = Date.now() - started;
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 200)}`, totalMs };
    }

    const data = (await res.json()) as {
      message?: { content?: string };
    };
    const content = data.message?.content?.trim();
    if (!content) {
      return { ok: false, error: "Resposta vazia do Ollama", totalMs };
    }
    return { ok: true, content, totalMs, model, numGpu };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Falha Ollama",
      totalMs: Date.now() - started,
    };
  }
}

export function ollamaConfigSummary(): {
  host: string;
  model: string;
  numGpu: number;
  enabled: boolean;
} {
  return {
    host: ollamaHost(),
    model: ollamaModel(),
    numGpu: ollamaNumGpu(),
    enabled: isOllamaEnabled(),
  };
}
