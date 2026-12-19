import { Room } from "./game.ts";
import type { Op } from "./src/shared.ts";
import { svgPathProperties } from "svg-path-properties";
import { book } from "./data/bot/site-data.ts";
function sketch(word: string) {
  const ops: Op[] = [];
  for (const line of book[word]) {
    const path = new svgPathProperties(line.slice(line.indexOf("M")));
    const length = path.getTotalLength(),
      n = Math.ceil(length / 2);
    let prev: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAtLength((length * i) / n);
      const point = [Math.round(125 + p.x * 5.5), Math.round(25 + p.y * 5.5)];
      if (i)
        ops.push({
          start: i === 1,
          points: [...prev, ...point],
          size: 2,
          color: parseInt(line) || 0,
          tool: "pen",
          height: 600,
          t: 0,
        });
      prev = point;
    }
  }
  return ops;
}
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export class BotRoom extends Room {
  pool: string[] = [];
  brain: Record<string, { next: number; mistakes: string[] }> = {};
  started = 0;
  #cached?: { word: string; ops: Op[] };
  get botDrawing() {
    return this.players.some((p) => p.id === this.drawer && p.bot);
  }
  override choose(i: number) {
    if (!this.botDrawing) return super.choose(i);
    if (!this.pool.length) this.pool = Object.keys(book);
    const word = pick(this.pool);
    this.pool = this.pool.filter((w) => w !== word);
    this.choices = [word];
    super.choose(0);
  }
  override next() {
    this.brain = {};
    this.started = 0;
    super.next();
  }
  get botDelay() {
    if (this.trial || !this.players.some((p) => p.bot) || !this.humans.length)
      return 0;
    if (this.phase === "pick" && this.botDrawing) return 1200;
    if (this.phase !== "draw") return 0;
    if (this.botDrawing && Date.now() - this.deadline + this.duration < 14500)
      return 150;
    return this.ops.length &&
      this.players.some(
        (p) => p.bot && p.id !== this.drawer && !this.hits[p.id],
      )
      ? 700
      : 0;
  }
  playBots(now: number) {
    if (!this.botDelay) return;
    if (this.phase === "pick") {
      if (this.deadline - now <= this.settings.choiceTime * 1000 - 1200)
        this.choose(0);
      return;
    }
    const elapsed = now - this.deadline + this.duration;
    let progress = 0;
    if (this.botDrawing) {
      if (this.#cached?.word !== this.word)
        this.#cached = { word: this.word, ops: sketch(this.word) };
      const ops = this.#cached.ops;
      for (
        let i = this.ops.length;
        i < ops.length && i < (ops.length * elapsed) / 14000;
        i++
      )
        this.ink(ops[i]);
      progress = this.ops.length / ops.length;
    }
    if (!this.ops.length || this.ops.at(-1)?.tool === "clear") {
      this.started = 0;
      return;
    }
    this.started ||= elapsed;
    const age = elapsed - this.started;
    if (!this.botDrawing)
      progress = Math.min(1, this.ops.length / 75 + age / 30000);
    for (const player of this.players) {
      if (!player.bot) continue;
      const level = ["Normal", "Mid", "High"].indexOf(player.bot);
      const b = (this.brain[player.id] ??= { next: 0, mistakes: [] });
      if (
        player.id === this.drawer ||
        this.hits[player.id] ||
        this.phase !== "draw"
      )
        continue;
      if (!b.next) b.next = [5800, 4200, 2600][level] + Math.random() * 2300;
      if (age < b.next) continue;
      b.next = age + [6500, 5000, 3300][level] + Math.random() * 2000;
      const correct =
        Math.random() < [0.26, 0.51, 0.82][level] * (0.25 + 0.75 * progress);
      const wrong = pick(
        Object.keys(book).filter(
          (w) => w !== this.word && !b.mistakes.includes(w),
        ),
      );
      if (!correct && wrong) b.mistakes.push(wrong);
      this.guess(player, correct || !wrong ? this.word : wrong);
    }
  }
}
