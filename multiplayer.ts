type HttpServer = Server["httpServer"];
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { BotRoom as Room } from "./bot-room.ts";
import { action, validProfile } from "./actions.ts";
import type { Player } from "./src/shared.ts";
import { blockedAgent } from "./crawler.ts";
export function attachGame(http: HttpServer) {
  const io = new Server(http, {
    allowRequest: (req, done) =>
      done(null, !blockedAgent(req.headers["user-agent"])),
    destroyUpgrade: false,
    maxHttpBufferSize: 16384,
    pingInterval: 5000,
    pingTimeout: 6000,
  });
  const rooms = new Map<string, Room>();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function code() {
    return Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
  }
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, r] of rooms) {
      r.tick(now);
      r.playBots(now);
      if (!r.players.length || now - r.touched > 3600000) {
        rooms.delete(key);
        for (const s of r.sockets.values()) {
          s.emit("removed", "Room expired.");
          s.disconnect();
        }
      }
    }
  }, 150);
  io.on("connection", (s) => {
    let room: Room | undefined, player: Player | undefined;
    let messages: number[] = [],
      events = 0,
      second = 0;
    const notice = (msg: string) => s.emit("notice", msg);
    s.use((_, next) => {
      const now = Math.floor(Date.now() / 1000);
      if (now !== second) {
        second = now;
        events = 0;
      }
      if (++events < 100) next();
      else s.disconnect();
    });
    s.on("join", (data) => {
      if (room || !data) return;
      const { name, look, key, code: target } = data;
      if (!validProfile(data)) return notice("Invalid profile");
      let id = target;
      if (!target) {
        do {
          id = code();
        } while (rooms.has(id));
        rooms.set(id, new Room(id));
      }
      const r = rooms.get(id);
      if (!r) return notice("Room not found. Check the invite code.");
      r.tick(Date.now());
      const p = r.join(s, key, name, look);
      if (typeof p === "string") return notice(p);
      room = r;
      player = p;
    });
    s.on("action", (kind, value, turn) => {
      const r = room,
        p = player;
      if (!r || !p || r.sockets.get(p.id) !== s) return;
      action(r, p, s, messages, kind, value, turn);
      if (!r.sockets.has(p.id)) {
        room = undefined;
        player = undefined;
      }
    });
    s.on("disconnect", () => {
      if (room && player && room.sockets.get(player.id) === s) {
        player.away = Date.now();
        room.sockets.delete(player.id);
        room.sync();
      }
    });
  });
  http.once("close", () => clearInterval(timer));
}
