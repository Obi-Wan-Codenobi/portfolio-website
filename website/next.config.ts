import type { NextConfig } from "next";
import { RECRUITER_HOST } from "./src/lib/recruiter";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["@react-pdf/renderer"],
  async headers() {
    const noFraming = [
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Frame-Options", value: "DENY" },
    ];
    return [
      {
        source: "/v/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          ...noFraming,
        ],
      },
      { source: "/studio/videos", headers: noFraming },
      { source: "/studio/videos/:path*", headers: noFraming },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", has: [{ type: "host", value: RECRUITER_HOST }], destination: "/recruiter" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
