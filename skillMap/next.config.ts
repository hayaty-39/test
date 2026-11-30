import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray package.json higher up the tree must not become the workspace root.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
