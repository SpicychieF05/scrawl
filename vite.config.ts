import { defineConfig } from "vite";
import { attachGame } from "./multiplayer.ts";
export default defineConfig({
  plugins: [
    {
      name: "scrawl-game",
      configureServer(server) {
        if (server.httpServer) attachGame(server.httpServer);
      },
      configurePreviewServer(server) {
        attachGame(server.httpServer);
      },
    },
  ],
});
