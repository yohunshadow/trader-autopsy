import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/card/[slug]": ["./src/app/api/card/fonts/**"],
    "/api/card/[slug]/[id]": ["./src/app/api/card/fonts/**"],
  },
};

export default nextConfig;
