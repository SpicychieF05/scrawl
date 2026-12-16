import express from "express";
import { createServer } from "node:http";
import { attachGame } from "./multiplayer.ts";
const app = express();
app.use(express.static("dist"));
app.get(["/support", "/room/:code"], (_, res) =>
  res.sendFile("index.html", { root: "dist" }),
);
const http = createServer(app);
attachGame(http);
http.listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || "127.0.0.1",
  () => console.log("Scrawl ready"),
);
