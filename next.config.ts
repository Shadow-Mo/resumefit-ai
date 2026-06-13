import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // unpdf (serverless PDF.js) and mammoth ship their own runtime assets;
  // load them from node_modules at runtime instead of bundling them.
  serverExternalPackages: ["unpdf", "mammoth"],
};

export default nextConfig;
