import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

loadEnvConfig(process.cwd());

// Uploaded listing photographs come from this project's Supabase Storage.
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;
const local = supabase !== null && ["127.0.0.1", "localhost"].includes(supabase.hostname);

// Sent with every response. Vercel adds HSTS itself. The policy restricts framing, plugins and
// form targets; it does not restrict scripts, which would need a per-request nonce.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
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
