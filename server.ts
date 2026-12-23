import { site } from "./site.ts";
import express from "express";
import { createServer } from "node:http";
import { attachGame } from "./multiplayer.ts";
import { blockedAgent } from "./crawler.ts";
const app = express();
app.use((req, res, next) => {
  if (req.path !== "/robots.txt" && blockedAgent(req.get("user-agent"))) {
    res.set("Cache-Control", "no-store").sendStatus(403);
    return;
  }
  next();
});
app.use(express.static("dist"));
app.get([site.routes.privacy,site.routes.support,site.routes.room+":code"], (_, res) =>
  res.sendFile("index.html", { root: "dist" }),
);
const http = createServer(app);
attachGame(http);
http.listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || "127.0.0.1",
  () => console.log("Scrawl ready"),
);
