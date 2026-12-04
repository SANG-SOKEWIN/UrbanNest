import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

loadEnvConfig(process.cwd());

// Uploaded listing photographs come from this project's Supabase Storage.
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;
const local = supabase !== null && ["127.0.0.1", "localhost"].includes(supabase.hostname);

const nextConfig: NextConfig = {
  images: {
    // Smaller files where the browser supports AVIF.
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabase
      ? [{ protocol: supabase.protocol === "https:" ? "https" : "http", hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/property-images/**" }]
      : [],
    // Needed only when developing against the local Supabase stack.
    dangerouslyAllowLocalIP: local,
  },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
