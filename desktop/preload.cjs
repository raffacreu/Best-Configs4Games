/**
 * Minimal preload — keeps renderer isolated; room for future native bridges.
 */
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("bcgDesktop", {
  isDesktop: true,
  platform: process.platform,
});
