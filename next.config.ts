import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Firebase Hosting serves a static site from `out/` (see firebase.json).
  // This app is 100% client-side (Firebase client SDK for auth/Firestore),
  // so a full static export is compatible — dynamic routes under
  // dashboard/menu/[id] and dashboard/orders/[id] opt out of real build-time
  // pre-rendering via `generateStaticParams` returning a single placeholder
  // entry (`[{ id: 'placeholder' }]`, required since static export needs at
  // least one param per dynamic segment) and are instead rendered
  // client-side at runtime.
  output: "export",
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
