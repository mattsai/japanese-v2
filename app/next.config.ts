import type { NextConfig } from "next";

// NEXT_PUBLIC_E2E=1 (set by playwright.config.ts) adds test-only *.e2e.tsx routes and exports to
// out-e2e/, so the shipped `out/` never contains them.
const e2e = process.env.NEXT_PUBLIC_E2E === "1";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  ...(e2e ? { distDir: "out-e2e", pageExtensions: ["e2e.tsx", "tsx", "ts", "jsx", "js"] } : {}),
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
