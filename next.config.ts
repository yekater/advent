import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  ...(process.env.GITHUB_PAGES === "true" ? { output: "export", basePath: "/advent", images: { unoptimized: true } } : {}),
  ...(process.env.GITHUB_PAGES === "true" ? {} : { async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  } }),
};
export default nextConfig;
