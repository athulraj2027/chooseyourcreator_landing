import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  // Tunnel hosts (ngrok / cloudflared) used to test OAuth providers that require HTTPS redirect URIs.
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev", "*.trycloudflare.com"],
};

export default config;
