/**
 * electron-builder drops nested node_modules from extraResources by default.
 * Copy the full Next.js standalone tree into resources/ after pack.
 */
const fs = require("fs");
const path = require("path");

/**
 * @param {import('electron-builder').AfterPackContext} context
 */
exports.default = async function afterPack(context) {
  const projectDir = context.packager.projectDir;
  const src = path.join(projectDir, ".next", "standalone");
  const dest = path.join(context.appOutDir, "resources", "standalone");

  if (!fs.existsSync(path.join(src, "server.js"))) {
    throw new Error(`afterPack: missing Next standalone at ${src}`);
  }

  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true, dereference: true });

  // Ensure static assets (also copied in pack-desktop.sh, but keep pack self-contained).
  const staticSrc = path.join(projectDir, ".next", "static");
  const staticDest = path.join(dest, ".next", "static");
  if (fs.existsSync(staticSrc)) {
    fs.mkdirSync(path.dirname(staticDest), { recursive: true });
    fs.rmSync(staticDest, { recursive: true, force: true });
    fs.cpSync(staticSrc, staticDest, { recursive: true, dereference: true });
  }

  const publicSrc = path.join(projectDir, "public");
  if (fs.existsSync(publicSrc)) {
    fs.cpSync(publicSrc, path.join(dest, "public"), {
      recursive: true,
      dereference: true,
    });
  }

  const nextPkg = path.join(dest, "node_modules", "next", "package.json");
  if (!fs.existsSync(nextPkg)) {
    throw new Error(`afterPack: next package missing under ${dest}/node_modules`);
  }

  console.log(`afterPack: standalone copied (${dest})`);
};
