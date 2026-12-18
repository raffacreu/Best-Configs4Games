import type { HardwareProfile, PlatformHint } from "./types";

/** Demo profile tuned for a typical CachyOS gaming box. */
export const DEMO_HARDWARE: HardwareProfile = {
  source: "demo",
  platform: "linux",
  cpu: "AMD Ryzen 7 7800X3D (8C/16T)",
  gpu: "AMD Radeon RX 7800 XT",
  vramGb: 16,
  ramGb: 32,
  refreshHz: 165,
  notes: [
    "Perfil de demonstração — típico PC gaming em CachyOS.",
    "No desktop futuro, a sonda usará /proc, sysfs e ferramentas como fastfetch.",
  ],
};

export function detectPlatform(): PlatformHint {
  if (typeof process === "undefined") return "unknown";
  const p = process.platform;
  if (p === "linux") return "linux";
  if (p === "win32") return "windows";
  return "unknown";
}

function parseRamGb(meminfo: string): number | null {
  const match = meminfo.match(/MemTotal:\s+(\d+)\s+kB/);
  if (!match) return null;
  return Math.round(Number(match[1]) / (1024 * 1024));
}

function parseCpuModel(cpuinfo: string): string | null {
  const match = cpuinfo.match(/model name\s*:\s*(.+)/);
  return match?.[1]?.trim() ?? null;
}

async function readText(path: string): Promise<string | null> {
  try {
    const { readFile } = await import("fs/promises");
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

async function tryShell(cmd: string, args: string[]): Promise<string | null> {
  try {
    const { spawn } = await import("child_process");
    return await new Promise((resolve) => {
      const child = spawn(cmd, args, { timeout: 2500 });
      let out = "";
      child.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
      });
      child.on("error", () => resolve(null));
      child.on("close", (code) => {
        resolve(code === 0 && out.trim() ? out.trim() : null);
      });
    });
  } catch {
    return null;
  }
}

/**
 * Best-effort hardware probe for Linux (CachyOS target).
 * Falls back to DEMO_HARDWARE when running in constrained environments.
 */
export async function probeHardware(): Promise<HardwareProfile> {
  const platform = detectPlatform();
  if (platform !== "linux") {
    return {
      ...DEMO_HARDWARE,
      platform,
      notes: [
        ...DEMO_HARDWARE.notes,
        `Plataforma detectada: ${platform}. Sonda nativa Linux; Windows virá depois.`,
      ],
    };
  }

  const [meminfo, cpuinfo, glx, xrandr, lspci] = await Promise.all([
    readText("/proc/meminfo"),
    readText("/proc/cpuinfo"),
    tryShell("glxinfo", ["-B"]),
    tryShell("xrandr", []),
    tryShell("lspci", ["-nn"]),
  ]);

  const ramGb = meminfo ? parseRamGb(meminfo) : null;
  const cpu = cpuinfo ? parseCpuModel(cpuinfo) : null;

  let gpu: string | null = null;
  let vramGb: number | null = null;

  if (glx) {
    const device = glx.match(/Device:\s*(.+)/);
    const renderer = glx.match(/OpenGL renderer string:\s*(.+)/i);
    const memory =
      glx.match(/Video memory:\s*(\d+)\s*MB/i) ||
      glx.match(/Dedicated video memory:\s*(\d+)\s*MB/i);
    if (device) gpu = device[1].replace(/\s*\(0x[0-9a-f]+\)\s*$/i, "").trim();
    else if (renderer) {
      gpu = renderer[1].replace(/\/PCIe\/SSE2$/i, "").trim();
    }
    if (memory) vramGb = Math.round(Number(memory[1]) / 1024);
  }

  if (!gpu && lspci) {
    const line = lspci
      .split("\n")
      .find((l) => /VGA|3D|Display/i.test(l) && /AMD|NVIDIA|Intel/i.test(l));
    if (line) {
      // lspci: "01:00.0 VGA compatible controller [0300]: Vendor Device [id] (rev x)"
      // Do not split on the bus address colon (xx:yy.z).
      const afterClass = line.match(
        /(?:VGA compatible controller|3D controller|Display controller)\s*(?:\[[^\]]+\])?\s*:\s*(.+)$/i,
      );
      const raw = afterClass?.[1] ?? line;
      gpu = raw
        .replace(/\s*\(rev .+\)\s*$/i, "")
        .replace(/\s*\[[0-9a-f:.]+\]\s*$/i, "")
        .trim();
    }
  }

  let refreshHz = DEMO_HARDWARE.refreshHz;
  if (xrandr) {
    const current = xrandr.match(/\d+x\d+\s+(\d+(?:\.\d+)?)\*\+/);
    if (current) refreshHz = Math.round(Number(current[1]));
  }

  // Without a GPU read, recommendations would be nonsense — use coherent demo.
  if (!gpu) {
    return {
      ...DEMO_HARDWARE,
      platform: "linux",
      notes: [
        "GPU não detectada neste ambiente — perfil demo coerente (RX 7800 XT).",
        cpu ? `CPU do host (ignorada no demo): ${cpu}` : "CPU também via demo.",
        ramGb ? `RAM do host: ${ramGb} GB (demo mantém ${DEMO_HARDWARE.ramGb} GB).` : "",
        ...DEMO_HARDWARE.notes,
      ].filter(Boolean),
    };
  }

  return {
    source: "probe",
    platform: "linux",
    cpu: cpu ?? "CPU não identificada",
    gpu,
    vramGb,
    ramGb: ramGb ?? DEMO_HARDWARE.ramGb,
    refreshHz,
    notes: [
      "Sonda automática Linux.",
      glx ? "GPU via glxinfo." : "GPU via lspci.",
    ],
  };
}

export function hardwareTier(
  hw: HardwareProfile,
): "entry" | "mid" | "high" | "ultra" {
  const vram = hw.vramGb ?? 4;
  const ram = hw.ramGb;
  const score = vram * 3 + Math.min(ram, 64) + (hw.refreshHz >= 120 ? 8 : 0);
  if (score >= 70) return "ultra";
  if (score >= 50) return "high";
  if (score >= 30) return "mid";
  return "entry";
}
