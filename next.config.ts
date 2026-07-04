import path from "path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Firebase Hosting serves a static site from `out/` (see firebase.json).
// This app is 100% client-side (Firebase client SDK for auth/Firestore),
// so a full static export is compatible for PRODUCTION BUILDS — dynamic
// routes under dashboard/menu/[id] and dashboard/orders/[id] opt out of
// real build-time pre-rendering via `generateStaticParams` returning a
// single placeholder entry (`[{ id: 'placeholder' }]`, required since
// static export needs at least one param per dynamic segment) and are
// instead rendered client-side at runtime.
//
// `output: 'export'` must NOT apply during `next dev`: Next.js enforces
// generateStaticParams' param list as the only valid params for a dynamic
// route under static export, so visiting a real id (not the placeholder)
// while the dev server has this config hard-crashes with "missing param
// ... in generateStaticParams()". Only the production build (`next build`,
// used by `npm run deploy`) needs the export output; local dev should
// render dynamic routes normally.
export default function nextConfig(phase: string): NextConfig {
  return {
    ...(phase === PHASE_DEVELOPMENT_SERVER ? {} : { output: "export" as const }),
    turbopack: {
      root: path.join(__dirname),
    },
  };
}
