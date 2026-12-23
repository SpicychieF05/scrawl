import { site } from "./site.ts";
import { defineConfig } from "vite";
import { attachGame } from "./multiplayer.ts";
export default defineConfig({
  plugins: [
    {
      name: "scrawl-game",
      transformIndexHtml(html) {
        const tags: Record<string, string> = {
          SOCIAL: site.name + " \u00b7 " + site.home.tagline,
          TITLE: site.meta.title,
          DESCRIPTION: site.meta.description,
          ALT: site.meta.alt,
          IMAGE: new URL(site.meta.image, site.links.game).href,
          BANNER: new URL(site.meta.banner, site.links.game).href,
        };
        return html.replace(/__SITE_([A-Z]+)__/g, (_, key) =>
          tags[key]
            .replaceAll("&", "&amp;")
            .replaceAll('"', "&quot;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;"),
        );
      },
      configureServer(server) {
        if (server.httpServer) attachGame(server.httpServer);
      },
      configurePreviewServer(server) {
        attachGame(server.httpServer);
      },
    },
  ],
});
