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
    assert.equal(result.fpsEstimate.label, "Estimativa (não medido)");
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
    assert.ok(result.settings.some((s) => /Shadow|Light|Upscaler|Renderer/i.test(s.name)));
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
    assert.ok(result.settings.some((s) => /Far Shadow|Volumetric|Texture/i.test(s.name)));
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
    assert.equal(est.label, "Estimativa (não medido)");
    assert.equal(est.method, "heuristic-settings-v1");
    assert.ok(est.min >= 20);
    assert.ok(est.max > est.min);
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
    assert.ok(rdr.settings.some((s) => /Far Shadow/i.test(s.name)));
    assert.ok(poe.settings.some((s) => /Number of Lights/i.test(s.name)));
    assert.ok(!rdr.settings.some((s) => /Number of Lights|Engine Multithreading/i.test(s.name)));
    assert.ok(!/ARPG/i.test(rdr.summary));
    assert.ok(/mundo aberto|Far Shadow|volumetric|RAGE|texturas/i.test(rdr.summary));
    assert.notEqual(poe.fpsEstimate.band, rdr.fpsEstimate.band);
  });
});
