import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["all-the-cities", "@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: { "/**": ["./node_modules/all-the-cities/cities.pbf"] },
  // CV and proof uploads go through server actions. 4 MB files plus form overhead.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
};
export default config;
