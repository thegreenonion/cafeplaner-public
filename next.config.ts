import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Turbopack Konfiguration (Next.js 16 default)
  turbopack: {
    // Projekt-Root für Turbopack (vermeidet workspace-root Erkennung)
    root: '.',
    // Ignoriere mysql_data und uploads beim File Watching
    resolveAlias: {},
  },
};

export default nextConfig;
