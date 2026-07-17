import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/monitor/check": [
      "./node_modules/playwright-core/browsers.json",
    ],
  },
};

export default nextConfig;
