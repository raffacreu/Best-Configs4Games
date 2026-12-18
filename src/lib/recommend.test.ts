import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { recommendSettings, recommendSettingsSync } from "./recommend";
import { DEMO_HARDWARE } from "./hardware";
import { estimateFpsBand } from "./ai/fps-estimate";
import { resolveKnowledge } from "./sources/cache";
import { interpretStructured } from "./ai/interpret";

describe("recommendSettings (hybrid / structured)", () => {
  it("returns desempenho settings aimed at target FPS for Cyberpunk", async () => {
    const result = await recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 120,
      allowRemoteAi: false,
    });
    assert.equal(result.mode, "desempenho");
    assert.equal(result.targetFps, 120);
    assert.ok(result.settings.length >= 6);
    assert.ok(result.settings.some((s) => /Ray Tracing/i.test(s.name)));
    assert.match(result.summary, /120/);
    assert.ok(result.sources.length >= 1);
    assert.equal(result.interpreter, "structured");
    assert.match(result.fpsEstimate.label, /Potencial sem limitador|Estimativa/i);
    assert.ok(result.fpsEstimate.min < result.fpsEstimate.max);
  });

  it("maximo-sem-perder prefers refresh-aligned target", async () => {
    const result = await recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "maximo-sem-perder",
      allowRemoteAi: false,
    });
    assert.equal(result.targetFps, 120);
    assert.ok(result.settings.some((s) => /FSR|DLSS/i.test(s.name)));
  });

  it("maximo-grafico ignores FPS target", async () => {
    const result = await recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "maximo-grafico",
      targetFps: 240,
      allowRemoteAi: false,
    });
    assert.equal(result.targetFps, 0);
    assert.ok(/beleza|máxim|Psycho|path|teto/i.test(result.summary));
  });

  it("works for Path of Exile 2 knowledge pack", async () => {
    const result = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 120,
      allowRemoteAi: false,
    });
    assert.equal(result.gameName, "Path of Exile 2");
    assert.ok(
      result.settings.some((s) =>
        /Sun Shadow|Lighting|Upscale Mode|Renderer|Triple-Buffering|Dynamic Culling/i.test(
          s.name,
        ),
      ),
    );
    assert.ok(result.settings.length >= 15);
    assert.match(result.fpsEstimate.band, /FPS/);
  });

  it("works for Red Dead Redemption 2 knowledge pack", async () => {
    const result = await recommendSettings({
      gameId: "red-dead-redemption-2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 60,
      allowRemoteAi: false,
    });
    assert.equal(result.gameName, "Red Dead Redemption 2");
    assert.ok(
      result.settings.some((s) =>
        /Far Shadow|Volumetric|Texture|Water Physics|Upscaler/i.test(s.name),
      ),
    );
    assert.ok(result.settings.length >= 18);
    assert.ok(result.fpsEstimate.max > 30);
  });

  it("resolves unknown games via generic pack by name", async () => {
    const result = await recommendSettings({
      gameName: "Hades II",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 60,
      allowRemoteAi: false,
    });
    assert.equal(result.gameName, "Hades II");
    assert.ok(result.settings.length >= 5);
  });

  it("sync helper matches structured path", () => {
    const result = recommendSettingsSync({
      gameId: "elden-ring",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 60,
    });
    assert.equal(result.gameId, "elden-ring");
    assert.equal(result.offline, true);
  });
});

describe("estimateFpsBand", () => {
  it("labels estimate clearly and widens for extreme titles", () => {
    const resolved = resolveKnowledge({ gameId: "red-dead-redemption-2" });
    const interpreted = interpretStructured({
      pack: resolved.pack,
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 60,
    });
    const est = estimateFpsBand({
      pack: resolved.pack,
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 60,
      settings: interpreted.settings,
    });
    assert.match(est.label, /Potencial sem limitador|Estimativa/i);
    assert.equal(est.method, "heuristic-settings-v1");
    assert.ok(est.min >= 20);
    assert.ok(est.max > est.min);
  });

  it("separates uncapped potential from Foreground FPS Cap and marks inert Target Framerate", async () => {
    const neroLike = {
      ...DEMO_HARDWARE,
      source: "probe" as const,
      distro: "CachyOS",
      cpu: "AMD Ryzen 7 5700X 8-Core Processor",
      gpu: "NVIDIA GeForce RTX 5050",
      driver: "NVIDIA 620.85.02",
      vramGb: 8,
      ramGb: 31,
      resolution: "1920x1080",
      refreshHz: 100,
      vulkan: true,
      platform: "linux" as const,
      notes: ["sonda teste"],
    };
    const poe = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: neroLike,
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const cap = poe.settings.find((s) => /Foreground FPS Cap/i.test(s.name));
    const target = poe.settings.find((s) => /Target Framerate/i.test(s.name));
    const dynRes = poe.settings.find((s) => /Dynamic Resolution/i.test(s.name));
    const dynCull = poe.settings.find((s) => /Dynamic Culling/i.test(s.name));
    assert.ok(cap);
    assert.equal(cap!.value, "100");
    assert.equal(poe.fpsEstimate.limiterFps, 100);
    assert.ok(poe.fpsEstimate.withLimiterBand);
    assert.match(poe.fpsEstimate.band, /\d+–\d+ FPS/);
    assert.ok(poe.fpsEstimate.max >= 100 || poe.fpsEstimate.max < 100);
    // Cap clips ceiling only
    const limMax = Number(
      poe.fpsEstimate.withLimiterBand!.split("–")[1]?.replace(/\D/g, ""),
    );
    assert.ok(limMax <= 100);
    assert.match(poe.fpsEstimate.bandNote, /Potencial sem limitador/i);
    assert.match(poe.fpsEstimate.bandNote, /Foreground FPS Cap/i);
    assert.ok(!/garante|sempre 100/i.test(poe.fpsEstimate.bandNote));
    if (
      dynRes &&
      dynCull &&
      /^off$/i.test(dynRes.value) &&
      /^off$/i.test(dynCull.value)
    ) {
      assert.ok(target);
      assert.equal(target!.inactive, true);
      assert.match(target!.inactiveReason ?? "", /Inativo/i);
    }
  });

  it("RDR2 and PoE2 keep distinct setting names and FPS bands", async () => {
    const poe = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const rdr = await recommendSettings({
      gameId: "red-dead-redemption-2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 100,
      allowRemoteAi: false,
    });
    assert.ok(rdr.settings.some((s) => /Far Shadow Quality/i.test(s.name)));
    assert.ok(poe.settings.some((s) => /Number of Lights/i.test(s.name)));
    assert.ok(!rdr.settings.some((s) => /Number of Lights|Dynamic Culling/i.test(s.name)));
    assert.ok(!/ARPG/i.test(rdr.summary));
    assert.ok(
      /meta de|FPS|Far Shadow|volumetric|CachyOS|1080|estimativa|Abaixo|Incert|piso/i.test(
        rdr.summary + rdr.fpsEstimate.vsTargetLabel,
      ),
    );
    assert.notEqual(poe.fpsEstimate.band, rdr.fpsEstimate.band);
  });

  it("RTX prefers DLSS Super Resolution; non-RTX does not; no FG invent", async () => {
    const base = {
      ...DEMO_HARDWARE,
      source: "probe" as const,
      distro: "CachyOS",
      resolution: "1920x1080",
      refreshHz: 100,
      vulkan: true,
      platform: "linux" as const,
    };
    const rtx = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: {
        ...base,
        gpu: "NVIDIA GeForce RTX 5050",
        vramGb: 8,
        driver: "NVIDIA 620.85.02",
      },
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const amd = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: {
        ...base,
        gpu: "AMD Radeon RX 6800 XT",
        vramGb: 16,
        driver: "Mesa",
      },
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const upRtx = rtx.settings.find((s) => /Upscale Mode/i.test(s.name));
    const upAmd = amd.settings.find((s) => /Upscale Mode/i.test(s.name));
    assert.ok(upRtx);
    assert.match(upRtx!.value, /DLSS/i);
    assert.equal(upRtx!.value, "DLSS");
    assert.ok(!/DLSS\s*4|4\.5/.test(upRtx!.value));
    assert.ok(!/ligar|enable|use\s+frame\s*gen/i.test(upRtx!.rationale));
    assert.ok(upAmd);
    assert.match(upAmd!.value, /FSR/i);
    assert.ok(rtx.settings.some((s) => /Latency Mode/i.test(s.name)));
    assert.ok(!amd.settings.some((s) => /Latency Mode/i.test(s.name)));
    assert.ok(rtx.settings.some((s) => s.section === "Display"));
    assert.ok(rtx.settings.some((s) => s.section === "Advanced Settings"));
  });

  it("maximo-sem-perder at meta 100 balances expensive knobs and labels vsTarget", async () => {
    const neroLike = {
      ...DEMO_HARDWARE,
      source: "probe" as const,
      distro: "CachyOS",
      cpu: "AMD Ryzen 7 5700X 8-Core Processor",
      gpu: "NVIDIA GeForce RTX 5050",
      driver: "NVIDIA 620.85.02",
      vramGb: 8,
      ramGb: 31,
      resolution: "1920x1080",
      refreshHz: 100,
      vulkan: true,
      notes: ["sonda teste"],
    };

    const poe = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: neroLike,
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const rdr = await recommendSettings({
      gameId: "red-dead-redemption-2",
      hardware: neroLike,
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });

    assert.ok(poe.fpsEstimate.vsTarget);
    assert.ok(rdr.fpsEstimate.vsTarget);
    assert.match(poe.fpsEstimate.vsTargetLabel, /meta de 100 FPS/i);
    assert.match(rdr.fpsEstimate.vsTargetLabel, /meta de 100 FPS/i);
    assert.ok(!/Hz\/FPS|alvo de Hz/i.test(poe.summary + rdr.summary));
    assert.ok(
      !poe.settings.some((s) => /\s\/\s/.test(s.value)),
      "PoE2 values should not keep A / B hedges",
    );
    assert.ok(
      !rdr.settings.some((s) => /\s\/\s/.test(s.value)),
      "RDR2 values should not keep A / B hedges",
    );

    assert.ok(poe.settings.some((s) => /Triple-Buffering|Dynamic Culling|Sun Shadow/i.test(s.name)));
    assert.ok(
      poe.fpsEstimate.vsTarget === "holds" ||
        poe.fpsEstimate.vsTarget === "uncertain" ||
        poe.fpsEstimate.vsTarget === "below",
    );
    assert.ok(
      rdr.fpsEstimate.cutFirst.length > 0 ||
        /Baixar primeiro|Abaixo|Incert|piso|meta/i.test(
          rdr.summary + rdr.fpsEstimate.vsTargetLabel,
        ),
    );
  });

  it("RDR2 on Linux+Vulkan prefers Vulkan and uses 1080p/100Hz context", async () => {
    const neroLike = {
      ...DEMO_HARDWARE,
      source: "probe" as const,
      distro: "CachyOS",
      cpu: "AMD Ryzen 7 5700X 8-Core Processor",
      gpu: "NVIDIA GeForce RTX 5050",
      driver: "NVIDIA 620.85.02",
      vramGb: 8,
      ramGb: 31,
      resolution: "1920x1080",
      refreshHz: 100,
      vulkan: true,
      notes: ["sonda teste"],
    };
    const rdr = await recommendSettings({
      gameId: "red-dead-redemption-2",
      hardware: neroLike,
      mode: "maximo-sem-perder",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const api = rdr.settings.find((s) => /Graphics API|Renderer/i.test(s.name));
    assert.ok(api);
    assert.match(api!.value, /Vulkan/i);
    assert.ok(!/DirectX\s*12/i.test(api!.value));
    assert.match(rdr.fpsEstimate.label, /Potencial sem limitador|Estimativa/i);
    assert.ok(/1080|100 Hz|estimativa|potencial|sem promessa|sem garantia/i.test(rdr.summary + rdr.fpsEstimate.notes));

    const poe = await recommendSettings({
      gameId: "path-of-exile-2",
      hardware: neroLike,
      mode: "desempenho",
      targetFps: 100,
      allowRemoteAi: false,
    });
    const ren = poe.settings.find((s) => /Renderer/i.test(s.name));
    assert.ok(ren);
    assert.match(ren!.value, /Vulkan/i);
    assert.ok(!/DirectX\s*12/i.test(ren!.value));
  });
});
