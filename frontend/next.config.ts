//It allows us to customize how our Next.js application works.
//allowedDevOrigins specifies which development origins are allowed to access the Next.js development server

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
  ],
};

export default nextConfig;

