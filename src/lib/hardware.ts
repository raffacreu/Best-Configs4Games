import type { HardwareProfile, PlatformHint } from "./types";

/** Demo profile — labeled demo, not claimed as this machine. */
export const DEMO_HARDWARE: HardwareProfile = {
  source: "demo",
  platform: "linux",
  distro: "CachyOS (demo)",
  cpu: "AMD Ryzen 7 7800X3D (8C/16T)",
  gpu: "AMD Radeon RX 7800 XT",
  driver: null,
  vramGb: 16,
  ramGb: 32,
  resolution: "2560x1440",
  refreshHz: 165,
  vulkan: true,
  mangoHud: true,
  notes: [
    "Perfil de demonstração — não é a sonda deste host.",
    "Sonda real usa /etc/os-release, /proc, glxinfo, xrandr, vulkaninfo.",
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

function parseDistro(osRelease: string): string | null {
  const pretty = osRelease.match(/^PRETTY_NAME=(.+)$/m);
  if (pretty) {
    return pretty[1].replace(/^"|"$/g, "").trim();
  }
  const name = osRelease.match(/^NAME=(.+)$/m);
  return name ? name[1].replace(/^"|"$/g, "").trim() : null;
}

function parseResolutionHz(xrandr: string): {
  resolution: string | null;
  refreshHz: number | null;
} {
  // Prefer current mode marked with *
  const current = xrandr.match(/(\d+)x(\d+)\s+(\d+(?:\.\d+)?)\*/);
  if (current) {
    return {
      resolution: `${current[1]}x${current[2]}`,
      refreshHz: Math.round(Number(current[3])),
    };
  }
  const connected = xrandr.match(
    /(\S+)\s+connected(?:\s+primary)?\s+(\d+)x(\d+)/,
  );
  if (connected) {
    return { resolution: `${connected[2]}x${connected[3]}`, refreshHz: null };
  }
  return { resolution: null, refreshHz: null };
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
      const child = spawn(cmd, args, { timeout: 3500 });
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

async function probeWindowsBestEffort(): Promise<HardwareProfile> {
  const [
    cpuRaw,
    ramRaw,
    gpuRaw,
    osRaw,
    resRaw,
    nvidiaSmi,
  ] = await Promise.all([
    tryShell("powershell.exe", [
      "-NoProfile",
      "-Command",
      "(Get-CimInstance Win32_Processor | Select-Object -First 1 -ExpandProperty Name)",
    ]),
    tryShell("powershell.exe", [
      "-NoProfile",
      "-Command",
      "[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)",
    ]),
    tryShell("powershell.exe", [
      "-NoProfile",
      "-Command",
      "(Get-CimInstance Win32_VideoController | Where-Object { $_.Name -notmatch 'Microsoft Basic' } | Select-Object -First 1 | ForEach-Object { \"$($_.Name)|$($_.DriverVersion)|$([math]::Round($_.AdapterRAM/1GB,0))\" })",
    ]),
    tryShell("powershell.exe", [
      "-NoProfile",
      "-Command",
      "(Get-CimInstance Win32_OperatingSystem).Caption",
    ]),
    tryShell("powershell.exe", [
      "-NoProfile",
      "-Command",
      "Add-Type -AssemblyName System.Windows.Forms; $s=[System.Windows.Forms.Screen]::PrimaryScreen; if ($s) { \"$($s.Bounds.Width)x$($s.Bounds.Height)\" }",
    ]),
    tryShell("nvidia-smi", [
      "--query-gpu=driver_version,memory.total",
      "--format=csv,noheader,nounits",
    ]),
  ]);

  const cpu = cpuRaw?.trim() || null;
  const ramGb = ramRaw && Number.isFinite(Number(ramRaw)) ? Number(ramRaw) : null;
  const distro = osRaw?.trim() || "Windows";
  let gpu: string | null = null;
  let driver: string | null = null;
  let vramGb: number | null = null;

  if (gpuRaw) {
    const [name, drv, vram] = gpuRaw.split("|").map((p) => p.trim());
    if (name) gpu = name;
    if (drv) driver = drv;
    if (vram && Number.isFinite(Number(vram)) && Number(vram) > 0) {
      vramGb = Number(vram);
    }
  }

  if (nvidiaSmi) {
    const parts = nvidiaSmi.split(",").map((p) => p.trim());
    if (parts[0]) driver = `NVIDIA ${parts[0]}`;
    if (parts[1]) {
      const mb = Number(parts[1]);
      if (Number.isFinite(mb)) vramGb = Math.round(mb / 1024);
    }
  }

  const resolution = resRaw?.match(/\d+x\d+/)?.[0] ?? null;

  if (!gpu && !cpu) {
    return {
      ...DEMO_HARDWARE,
      platform: "windows",
      mangoHud: false,
      notes: [
        "Sonda Windows best-effort falhou — perfil demo.",
        "No desktop app, PowerShell/CIM + nvidia-smi são usados quando disponíveis.",
        ...DEMO_HARDWARE.notes,
      ],
    };
  }

  const notes = [
    "Sonda Windows best-effort (PowerShell/CIM; sem PII).",
    distro ? `SO: ${distro}` : "",
    driver ? `Driver: ${driver}` : "",
    resolution ? `Display: ${resolution}` : "",
    "Vulkan/Hz/MangoHud: não confirmados nesta sonda Windows.",
    "Steam Launch Options / Proton advice seguem o caminho Windows (DX12/Vulkan do launcher).",
  ].filter(Boolean);

  return {
    source: "probe",
    platform: "windows",
    distro,
    cpu: cpu ?? "CPU não identificada",
    gpu: gpu ?? "GPU não identificada",
    driver,
    vramGb,
    ramGb: ramGb ?? DEMO_HARDWARE.ramGb,
    resolution,
    refreshHz: DEMO_HARDWARE.refreshHz,
    vulkan: false,
    mangoHud: false,
    notes,
  };
}

/**
 * Best-effort hardware probe.
 * Linux (CachyOS target) is deep; Windows is PowerShell/CIM best-effort.
 * No hostname/username — only machine graphics context.
 */
export async function probeHardware(): Promise<HardwareProfile> {
  const platform = detectPlatform();
  if (platform === "windows") {
    return probeWindowsBestEffort();
  }
  if (platform !== "linux") {
    return {
      ...DEMO_HARDWARE,
      platform,
      mangoHud: false,
      notes: [
        ...DEMO_HARDWARE.notes,
        `Plataforma detectada: ${platform}. Sonda nativa cobre Linux; Windows é best-effort.`,
      ],
    };
  }

  const [
    meminfo,
    cpuinfo,
    osRelease,
    glx,
    xrandr,
    lspci,
    nvidiaSmi,
    vulkan,
    mangoHudPath,
  ] = await Promise.all([
    readText("/proc/meminfo"),
    readText("/proc/cpuinfo"),
    readText("/etc/os-release"),
    tryShell("glxinfo", ["-B"]),
    tryShell("xrandr", []),
    tryShell("lspci", ["-nn"]),
    tryShell("nvidia-smi", [
      "--query-gpu=driver_version,memory.total",
      "--format=csv,noheader,nounits",
    ]),
    tryShell("vulkaninfo", ["--summary"]),
    tryShell("sh", ["-c", "command -v mangohud"]),
  ]);
  const mangoHud = Boolean(mangoHudPath);

  const ramGb = meminfo ? parseRamGb(meminfo) : null;
  const cpu = cpuinfo ? parseCpuModel(cpuinfo) : null;
  const distro = osRelease ? parseDistro(osRelease) : null;
  const vulkanOk = Boolean(vulkan && /Vulkan Instance Version/i.test(vulkan));

  let gpu: string | null = null;
  let vramGb: number | null = null;
  let driver: string | null = null;

  if (glx) {
    const device = glx.match(/Device:\s*(.+)/);
    const renderer = glx.match(/OpenGL renderer string:\s*(.+)/i);
    const memory =
      glx.match(/Video memory:\s*(\d+)\s*MB/i) ||
      glx.match(/Dedicated video memory:\s*(\d+)\s*MB/i);
    const glVersion = glx.match(/OpenGL version string:\s*(.+)/i);
    if (device) gpu = device[1].replace(/\s*\(0x[0-9a-f]+\)\s*$/i, "").trim();
    else if (renderer) {
      gpu = renderer[1].replace(/\/PCIe\/SSE2$/i, "").trim();
    }
    if (memory) vramGb = Math.round(Number(memory[1]) / 1024);
    if (glVersion) {
      const nv = glVersion[1].match(/NVIDIA\s+([\d.]+)/i);
      if (nv) driver = `NVIDIA ${nv[1]}`;
      else if (/Mesa/i.test(glVersion[1])) driver = glVersion[1].trim();
    }
  }

  if (nvidiaSmi) {
    const parts = nvidiaSmi.split(",").map((p) => p.trim());
    if (parts[0]) driver = `NVIDIA ${parts[0]}`;
    if (parts[1] && !vramGb) {
      const mb = Number(parts[1]);
      if (Number.isFinite(mb)) vramGb = Math.round(mb / 1024);
    }
  }

  if (!gpu && lspci) {
    const line = lspci
      .split("\n")
      .find((l) => /VGA|3D|Display/i.test(l) && /AMD|NVIDIA|Intel/i.test(l));
    if (line) {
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

  let resolution: string | null = null;
  let refreshHz = DEMO_HARDWARE.refreshHz;
  if (xrandr) {
    const parsed = parseResolutionHz(xrandr);
    resolution = parsed.resolution;
    if (parsed.refreshHz != null) refreshHz = parsed.refreshHz;
  }

  if (!gpu) {
    return {
      ...DEMO_HARDWARE,
      platform: "linux",
      distro: distro ?? DEMO_HARDWARE.distro,
      mangoHud,
      notes: [
        "GPU não detectada neste ambiente — perfil demo coerente.",
        cpu ? `CPU do host (ignorada no demo): ${cpu}` : "",
        distro ? `Distro do host: ${distro}` : "",
        mangoHud ? "MangoHud detectado no PATH." : "MangoHud não encontrado no PATH.",
        ...DEMO_HARDWARE.notes,
      ].filter(Boolean),
    };
  }

  const notes = [
    "Sonda automática Linux (sem neofetch / sem dados pessoais).",
    distro ? `SO: ${distro}` : "",
    driver ? `Driver: ${driver}` : "",
    resolution ? `Display: ${resolution} @ ${refreshHz} Hz` : `Refresh: ${refreshHz} Hz`,
    vulkanOk ? "Vulkan detectado (vulkaninfo)." : "Vulkan não confirmado nesta sonda.",
    mangoHud ? "MangoHud detectado no PATH." : "MangoHud não encontrado no PATH.",
  ].filter(Boolean);

  return {
    source: "probe",
    platform: "linux",
    distro,
    cpu: cpu ?? "CPU não identificada",
    gpu,
    driver,
    vramGb,
    ramGb: ramGb ?? DEMO_HARDWARE.ramGb,
    resolution,
    refreshHz,
    vulkan: vulkanOk,
    mangoHud,
    notes,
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

/** Prefer Vulkan on Linux when the probe confirmed it — never invent DX12 there. */
export function preferredGraphicsApi(hw: HardwareProfile): {
  value: string;
  rationale: string;
} | null {
  if (hw.platform === "linux" && hw.vulkan) {
    return {
      value: "Vulkan",
      rationale:
        "Linux/CachyOS com Vulkan detectado — prefira Vulkan neste título; DX12 não é o caminho nativo aqui.",
    };
  }
  if (hw.platform === "linux" && !hw.vulkan) {
    return {
      value: "API disponível no launcher (sem Vulkan confirmado)",
      rationale:
        "Vulkan não foi confirmado nesta sonda — use a API que o jogo expõe no Linux; não sugerimos DX12.",
    };
  }
  if (hw.platform === "windows") {
    return {
      value: "DirectX 12 / Vulkan conforme o launcher",
      rationale: "No Windows, siga a opção estável do launcher do título.",
    };
  }
  return null;
}
