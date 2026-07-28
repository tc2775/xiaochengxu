import { defineConfig, loadEnv, type Plugin } from "vite";
import uni from "@dcloudio/vite-plugin-uni";

/** Fail production builds when API base URL is missing or non-HTTPS / loopback. */
function assertProductionApiBaseUrl(): Plugin {
  return {
    name: "assert-production-api-base-url",
    configResolved(config) {
      if (config.mode !== "production") return;
      const env = loadEnv(config.mode, config.envDir || process.cwd(), "");
      const url = (env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL || "")
        .trim()
        .toLowerCase();
      if (!url.startsWith("https://")) {
        throw new Error(
          "VITE_API_BASE_URL must be set to an https:// API base for production builds.",
        );
      }
      if (
        url.includes("localhost") ||
        url.includes("127.0.0.1") ||
        /^https:\/\/(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(url)
      ) {
        throw new Error(
          "VITE_API_BASE_URL must not use loopback or private LAN hosts in production.",
        );
      }
    },
  };
}

// https://vitejs.dev/config/
// Dev server must stay on loopback only (compensating control for vite GHSA-fx2h / related).
// Do not set host true / 0.0.0.0 / LAN bind; CI must not start this server.
export default defineConfig({
  plugins: [uni(), assertProductionApiBaseUrl()],
  server: {
    host: "127.0.0.1",
    strictPort: false,
  },
  preview: {
    host: "127.0.0.1",
  },
});
