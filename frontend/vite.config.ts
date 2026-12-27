import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import vercel from "../vercel.json" with { type: "json" };

// The local preview sends the same security headers as the live site, so the browser tests check them.
const securityHeaders = Object.fromEntries(vercel.headers[0]!.headers.map(({ key, value }) => [key, value]));

export default defineConfig({
  server: {
    port: 5173,
    // The API compares the address of the page with its own, so it must see the address that the browser used.
    proxy: { "/api": { target: "http://localhost:3001", changeOrigin: false } },
  },
  preview: { headers: securityHeaders },
  // Small files would otherwise become `data:` addresses, which the security headers do not allow.
  build: { assetsInlineLimit: 0 },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
