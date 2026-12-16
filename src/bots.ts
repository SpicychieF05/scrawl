import { Room, type Peer } from "../game";
import { action } from "../actions";
import type { Op, Player } from "./shared";

// Each path is one continuous stroke in a 100 x 100 sketchbook.
const book: Record<string, string[]> = {
  fish: [
    "M20 50Q46 12 77 48L94 31V69L77 52Q46 88 20 50Z",
    "M38 36Q51 50 38 64",
    "M31 46a2 2 0 1 1 4 0a2 2 0 1 1 -4 0",
    "11 M16 36a4 4 0 1 1 8 0a4 4 0 1 1 -8 0",
    "12 M9 23a3 3 0 1 1 6 0a3 3 0 1 1 -6 0",
  ],
  house: [
    "M20 46V85H80V46",
    "6 M10 46L50 12L90 46Z",
    "4 M42 85V59H58V85",
    "11 M25 55H36V67H25Z",
    "11 M64 55H75V67H64Z",
    "M65 24V13H74V32",
    "14 M7 86H94",
  ],
  cat: [
    "M18 45L16 12L38 29Q50 25 62 29L84 12L82 45Q99 83 50 84Q1 83 18 45",
    "M31 48Q35 41 39 48",
    "M61 48Q65 41 69 48",
    "7 M45 55H55L50 61Z",
    "M39 64Q45 72 50 61Q55 72 61 64",
    "M28 58L6 54",
    "M28 65L6 69",
    "M72 58L94 54",
    "M72 65L94 69",
  ],
  rocket: [
    "M34 70Q24 34 50 8Q76 34 66 70Z",
    "6 M33 50Q16 64 19 80L34 70",
    "6 M67 50Q84 64 81 80L66 70",
    "11 M41 39a9 9 0 1 1 18 0a9 9 0 1 1 -18 0",
    "6 M39 24H61",
    "18 M40 72L50 96L60 72",
  ],
  pizza: [
    "4 M14 26Q50 5 86 26L50 91Z",
    "18 M19 35Q50 18 81 35",
    "6 M33 41a6 6 0 1 1 12 0a6 6 0 1 1 -12 0",
    "6 M55 44a6 6 0 1 1 12 0a6 6 0 1 1 -12 0",
    "6 M44 63a6 6 0 1 1 12 0a6 6 0 1 1 -12 0",
  ],
  umbrella: [
    "11 M9 52Q50 -20 91 52Q78 41 64 52Q50 41 36 52Q22 41 9 52",
    "11 M36 51Q36 26 50 16Q64 26 64 51",
    "M50 11V16",
    "M50 47V80Q50 96 34 86V81",
    "12 M18 13L15 21",
    "12 M84 18L81 26",
    "12 M73 68L70 76",
  ],
  tree: [
    "4 M37 90L44 52H56L64 90",
    "14 M42 61C8 69 6 39 24 35C17 15 37 12 42 19C48 0 76 9 73 28C98 29 94 64 58 61Z",
    "4 M49 63L35 43",
    "4 M49 63L66 39",
    "15 M10 91H90",
  ],
  car: [
    "M10 66V50L26 46L39 26H64L80 46L93 50V66H82",
    "M58 66H42",
    "M18 66H10",
    "M18 66a12 12 0 1 1 24 0a12 12 0 1 1 -24 0",
    "M58 66a12 12 0 1 1 24 0a12 12 0 1 1 -24 0",
    "11 M30 46H75",
    "11 M51 27V46",
    "17 M85 55H92",
  ],
  apple: [
    "6 M50 31C6 3 11 81 37 87Q50 82 63 87C89 81 94 3 50 31Z",
    "4 M50 31Q51 15 43 9",
    "14 M50 23Q53 7 76 10Q67 26 50 23",
    "7 M29 39Q24 45 26 53",
  ],
  boat: [
    "4 M9 64H91L74 83H26Z",
    "M48 64V9",
    "6 M48 12L16 56H48",
    "11 M54 22L80 56H54Z",
    "12 M7 88Q20 95 34 88T61 88T91 88",
  ],
  "ice cream": [
    "4 M28 47L50 93L72 47Z",
    "7 M28 47Q14 46 26 33C26 2 74 2 74 33Q86 46 72 47Z",
    "4 M35 60L60 70",
    "4 M39 70L65 59",
    "6 M45 10a5 5 0 1 1 10 0a5 5 0 1 1 -10 0",
  ],
  sun: [
    "18 M25 50a25 25 0 1 1 50 0a25 25 0 1 1 -50 0",
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return (
        "17 M" +
        (50 + 32 * Math.cos(a)) +
        " " +
        (50 + 32 * Math.sin(a)) +
        "l" +
        13 * Math.cos(a) +
        " " +
        13 * Math.sin(a)
      );
    }),
  ],
  flower: [
    "14 M50 46V93",
    "14 M50 78Q22 74 21 60Q45 59 50 78",
    "14 M50 85Q74 84 78 67Q59 66 50 85",
    "17 M39 36a11 11 0 1 1 22 0a11 11 0 1 1 -22 0",
    "7 M42 28C16 3 57 -5 55 26C75 -4 93 31 61 35C96 44 67 74 55 46C49 76 18 58 40 42C5 49 10 15 42 28",
  ],
  clock: [
    "M12 50a38 38 0 1 1 76 0a38 38 0 1 1 -76 0",
    "M50 17V23",
    "M50 77V83",
    "M17 50H23",
    "M77 50H83",
    "11 M50 30V50L66 57",
    "6 M50 50L34 68",
  ],
  kite: [
    "9 M50 7L80 34L50 69L20 34Z",
    "M20 34H80",
    "M50 7V69",
    "M50 69Q30 80 55 84T62 96",
    "6 M40 72L51 81V71L40 82Z",
  ],
  glasses: [
    "M10 53a17 17 0 1 1 34 0a17 17 0 1 1 -34 0",
    "M56 53a17 17 0 1 1 34 0a17 17 0 1 1 -34 0",
    "M44 50Q50 45 56 50",
    "M10 51L17 22L26 21",
    "M90 51L83 22L74 21",
    "12 M18 52L24 45",
    "12 M64 52L70 45",
  ],
};
function sketch(word: string) {
  const ops: Op[] = [];
  for (const line of book[word]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", line.slice(line.indexOf("M")));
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
export function practice(
  name: string,
  look: number[],
  levels: number[],
  rounds: number,
  emit: Peer["emit"],
) {
  // Timeout picks also go through choose(), including after background tab throttling.
  class PracticeRoom extends Room {
    pool = Object.keys(book);
    override choose(i: number) {
      if (this.drawer === this.host) return super.choose(i);
      if (!this.pool.length) this.pool = Object.keys(book);
      const word = pick(this.pool);
      this.pool = this.pool.filter((w) => w !== word);
      this.choices = [word];
      super.choose(0);
    }
  }
  const r = new PracticeRoom("");
  r.settings = { ...r.settings, max: levels.length + 1, rounds, time: 40 };
  const host: Peer = {
    emit: (event, ...args) => emit(event, ...structuredClone(args)),
    disconnect() {},
  };
  const seat = r.join(host, "human", name, look);
  if (typeof seat === "string") throw Error(seat);
  const user = seat;
  const bots = levels.map((level, i) => {
    const player = r.join(
      { emit() {}, disconnect() {} },
      "bot" + i,
      ["Nib", "Doodle", "Smudge"][i],
      [
        [2, 0, 1, 1],
        [3, 1, 2, 2],
        [1, 0, 3, 0],
      ][i],
    ) as Player;
    player.bot = ["Normal", "Mid", "High"][level];
    return { player, level, next: 0, mistakes: [] as string[] };
  });
  const messages: number[] = [];
  let turn = 0,
    drawn = 0,
    ops: Op[] = [],
    started = 0;
  function tick() {
    const now = Date.now();
    r.tick(now);
    if (
      r.phase === "pick" &&
      r.drawer !== user.id &&
      r.deadline - now < r.settings.choiceTime * 1000 - 1200
    ) {
      r.choose(0);
    }
    if (r.phase !== "draw") return;
    if (turn !== r.turn) {
      turn = r.turn;
      drawn = 0;
      started = 0;
      ops = r.drawer === user.id ? [] : sketch(r.word);
      for (const b of bots) {
        b.next = 0;
        b.mistakes = [];
      }
    }
    const elapsed = now - r.deadline + r.duration;
    while (drawn < ops.length && drawn < (ops.length * elapsed) / 14000)
      r.ink(ops[drawn++]);
    if (!r.ops.length || r.ops.at(-1)?.tool === "clear") {
      started = 0;
      return;
    }
    if (!started) started = now;
    const age = now - started;
    const progress = ops.length
      ? drawn / ops.length
      : Math.min(1, r.ops.length / 75 + age / 30000);
    for (const b of bots) {
      const { player, level } = b;
      if (player.id === r.drawer || r.hits[player.id] || r.phase !== "draw")
        continue;
      if (!b.next) b.next = [5800, 4200, 2600][level] + Math.random() * 2300;
      if (age < b.next) continue;
      b.next = age + [6500, 5000, 3300][level] + Math.random() * 2000;
      const correct =
        Math.random() < [0.26, 0.51, 0.82][level] * (0.25 + 0.75 * progress);
      const wrong = pick(
        Object.keys(book).filter(
          (w) => w !== r.word && !b.mistakes.includes(w),
        ),
      );
      if (!correct && wrong) b.mistakes.push(wrong);
      r.guess(player, correct || !wrong ? r.word : wrong);
    }
  }
  r.set("starting", 3000);
  const timer = window.setInterval(tick, 80);
  return {
    stop: () => clearInterval(timer),
    send(kind: string, value: unknown) {
      if (kind === "reset" && r.phase === "end") {
        r.reset();
        r.set("starting", 3000);
        return;
      }
      action(r, user, host, messages, kind, value, r.turn);
    },
  };
}
