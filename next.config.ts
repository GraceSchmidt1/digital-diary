import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Lets a phone on the same Wi-Fi use the dev server: DEV_ORIGIN=<your-mac-ip> npm run dev
  allowedDevOrigins: process.env.DEV_ORIGIN ? [process.env.DEV_ORIGIN] : [],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
