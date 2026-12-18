import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Projenin mevcut AI kurallarını ve C'deki sürüm kararını koru.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
