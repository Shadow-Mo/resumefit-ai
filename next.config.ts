import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // pdf-parse (pdfjs) and mammoth rely on Node APIs that break when bundled;
  // load them from node_modules at runtime instead.
  serverExternalPackages: ["pdf-parse", "mammoth"],
};

export default nextConfig;
