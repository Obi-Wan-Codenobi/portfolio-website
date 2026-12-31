import type { NextConfig } from "next";
import { RECRUITER_HOST } from "./src/lib/recruiter";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["@react-pdf/renderer"],
  async headers() {
    return [
      {
        source: "/v/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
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
