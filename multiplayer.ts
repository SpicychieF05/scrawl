type HttpServer = Server["httpServer"];
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { Room, customWords } from "./game.ts";
import { expressions } from "./src/shared.ts";
import type { Player } from "./src/shared.ts";
export function attachGame(http: HttpServer) {
  const io = new Server(http, {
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
      if (
        typeof key !== "string" ||
        !/^[a-f0-9]{32}$/.test(key) ||
        typeof name !== "string" ||
        !Array.isArray(look) ||
        ![3, 4].includes(look.length) ||
        !look.every(
          (n, i) => Number.isInteger(n) && n >= 0 && n < [8, 5, 5, 3][i],
        )
      )
        return notice("Invalid profile");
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
      const now = Date.now();
      r.tick(now);
      if (turn !== r.turn) return;
      r.touched = now;
      if (kind === "leave") {
        r.remove(p.id);
        room = undefined;
        player = undefined;
        s.emit("removed", "");
        return;
      }
      if (kind === "expression" && expressions.includes(value)) {
        if (p.reaction && p.reaction.until > now + 3000) return;
        p.reaction = { name: value, until: now + 3500 };
        r.sync();
        return;
      }
      if (kind === "chat" && typeof value === "string") {
        messages = messages.filter((t) => now - t < 3000);
        if (messages.length >= 5) return notice("Slow down for a second");
        messages.push(now);
        r.guess(p, value);
      }
      if (
        kind === "vote" &&
        r.phase === "summary" &&
        p.id !== r.drawer &&
        [1, -1].includes(value)
      ) {
        r.votes[p.id] = value;
        r.sync();
      }
      if (p.id === r.drawer) {
        if (kind === "pick" && r.phase === "pick" && [0, 1, 2].includes(value))
          r.choose(value);
        if (kind === "ink" && r.phase === "draw") r.ink(value);
      }
      if (p.id !== r.host) return;
      if (kind === "reset" && r.phase === "end") r.reset();
      if (r.phase !== "lobby") return;
      if (kind === "settings") r.configure(value);
      if (
        kind === "kick" &&
        value !== p.id &&
        r.players.some((x) => x.id === value)
      ) {
        r.sockets.get(value)?.emit("removed", "The host removed you.");
        r.remove(value);
      }
      if (kind === "start" && r.online.length >= 2) {
        if (r.settings.only && customWords(r.settings.custom).length < 3)
          return notice("Add at least three different words");
        r.set("starting", 3000);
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
