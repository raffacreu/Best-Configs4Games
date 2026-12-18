import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Portable Node server for GitHub Release tarball (APIs need runtime).
  output: "standalone",
};

export default nextConfig;
