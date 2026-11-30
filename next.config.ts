import path from "node:path";
import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // A stray package.json higher up the tree must not become the workspace root.
  turbopack: { root: path.resolve(__dirname) },
  images: {
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/avatars/**", supabaseUrl)] : [],
  },
};

export default nextConfig;
