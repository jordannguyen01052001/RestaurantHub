import path from "path";
import type { NextConfig } from "next";

// Deployed to Vercel (see README's Deployment section), which runs the full Next.js
// server — no static export needed. This also means dynamic routes
// (dashboard/menu/[id], dashboard/orders/[id]) and the /api/activate-staff Route Handler
// work normally without the generateStaticParams placeholder workaround a static-export
// deployment would have required.
const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
