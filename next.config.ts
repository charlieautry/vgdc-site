import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  // the home page compares event times against this until the browser takes
  // over with the real clock (see useNow in app/page.tsx)
  env: {
    NEXT_PUBLIC_BUILT_AT: String(Date.now()),
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
