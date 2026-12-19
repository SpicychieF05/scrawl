import { DurableObject } from "cloudflare:workers";
import type { Peer } from "../game.ts";
import { BotRoom as Room } from "../bot-room.ts";
import { action, validProfile } from "../actions.ts";
import type { Op } from "../src/shared.ts";

import { blockedAgent } from "../crawler.ts";
interface Env {
  ASSETS: Fetcher;
  ROOMS: DurableObjectNamespace<RoomObject>;
}
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => alphabet[n % 32],
  ).join("");
}
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (
      url.pathname !== "/robots.txt" &&
      blockedAgent(req.headers.get("User-Agent"))
    )
      return new Response("Forbidden", {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      });
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const target = url.pathname.match(/^\/api\/room\/(new|[A-Z0-9]{6})$/)?.[1];
    if (!target) return new Response("Unknown endpoint", { status: 404 });
    if (req.headers.get("Origin") !== url.origin)
      return new Response("Forbidden", { status: 403 });
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("WebSocket required", { status: 426 });
    const create = target === "new";
    for (let i = 0; i < 4; i++) {
      const code = create ? newCode() : target;
      const room = env.ROOMS.getByName(code);
      const response = await room.fetch(
        new Request(url.origin + "/" + code + (create ? "?create" : ""), req),
      );
      if (response.status !== 409) return response;
    }
    return new Response("Please retry", { status: 503 });
  },
} satisfies ExportedHandler<Env>;

class Client implements Peer {
  messages: number[] = [];
  second = 0;
  count = 0;
  constructor(
    public ws: WebSocket,
    public id = "",
    public until = Date.now() + 12000,
  ) {}
  emit(event: string, ...args: unknown[]) {
    if (this.ws.readyState === WebSocket.OPEN)
      this.ws.send(JSON.stringify([event, ...args]));
    if (event === "removed") this.disconnect();
  }
  disconnect() {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.close(1000);
  }
}

function snapshot({ sockets, ops, keys, used, gallery, ...state }: Room) {
  return {
    ...state,
    keys: [...keys],
    used: [...used],
    gallery: gallery.map(({ ops, ...art }) => art),
  };
}

export class RoomObject extends DurableObject<Env> {
  private room?: Room;
  private clients = new Map<WebSocket, Client>();
  private wake = 0;
  private sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    if (
      !this.sql
        .exec("SELECT name FROM sqlite_master WHERE name='state'")
        .toArray().length
    )
      return;
    const saved = this.sql
      .exec<{ body: string }>("SELECT body FROM state")
      .toArray()[0];
    if (!saved) return;
    const state: ReturnType<typeof snapshot> = JSON.parse(saved.body);
    const drawings = new Map<number, Op[]>();
    for (const row of this.sql.exec<{ turn: number; body: string }>(
      "SELECT turn,body FROM ink ORDER BY rowid",
    )) {
      const ops = drawings.get(row.turn) ?? [];
      ops.push(JSON.parse(row.body));
      drawings.set(row.turn, ops);
    }
    const r = (this.room = Object.assign(new Room(state.code), {
      ...state,
      settings: { ...state.settings, wordCount: state.settings.wordCount ?? 3 },
      keys: new Map(state.keys),
      used: new Set(state.used),
      ops: drawings.get(state.turn) ?? [],
      gallery: state.gallery.map((a) => ({
        ...a,
        ops: drawings.get(a.turn) ?? [],
      })),
    }));
    for (const ws of ctx.getWebSockets()) {
      const { id, until } = ws.deserializeAttachment();
      const client = new Client(ws, id, until);
      this.clients.set(ws, client);
      if (id && r.players.some((p) => p.id === id && !p.away))
        r.sockets.set(id, client);
    }
  }
  fetch(req: Request) {
    const url = new URL(req.url);
    if (url.searchParams.has("create")) {
      if (this.room) return new Response(null, { status: 409 });
      this.room = new Room(url.pathname.slice(1));
      this.sql.exec(
        "CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY,body TEXT); CREATE TABLE IF NOT EXISTS ink(turn INTEGER,body TEXT)",
      );
    }
    const [browser, server] = Object.values(new WebSocketPair());
    if (!this.room || this.clients.size >= 20) {
      server.accept();
      const client = new Client(server);
      client.emit(
        "notice",
        this.room
          ? "This room is full."
          : "Room not found. Check the invite code.",
      );
      client.disconnect();
    } else {
      const client = new Client(server);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ id: "", until: client.until });
      this.clients.set(server, client);
      this.save();
    }
    return new Response(null, { status: 101, webSocket: browser });
  }
  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const c = this.clients.get(ws),
      r = this.room;
    if (!c || !r) return;
    const second = Math.floor(Date.now() / 1000);
    if (c.second !== second) {
      c.second = second;
      c.count = 0;
    }
    if (
      ++c.count >= 100 ||
      typeof message !== "string" ||
      message.length > 16384
    )
      return c.disconnect();
    let packet;
    try {
      packet = JSON.parse(message);
    } catch {
      return c.disconnect();
    }
    if (!Array.isArray(packet)) return c.disconnect();
    const [event, data, value, turn] = packet;
    if (!c.id) {
      if (event !== "join" || !data || !validProfile(data)) {
        c.emit("notice", "Invalid profile");
        return c.disconnect();
      }
      r.tick(Date.now());
      const p = r.join(c, data.key, data.name, data.look);
      if (typeof p === "string") {
        c.emit("notice", p);
        return c.disconnect();
      }
      c.id = p.id;
      ws.serializeAttachment({ id: c.id, until: 0 });
    } else {
      const p = r.players.find((p) => p.id === c.id);
      if (event !== "action" || !p || r.sockets.get(p.id) !== c)
        return c.disconnect();
      const before = r.ops.length,
        mask = r.mask;
      action(r, p, c, c.messages, data, value, turn);
      // Append only the new stroke. Never rewrite an entire gallery per pointer move.
      if (r.turn === turn && r.ops.length > before) {
        this.sql.exec(
          "INSERT INTO ink VALUES(?,?)",
          turn,
          JSON.stringify(r.ops.at(-1)),
        );
        if (mask === r.mask) return;
      }
    }
    this.save();
  }
  webSocketClose(ws: WebSocket) {
    const c = this.clients.get(ws),
      r = this.room;
    this.clients.delete(ws);
    if (!c || !r) return;
    const p = r.players.find((p) => p.id === c.id);
    if (p && r.sockets.get(p.id) === c) {
      p.away = Date.now();
      r.sockets.delete(p.id);
      r.sync();
      r.tick(Date.now());
    }
    this.save();
  }
  webSocketError(ws: WebSocket) {
    this.webSocketClose(ws);
  }
  alarm() {
    this.wake = 0;
    for (const [ws, c] of this.clients)
      if (!c.id && c.until <= Date.now()) {
        c.disconnect();
        this.clients.delete(ws);
      }
    const r = this.room;
    if (r) {
      const now = Date.now();
      r.tick(now);
      const before = r.ops.length;
      r.playBots(now);
      for (const op of r.ops.slice(before))
        this.sql.exec(
          "INSERT INTO ink VALUES(?,?)",
          r.turn,
          JSON.stringify(op),
        );
    }
    this.save();
  }
  private save() {
    const r = this.room;
    if (!r) return;
    const pending = [...this.clients.values()]
      .filter((c) => !c.id)
      .map((c) => c.until);
    const expires = r.touched + 3600000;
    if ((!r.players.length && !pending.length) || expires <= Date.now()) {
      for (const c of this.clients.values()) c.emit("removed", "Room expired.");
      this.clients.clear();
      this.room = undefined;
      this.wake = 0;
      void this.ctx.storage.deleteAlarm();
      void this.ctx.storage.deleteAll();
      return;
    }
    if (r.phase === "lobby" && !r.gallery.length && r.ops.length === 0)
      this.sql.exec("DELETE FROM ink");
    this.sql.exec(
      "INSERT OR REPLACE INTO state VALUES(1,?)",
      JSON.stringify(snapshot(r)),
    );
    const times = [expires, ...pending];
    for (const p of r.players)
      if (!r.trial && p.away) times.push(p.away + 30000);
    for (const b of Object.values(r.ballots)) times.push(...Object.values(b));
    if (r.trial) times.push(r.trial.end);
    else if (r.active) {
      if (r.online.length) times.push(r.deadline);
      if (r.botDelay)
        times.push(
          r.phase === "pick"
            ? r.deadline - r.settings.choiceTime * 1000 + 1200
            : Date.now() + r.botDelay,
        );
      if (r.lone) times.push(r.lone + 30000);
      if (r.phase === "draw")
        r.reveals.forEach((pos, i) => {
          if (r.mask[pos] === "_")
            times.push(r.deadline - r.duration * (1 - [0.4, 0.7, 0.85][i]) + 1);
        });
    }
    const next = Math.max(Date.now() + 1, Math.ceil(Math.min(...times)));
    if (next !== this.wake) {
      this.wake = next;
      void this.ctx.storage.setAlarm(next);
    }
  }
}
