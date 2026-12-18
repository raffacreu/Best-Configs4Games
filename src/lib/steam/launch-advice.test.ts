import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEMO_HARDWARE } from "../hardware";
import { buildSteamLaunchAdvice } from "./launch-advice";
import { recommendSettings } from "../recommend";

describe("buildSteamLaunchAdvice", () => {
  it("Linux + AppID: empty launch field, ProtonDB link, no invented flags", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Hades II",
      steamAppId: 1145350,
      hardware: { ...DEMO_HARDWARE, platform: "linux" },
      allowNetwork: false,
    });
    assert.equal(advice.steamAppId, 1145350);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.equal(advice.launchOptionsField.value, "");
    assert.equal(advice.gameArgv.verified, false);
    assert.equal(advice.valveEnv.suggested, null);
    assert.match(advice.protondb.url, /1145350/);
    assert.ok(!/waitforpreload|nologo|PROTON_ENABLE/i.test(advice.launchOptionsField.value));
  });

  it("sem AppID: explains empty and does not invent", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Jogo Sem Steam",
      steamAppId: null,
      hardware: { ...DEMO_HARDWARE, platform: "linux" },
      allowNetwork: false,
    });
    assert.equal(advice.steamAppId, null);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.match(advice.launchOptionsField.explanation, /AppID/i);
    assert.equal(advice.gameArgv.suggested, null);
  });

  it("Windows: Proton N/A, empty unless verified argv", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Any Game",
      steamAppId: 570,
      hardware: { ...DEMO_HARDWARE, platform: "windows" },
      allowNetwork: false,
    });
    assert.match(advice.protonTool.label, /Windows/i);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.equal(advice.valveEnv.suggested, null);
  });
});

describe("recommendSettings includes steamLaunch for dynamic titles", () => {
  it("generic pack by name still returns steamLaunch section", async () => {
    const result = await recommendSettings({
      gameName: "Hades II",
      steamAppId: 1145350,
      hardware: { ...DEMO_HARDWARE, platform: "linux", distro: "CachyOS" },
      mode: "desempenho",
      targetFps: 60,
      allowRemoteAi: false,
    });
    assert.ok(result.steamLaunch);
    assert.equal(result.steamLaunch!.steamAppId, 1145350);
    assert.equal(result.steamLaunch!.launchOptionsField.emptyRecommended, true);
  });
});
