import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return ["/guest/:path*", "/track/:path*"].map(source => ({
      source,
      headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
    }));
  },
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
