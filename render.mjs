import { createServer } from "vite";
import { chromium } from "playwright";
import fs from "node:fs";
const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { host: "127.0.0.1", port: 49198, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:49198");
  await p.waitForSelector(".logo");
  for (const [mode, file] of [
    ["banner", "banner"],
    ["preview", "painter"],
  ]) {
    const png = await p.evaluate(async (mode) => {
      const { Figure, card } = await import("/src/Share.tsx");
      const { createRoot } = (
        await import("/node_modules/.vite/deps/react-dom_client.js")
      ).default;
      const { createElement } = (
        await import("/node_modules/.vite/deps/react.js")
      ).default;
      const el = document.createElement("div");
      document.body.append(el);
      createRoot(el).render(
        createElement(Figure, { paint: true, look: [2, 0, 1, 1] }),
      );
      await new Promise((r) => setTimeout(r, 300));
      return card(el, mode);
    }, mode);
    fs.writeFileSync(
      "public/" + file + ".png",
      Buffer.from(png.split(",")[1], "base64"),
    );
  }
} finally {
  await browser.close();
  await server.close();
}
