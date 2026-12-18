import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { recommendSettings } from "./recommend";
import { DEMO_HARDWARE } from "./hardware";

describe("recommendSettings", () => {
  it("returns desempenho settings aimed at target FPS for Cyberpunk", () => {
    const result = recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 120,
    });
    assert.equal(result.mode, "desempenho");
    assert.equal(result.targetFps, 120);
    assert.ok(result.settings.length >= 6);
    assert.ok(result.settings.some((s) => /Ray Tracing/i.test(s.name)));
    assert.match(result.summary, /120/);
  });

  it("maximo-sem-perder prefers refresh-aligned target", () => {
    const result = recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "maximo-sem-perder",
    });
    assert.equal(result.targetFps, 120);
    assert.ok(result.settings.some((s) => /FSR|DLSS/i.test(s.name)));
  });

  it("maximo-grafico ignores FPS target", () => {
    const result = recommendSettings({
      gameId: "cyberpunk-2077",
      hardware: DEMO_HARDWARE,
      mode: "maximo-grafico",
      targetFps: 240,
    });
    assert.equal(result.targetFps, 0);
    assert.ok(/beleza|máxim|Psycho|path/i.test(result.summary));
  });

  it("works for other catalog games", () => {
    const result = recommendSettings({
      gameId: "cs2",
      hardware: DEMO_HARDWARE,
      mode: "desempenho",
      targetFps: 240,
    });
    assert.equal(result.targetFps, 240);
    assert.ok(result.settings.length >= 5);
  });
});
