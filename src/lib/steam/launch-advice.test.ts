import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEMO_HARDWARE } from "../hardware";
import { buildSteamLaunchAdvice } from "./launch-advice";
import { recommendSettings } from "../recommend";

describe("buildSteamLaunchAdvice", () => {
  it("Linux + Proton title: empty default + PROTON_LOG + MangoHud selectable", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Hades II",
      steamAppId: 1145350,
      hardware: { ...DEMO_HARDWARE, platform: "linux", mangoHud: true },
      allowNetwork: true,
    });
    assert.equal(advice.steamAppId, 1145350);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.equal(advice.launchOptionsField.value, "");
    assert.equal(advice.runMode, "proton");
    const empty = advice.options.find((o) => o.kind === "empty");
    const protonLog = advice.options.find((o) => o.kind === "proton-log");
    const mango = advice.options.find((o) => o.kind === "mangohud");
    assert.ok(empty?.defaultSelected);
    assert.equal(protonLog?.applicable, true);
    assert.equal(protonLog?.value, "PROTON_LOG=1 %command%");
    assert.ok(protonLog?.warning);
    assert.equal(mango?.applicable, true);
    assert.equal(mango?.value, "mangohud %command%");
    assert.ok(!/waitforpreload|nologo|PROTON_ENABLE/i.test(advice.launchOptionsField.value));
  });

  it("Linux native (CS2): MangoHud on, PROTON_LOG off, -console verified", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Counter-Strike 2",
      steamAppId: 730,
      hardware: { ...DEMO_HARDWARE, platform: "linux", mangoHud: true },
      allowNetwork: true,
    });
    assert.equal(advice.runMode, "native");
    const protonLog = advice.options.find((o) => o.kind === "proton-log");
    const mango = advice.options.find((o) => o.kind === "mangohud");
    const argv = advice.options.find((o) => o.kind === "game-argv");
    assert.equal(protonLog?.applicable, false);
    assert.equal(mango?.applicable, true);
    assert.ok(argv?.applicable);
    assert.match(argv!.value, /-console/);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
  });

  it("sem AppID: empty default; diagnostic options stay cautious", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Jogo Sem Steam",
      steamAppId: null,
      hardware: { ...DEMO_HARDWARE, platform: "linux", mangoHud: true },
      allowNetwork: false,
    });
    assert.equal(advice.steamAppId, null);
    assert.equal(advice.runMode, "unknown");
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.match(advice.launchOptionsField.explanation, /AppID|vazio/i);
    const argv = advice.options.find((o) => o.kind === "game-argv");
    assert.equal(argv, undefined);
  });

  it("Windows: Proton/MangoHud off; empty unless verified argv", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Any Game",
      steamAppId: 570,
      hardware: {
        ...DEMO_HARDWARE,
        platform: "windows",
        mangoHud: false,
      },
      allowNetwork: false,
    });
    assert.equal(advice.runMode, "windows");
    assert.match(advice.protonTool.label, /Windows/i);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
    assert.equal(
      advice.options.find((o) => o.kind === "proton-log")?.applicable,
      false,
    );
    assert.equal(
      advice.options.find((o) => o.kind === "mangohud")?.applicable,
      false,
    );
  });

  it("MangoHud ausente: opção não aplicável", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Hades II",
      steamAppId: 1145350,
      hardware: { ...DEMO_HARDWARE, platform: "linux", mangoHud: false },
      allowNetwork: false,
    });
    assert.equal(
      advice.options.find((o) => o.kind === "mangohud")?.applicable,
      false,
    );
  });

  it("PoE1 AppID: verified --waitforpreload selectable, still empty default", async () => {
    const advice = await buildSteamLaunchAdvice({
      gameName: "Path of Exile",
      steamAppId: 238960,
      hardware: { ...DEMO_HARDWARE, platform: "linux", mangoHud: true },
      allowNetwork: false,
    });
    const argv = advice.options.find((o) => o.kind === "game-argv");
    assert.ok(argv?.applicable);
    assert.match(argv!.value, /waitforpreload/);
    assert.equal(advice.launchOptionsField.emptyRecommended, true);
  });
});

describe("recommendSettings includes steamLaunch for dynamic titles", () => {
  it("generic pack by name still returns steamLaunch section", async () => {
    const result = await recommendSettings({
      gameName: "Hades II",
      steamAppId: 1145350,
      hardware: {
        ...DEMO_HARDWARE,
        platform: "linux",
        distro: "CachyOS",
        mangoHud: true,
      },
      mode: "desempenho",
      targetFps: 60,
      allowRemoteAi: false,
    });
    assert.ok(result.steamLaunch);
    assert.equal(result.steamLaunch!.steamAppId, 1145350);
    assert.equal(result.steamLaunch!.launchOptionsField.emptyRecommended, true);
    assert.ok(
      result.steamLaunch!.options.some(
        (o) => o.kind === "proton-log" && o.applicable,
      ),
    );
  });
});
