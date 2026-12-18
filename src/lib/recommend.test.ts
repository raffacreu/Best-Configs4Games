import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { recommendSettings, recommendSettingsSync } from "./recommend";
import { DEMO_HARDWARE } from "./hardware";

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

  it("works for other catalog games", async () => {
    const result = await recommendSettings({
      gameId: "cs2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 240,
      allowRemoteAi: false,
    });
    assert.equal(result.targetFps, 240);
    assert.ok(result.settings.length >= 5);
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
    assert.ok(result.sources.some((s) => /genérico|generic|Consenso/i.test(s.title + (s.note ?? ""))));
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
