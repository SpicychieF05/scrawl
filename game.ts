import {site} from "./site.ts";
// Shared by the Worker, Node and private in-browser matches.
function randomInt(max: number) {
  const limit = 2 ** 32 - (2 ** 32 % max);
  let n: number;
  do {
    n = crypto.getRandomValues(new Uint32Array(1))[0];
  } while (n >= limit);
  return n % max;
}
export interface Peer {
  emit(event: string, ...args: unknown[]): void;
  disconnect(): void;
}
import {
  initial,
  palette,
  sizes,
  type Player,
  type Settings,
  type Chat,
  type Art,
  type Phase,
  type View,
  type Op,
} from "./src/shared.ts";
import { topics } from "./src/shared.ts";
import { packs, words } from "./data/human/site-data.ts";

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim()
    .replace(/ +/g, " ");
export function close(a: string, b: string) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length
      ? a.slice(i + 1) === b.slice(i)
      : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
export const points = (remaining: number, total: number) =>
  Math.max(100, Math.round(100 + 400 * Math.min(1, remaining / total)));
const sample = <T>(list: T[]) => list[randomInt(list.length)];
const limit = (n: number, max: number) =>
  Number.isInteger(n) && n >= 0 && n <= max;
export const customWords = (s: string) => [
  ...new Set(
    s
      .toLowerCase()
      .split(/[,\n]/)
      .map((w) => w.trim().replace(/ +/g, " "))
      .filter((w) => /^[a-z][a-z -]{0,26}[a-z]$/.test(w)),
  ),
];
export class Room {
  players: Player[] = [];
  finalScores: Player[] | null = null;
  sockets = new Map<string, Peer>();
  keys = new Map<string, string>();
  code: string;
  settings = { ...initial };
  lastStanding = "";
  creator = "";
  host = "";
  phase: Phase = "lobby";
  deadline = 0;
  round = 0;
  turn = 0;
  queue: string[] = [];
  drawer = "";
  artist = "";
  word = "";
  choices: string[] = [];
  used = new Set<string>();
  hits: Record<string, number> = {};
  votes: Record<string, number> = {};
  chat: Chat[] = [];
  ops: Op[] = [];
  gallery: (Art & { turn: number })[] = [];
  reveals: number[] = [];
  mask = "";
  lone = 0;
  touched = Date.now();
  constructor(code: string) {
    this.code = code;
  }
  ballots: Record<string, Record<string, number>> = {};
  cooldown: Record<string, number> = {};
  trial?: View["trial"];
  banned: string[] = [];
  resume(now: number) {
    if (!this.trial) return;
    if (this.deadline) this.deadline += now - this.trial.start;
    this.trial = undefined;
    if (this.phase === "draw")
      this.sockets.get(this.drawer)?.emit("history", this.turn, this.ops);
  }
  moderate(p: Player, id: string, kind: string, now: number) {
    if (p.bot || this.players.some((q) => q.id === id && q.bot)) return;
    const peer = this.sockets.get(p.id);
    if (this.trial) {
      const t = this.trial;
      if (t.id !== id || p.id === id) return;
      if (kind === "veto") {
        this.resume(now);
        this.cooldown[id] = now + 120000;
        this.message(p.name + " cancelled the kick.");
        for (const s of this.sockets.values())
          s.emit("notice", p.name + " cancelled the kick.");
      } else if (kind === "confirm") {
        if (!t.yes.includes(p.id)) t.yes.push(p.id);
        if (this.present.every((q) => q.id === id || t.yes.includes(q.id)))
          return this.expel(now);
      }
      return this.sync();
    }
    if (
      kind !== "ballot" ||
      p.id === id ||
      !this.online.some((q) => q.id === id) ||
      this.phase === "end"
    )
      return;
    if (this.present.length < 3)
      return peer?.emit(
        "notice",
        "Voting needs at least three online players.",
      );
    if (this.cooldown[id] > now)
      return peer?.emit(
        "notice",
        "Voting is on cooldown for " +
          Math.ceil((this.cooldown[id] - now) / 1000) +
          "s.",
      );
    const votes = (this.ballots[id] ??= {});
    if (votes[p.id]) {
      delete votes[p.id];
      peer?.emit("notice", "Vote withdrawn");
    } else {
      votes[p.id] = now + 60000;
      peer?.emit("notice", "Vote recorded");
    }
    if (
      Object.keys(votes).length >= Math.ceil((this.present.length - 1) * 0.6)
    ) {
      this.trial = { id, start: now, end: now + 10000, yes: [] };
      this.ballots = {};
    }
    this.sync();
  }
  expel(now: number) {
    const id = this.trial!.id;
    this.resume(now);
    for (const [key, p] of this.keys) if (p === id) this.banned.push(key);
    const peer = this.sockets.get(id);
    peer?.emit("removed", "Removed by room vote.");
    this.remove(id);
    peer?.disconnect?.();
  }
  get humans() {
    return this.players.filter((p) => !p.bot);
  }
  get present() {
    return this.online.filter((p) => !p.bot);
  }
  get participants() {
    return this.code ? this.present : this.online;
  }
  addBot(level: number) {
    const count = this.players.length - this.humans.length;
    if (
      count >= (this.code ? 2 : 3) ||
      !this.host ||
      ![0, 1, 2].includes(level)
    )
      return;
    const i = [0, 1, 2].find((i) => !this.keys.has("bot" + i))!;
    this.join(
      { emit() {}, disconnect() {} },
      "bot" + i,
      site.home.botNames[i],
      [
        [2, 0, 1, 1],
        [3, 1, 2, 2],
        [1, 0, 3, 0],
      ][i],
      ["Normal", "Mid", "High"][level],
    );
  }
  get online() {
    return this.players.filter((p) => !p.away);
  }
  get up() {
    return Object.values(this.votes).filter((x) => x === 1).length;
  }
  get down() {
    return Object.keys(this.votes).length - this.up;
  }
  get active() {
    return this.phase !== "lobby" && this.phase !== "end";
  }
  get duration() {
    return this.settings.time * 1000;
  }
  join(socket: Peer, key: string, name: string, look: number[], bot?: string) {
    if (this.banned.includes(key)) return "Removed by room vote.";
    let p = this.players.find((p) => this.keys.get(key) === p.id);
    if (!p) {
      if (this.trial) return "Room vote in progress. Try again in ten seconds.";
      if (this.settings.lock && this.active) return "This game is locked.";
      if (!bot && this.humans.length >= this.settings.max)
        return "This room is full.";
      const base = name
        .trim()
        .replace(/[^\p{L}\p{N} _!.-]/gu, "")
        .slice(0, 16);
      if (base.length < 2) return "Enter at least two letters or numbers.";
      name = base;
      for (
        let i = 2;
        this.players.some((x) => x.name.toLowerCase() === name.toLowerCase());
        i++
      )
        name = base.slice(0, 13) + " " + i;
      p = {
        id: crypto.randomUUID(),
        bot,
        name,
        look,
        score: 0,
        hits: 0,
        away: 0,
      };
      this.players.push(p);
      this.keys.set(key, p.id);
      this.creator ||= p.id;
      if (!this.host) this.host = p.id;
      this.message(name + " joined");
    }
    const old = this.sockets.get(p.id);
    this.sockets.set(p.id, socket);
    if (old && old !== socket) {
      old.emit("removed", "Your seat is open in another tab.");
      old.disconnect();
    }
    p.away = 0;
    if (this.participants.length > 1) this.lone = 0;
    this.touched = Date.now();
    this.sync();
    socket.emit("history", this.turn, this.ops);
    if (this.phase === "end") socket.emit("gallery", this.gallery);
    return p;
  }
  sync() {
    for (const [me, s] of this.sockets) {
      const drawing = me === this.drawer;
      const view: View = {
        trial: this.trial,
        counts: Object.fromEntries(
          Object.entries(this.ballots).map(([id, b]) => [
            id,
            Object.keys(b).length,
          ]),
        ),
        code: this.code,
        players:
          this.finalScores?.map((p) => ({
            ...p,
            reaction: this.players.find((live) => live.id === p.id)?.reaction,
          })) ?? this.players,
        me,
        lastStanding: this.lastStanding,
        creator: this.creator,
        host: this.host,
        phase: this.phase,
        deadline: this.deadline,
        now: Date.now(),
        round: this.round,
        turn: this.turn,
        drawer: this.drawer,
        settings: {
          ...this.settings,
          custom: me === this.host ? this.settings.custom : "",
        },
        word: drawing || this.phase === "summary" ? this.word : "",
        choices: drawing && this.phase === "pick" ? this.choices : [],
        mask: this.mask,
        hits: this.hits,
        chat: this.chat.filter((c) =>
          c.recipient
            ? c.recipient === me
            : !c.private || this.hits[me] || drawing,
        ),
        up: this.up,
        down: this.down,
        vote: this.votes[me] || 0,
      };
      s.emit("view", view);
    }
  }
  message(
    text: string,
    name = "",
    priv = false,
    result?: Chat["result"],
    recipient?: string,
  ) {
    this.chat.push({ name, text, result, recipient, private: priv });
    if (this.chat.length > 80) this.chat.shift();
  }
  set(phase: Phase, ms = 0) {
    this.phase = phase;
    this.deadline = ms ? Date.now() + ms : 0;
    this.touched = Date.now();
    this.sync();
  }
  configure(s: Settings) {
    if (
      !s ||
      !limit(s.wordCount, 6) ||
      s.wordCount < 2 ||
      !limit(s.choiceTime, 60) ||
      s.choiceTime < 5 ||
      s.choiceTime % 5 ||
      !Array.isArray(s.topics) ||
      s.topics.length > topics.length ||
      !s.topics.every((t) => topics.includes(t)) ||
      !limit(s.rounds, 10) ||
      s.rounds < 1 ||
      !limit(s.time, 180) ||
      s.time < 30 ||
      s.time % 10 ||
      !limit(s.max, 10) ||
      s.max < Math.max(2, this.humans.length) ||
      typeof s.custom !== "string" ||
      s.custom.length > 4000
    )
      return;
    this.settings = {
      wordCount: s.wordCount,
      choiceTime: s.choiceTime,
      topics: [...new Set(s.topics)],
      rounds: s.rounds,
      time: s.time,
      max: s.max,
      custom: s.custom,
      only: !!s.only,
      lock: !!s.lock,
    };
    this.sync();
  }
  reset() {
    this.ballots = {};
    this.trial = undefined;
    this.banned = [];
    this.finalScores = null;
    this.lastStanding = "";
    for (const p of this.players) {
      p.score = p.hits = 0;
    }
    this.round = 0;
    this.queue = [];
    this.gallery = [];
    this.used.clear();
    this.chat = [];
    this.drawer = "";
    this.ops = [];
    this.hits = {};
    this.word = "";
    this.lone = 0;
    this.set("lobby");
  }
  next() {
    this.queue = this.queue.filter((id) =>
      this.online.some((p) => p.id === id),
    );
    if (!this.queue.length) {
      if (this.round >= this.settings.rounds) return this.finish();
      if (!this.online.length) return;
      this.round++;
      this.queue = this.online.map((p) => p.id);
    }
    this.turn++;
    this.drawer = this.queue.shift()!;
    this.artist = this.players.find((p) => p.id === this.drawer)!.name;
    this.ops = [];
    this.chat = [];
    this.hits = {};
    this.votes = {};
    this.word = this.mask = "";
    const custom = customWords(this.settings.custom);
    this.choices = [];
    const themed = this.settings.topics.flatMap((t) => packs[t]);
    const restricted = this.settings.only
      ? custom
      : themed.length
        ? [...themed, ...custom]
        : null;
    const all = restricted ?? [...words.flat(), ...custom];
    const offered = new Set<string>();
    for (let i = 0; i < this.settings.wordCount; i++) {
      const preferred =
        restricted ??
        (i === 0 && custom.length ? custom : words[i % words.length]);
      const available = (w: string) =>
        !offered.has(norm(w)) && !this.used.has(norm(w));
      let pool = preferred.filter(available);
      if (!pool.length) pool = all.filter(available);
      if (!pool.length) {
        this.used.clear();
        for (const key of offered) this.used.add(key);
        pool = all.filter(available);
      }
      if (!pool.length) break;
      const chosen = sample(pool);
      this.choices.push(chosen);
      offered.add(norm(chosen));
      this.used.add(norm(chosen));
    }
    this.set("pick", this.settings.choiceTime * 1000);
  }
  choose(i: number) {
    this.word = this.choices[i];
    this.mask = this.word.replace(/[a-z]/g, "_");
    this.reveals = [];
    const slots = [...this.word].flatMap((c, i) =>
      /[a-z]/.test(c) ? [i] : [],
    );
    const n = slots.length >= 8 ? 3 : slots.length >= 5 ? 2 : 0;
    while (this.reveals.length < n)
      this.reveals.push(slots.splice(randomInt(slots.length), 1)[0]);
    this.set("draw", this.duration);
  }
  guess(p: Player, text: string) {
    text = text.trim().replace(/[\x00-\x1f]/g, " ");
    if (!text || text.length > 80) return;
    if (this.phase === "lobby") {
      this.message(text, p.name);
      this.sync();
      return;
    }
    if (this.phase !== "draw" || Date.now() >= this.deadline) return;
    if (this.hits[p.id] || p.id === this.drawer) {
      this.message(text, p.name, true);
      this.sync();
      return;
    }
    const a = norm(text),
      b = norm(this.word);
    if (a === b) {
      const n = points(this.deadline - Date.now(), this.duration);
      this.hits[p.id] = n;
      p.score += n;
      p.hits++;
      this.message(text, p.name, false, "correct", p.id);
      this.message(p.name + " guessed it!  +" + n);
      if (this.allGuessed()) return this.summary();
    } else if (close(a, b)) {
      this.message(text, p.name, false, "close", p.id);
    } else this.message(text, p.name, false, "wrong");
    this.sync();
  }
  allGuessed() {
    const others = this.online.filter((p) => p.id !== this.drawer);
    return others.length > 0 && others.every((p) => this.hits[p.id]);
  }
  summary() {
    const artist = this.players.find((p) => p.id === this.drawer);
    const earned = Object.values(this.hits);
    if (artist && earned.length) {
      const total =
        this.players.filter((p) => p !== artist && !this.hits[p.id]).length +
        earned.length;
      const avg = earned.reduce((s, n) => s + n, 0) / earned.length;
      const bonus = Math.round((300 * earned.length) / total + (avg - 100) / 2);
      artist.score += bonus;
      this.hits[artist.id] = bonus;
    }
    this.sockets.get(this.drawer)?.emit("history", this.turn, this.ops);
    this.set("summary", 8000);
  }
  archive() {
    if (this.word)
      this.gallery.push({
        turn: this.turn,
        word: this.word,
        artist: this.artist,
        ops: this.ops,
        up: this.up,
        down: this.down,
      });
  }
  finish() {
    this.ballots = {};
    this.trial = undefined;
    this.banned = [];
    if (this.phase === "summary" || this.phase === "draw") this.archive();
    this.finalScores = this.players.map((p) => ({ ...p, away: 0 }));
    this.set("end");
    for (const s of this.sockets.values()) s.emit("gallery", this.gallery);
  }
  remove(id: string) {
    delete this.ballots[id];
    for (const b of Object.values(this.ballots)) delete b[id];
    if (this.trial?.id === id || this.humans.length <= 3)
      this.resume(Date.now());
    this.sockets.delete(id);
    this.players = this.players.filter((p) => p.id !== id);
    for (const [key, value] of this.keys)
      if (value === id) this.keys.delete(key);
    if (this.host === id) {
      const host = this.present[0] || this.humans[0];
      this.host = host?.id || "";
      if (host) {
        this.message(host.name + " is now host");
        this.sockets.get(host.id)?.emit("notice", "You are now host");
      }
    }
    if (!this.humans.length) {
      this.players = [];
      return;
    }
    if (this.phase === "starting" && this.participants.length < 2)
      return this.reset();
    if (
      this.active &&
      this.code &&
      this.humans.length === 1 &&
      this.present.length === 1
    ) {
      this.lastStanding = this.present[0].id;
      return this.finish();
    }
    if (this.drawer === id && this.phase === "draw") this.summary();
    else if (this.drawer === id && this.phase === "pick") this.next();
    else this.sync();
  }
  tick(now: number) {
    let changed = false;
    for (const [id, votes] of Object.entries(this.ballots)) {
      for (const [v, until] of Object.entries(votes))
        if (until <= now || !this.online.some((q) => q.id === v)) {
          delete votes[v];
          changed = true;
        }
      if (
        !Object.keys(votes).length ||
        !this.online.some((q) => q.id === id) ||
        this.present.length < 3
      ) {
        delete this.ballots[id];
        changed = true;
      }
    }
    if (this.trial) {
      if (
        this.present.length < 3 ||
        !this.online.some((q) => q.id === this.trial?.id)
      ) {
        this.resume(now);
        changed = true;
      } else if (now >= this.trial.end) return this.expel(now);
      else return;
    }
    if (changed) this.sync();
    for (const p of this.players)
      if (p.away && now - p.away >= 30000) this.remove(p.id);
    if (!this.active) return;
    if (this.phase === "starting" && this.participants.length < 2)
      return this.reset();
    if (this.participants.length < 2) {
      this.lone ||= now;
      if (now - this.lone >= 30000) {
        this.lastStanding = this.participants[0]?.id ?? "";
        return this.finish();
      }
    } else this.lone = 0;
    if (now >= this.deadline) {
      if (this.phase === "starting") this.next();
      else if (this.phase === "pick")
        this.choose(randomInt(this.choices.length));
      else if (this.phase === "draw") this.summary();
      else if (this.phase === "summary") {
        if (!this.online.length) return;
        this.archive();
        this.word = "";
        this.next();
      }
    } else if (this.phase === "draw") {
      if (this.allGuessed()) return this.summary();
      const elapsed = 1 - (this.deadline - now) / this.duration;
      this.reveals.forEach((pos, i) => {
        if (elapsed >= [0.4, 0.7, 0.85][i] && this.mask[pos] === "_") {
          this.mask =
            this.mask.slice(0, pos) + this.word[pos] + this.mask.slice(pos + 1);
          this.sync();
        }
      });
    }
  }
  ink(o: Op) {
    if (
      !o ||
      (o.mirrorX !== undefined &&
        (o.tool !== "mirror" || !limit(o.mirrorX, 1598))) ||
      (o.mirrorY !== undefined &&
        (o.tool !== "mirror" ||
          !limit(
            o.mirrorY,
            2 * ((this.ops[0]?.height ?? o.height ?? 600) - 1),
          ))) ||
      (o.tool === "remove" &&
        (!o.start ||
          o.points?.length !== 0 ||
          !limit(o.target ?? -1, this.ops.length - 1))) ||
      ![
        "remove",
        "pen",
        "pencil",
        "paintball",
        "brush",
        "eraser",
        "fill",
        "mirror",
        "clear",
        "undo",
      ].includes(o.tool) ||
      (typeof o.color === "string"
        ? !/^#[0-9a-f]{6}$/i.test(o.color)
        : !limit(o.color, palette.length - 1)) ||
      (o.height !== undefined && (!limit(o.height, 1600) || o.height < 240)) ||
      !limit(o.size, sizes.length - 1) ||
      !Array.isArray(o.points) ||
      o.points.length > 128 ||
      o.points.length % 2 ||
      !o.points.every((v, i) =>
        limit(v, i % 2 ? (this.ops[0]?.height ?? o.height ?? 600) - 1 : 799),
      ) ||
      (!o.points.length && !["undo", "clear", "remove"].includes(o.tool))
    )
      return;
    const op = {
      ...(o.mirrorX !== undefined && { mirrorX: o.mirrorX }),
      ...(o.mirrorY !== undefined && { mirrorY: o.mirrorY }),
      target: o.tool === "remove" ? o.target : undefined,
      tool: o.tool,
      height: this.ops[0]?.height ?? o.height ?? 600,
      color: o.color,
      size: o.size,
      points: o.points,
      start: !!o.start,
      t: this.duration - this.deadline + Date.now(),
    };
    this.ops.push(op);
    for (const [id, s] of this.sockets)
      if (id !== this.drawer) s.emit("op", this.turn, op);
  }
}
