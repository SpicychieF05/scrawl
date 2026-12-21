import { packs, words } from "./data/human/site-data.ts";
import test from "node:test";
import assert from "node:assert/strict";
import type { Socket } from "socket.io";
import { Room, points, close, norm, customWords } from "./game.ts";

import type { Player, View } from "./src/shared.ts";
test("answers and near misses", () => {
  assert.equal(norm(" Red   FOX! "), "red fox");
  for (const guess of ["satr", "starz", "stir", "sta"])
    assert(close(guess, "star"));
  for (const guess of ["star", "cars", "scatter"])
    assert(!close(guess, "star"));
  assert(close("car", "cat"));
  assert.deepEqual(customWords("a, tea, tea,apple, !!,PEAR"), [
    "tea",
    "apple",
    "pear",
  ]);
  assert(new Set(words.flat().map(norm)).size >= 600);
});
test("time scoring bounds", () => {
  assert.equal(points(300, 300), 500);
  assert.equal(points(150, 300), 300);
  assert.equal(points(-1, 300), 100);
});
function fixture() {
  const r = new Room("TEST");
  const views: View[] = [];
  function add(i: number) {
    const socket = {
      emit: (kind: string, data: View) => {
        if (kind === "view") views[i] = data;
      },
    } as Socket;
    return r.join(socket, String(i), "Player", [0, 0, 0]) as Player;
  }
  const players = Array.from({ length: 3 }, (_, i) => add(i));
  return { r, views, players, add };
}
test("secrets, reveals, correct guesses, summaries, turn rotation", () => {
  const { r, views, players } = fixture();
  r.configure({
    ...r.settings,
    only: true,
    custom: "chocolate,champagne,watermelon",
  });
  r.next();
  assert.equal(views[0].choices.length, 3);
  assert.equal(views[1].choices.length, 0);
  r.choose(0);
  assert.equal(views[1].word, "");
  r.tick(r.deadline - 4000);
  assert.equal(r.mask.replaceAll("_", "").length, 3);
  r.guess(players[1], r.word);
  r.guess(players[1], "hello");
  assert(!views[2].chat.some((m) => m.text === "hello"));
  assert(views[0].chat.some((m) => m.text === "hello"));
  r.guess(players[2], r.word);
  assert.equal(r.phase, "summary");
  assert(players.every((p) => p.score > 0));
  r.tick(r.deadline);
  assert.equal(r.drawer, players[1].id);
  assert.equal(r.gallery.length, 1);
});
test("capacity, grace period, score restoration and host migration", () => {
  const {
    r,
    add,
    players: [host, next],
  } = fixture();
  r.configure({ ...r.settings, max: 3 });
  assert.equal(add(4), "This room is full.");
  host.score = 42;
  host.away = Date.now();
  r.sockets.delete(host.id);
  r.tick(host.away + 29999);
  assert.equal(add(0).score, 42);
  host.away = Date.now();
  r.sockets.delete(host.id);
  r.tick(host.away + 30000);
  assert.equal(r.host, next.id);
  assert.equal(r.players.length, 2);
});
test("ten players, ten rounds and no repeated options", () => {
  const { r, add } = fixture();
  r.configure({ ...r.settings, max: 10, rounds: 10 });
  for (let i = 3; i < 10; i++) add(i);
  assert.equal(add(10), "This room is full.");
  r.next();
  for (let i = 0; i < 100; i++) {
    assert.equal(r.phase, "pick");
    r.choose(0);
    r.summary();
    r.tick(r.deadline);
  }
  assert.equal(r.phase, "end");
  assert.equal(r.used.size, 300);
  assert.equal(r.gallery.length, 100);
});
test("hat tracker keeps near misses and exact answers private", () => {
  const { r, views, players } = fixture();
  r.next();
  r.choices = ["hat"];
  r.choose(0);
  for (const guess of ["pot", "hot", "HAT"]) r.guess(players[1], guess);
  assert.deepEqual(
    views[1].chat.filter((c) => c.result).map((c) => c.result),
    ["wrong", "close", "correct"],
  );
  assert.deepEqual(
    views[2].chat.filter((c) => c.result).map((c) => c.text),
    ["pot"],
  );
  assert.equal(views[2].word, "");
  assert.equal(views[2].creator, players[0].id);
});
test("selection deadline and restricted topic pools", () => {
  const { r } = fixture();
  r.configure({
    ...r.settings,
    rounds: 10,
    choiceTime: 25,
    topics: ["Fruits"],
  });
  r.configure({ ...r.settings, choiceTime: 0 });
  r.next();
  assert.equal(r.settings.choiceTime, 25);
  assert(Math.abs(r.deadline - Date.now() - 25000) < 200);
  for (let i = 0; i < 20; i++) {
    assert.equal(new Set(r.choices).size, 3);
    assert(r.choices.every((w) => packs.Fruits.includes(w)));
    r.next();
  }
  r.tick(r.deadline);
  assert.equal(r.phase, "draw");
});

test("last remaining player wins on leave or grace expiry", () => {
  for (const disconnected of [false, true]) {
    const {
      r,
      players: [a, b, c],
      views,
    } = fixture();
    r.next();
    a.score = 500;
    r.remove(b.id);
    if (disconnected) {
      a.away = Date.now();
      r.sockets.delete(a.id);
      r.tick(a.away + 1000);
      assert.equal(r.lastStanding, "");
      r.tick(a.away + 30001);
    } else r.remove(a.id);
    assert.equal(r.phase, "end");
    assert.equal(views[2].lastStanding, c.id);
    r.reset();
    assert.equal(r.lastStanding, "");
  }
});
test("validates custom hex and canvas bounds", () => {
  const { r } = fixture();
  const op = {
    tool: "pen" as const,
    color: "#32a5B9",
    size: 1,
    height: 1000,
    points: [600, 999],
    t: 0,
    start: true,
  };
  r.ink(op);
  r.ink({ ...op, color: "invalid" });
  r.ink({ ...op, points: [0, 1000] });
  assert.equal(r.ops.length, 1);
  assert.equal(r.ops[0].color, op.color);
});

test("mirror axes survive room replay and stay within the original canvas", () => {
  const { r } = fixture();
  const op = {
    tool: "mirror" as const,
    height: 450,
    color: 0,
    size: 1,
    start: true,
    t: 0,
    points: [120, 160],
    mirrorX: 620,
    mirrorY: 449,
  };
  r.ink(op);
  r.ink({ ...op, mirrorX: -1 });
  r.ink({ ...op, mirrorX: 1599 });
  r.ink({ ...op, mirrorY: 449.5 });
  r.ink({ ...op, height: 1200, mirrorY: 900 });
  r.ink({ ...op, tool: "pen" });
  assert.equal(r.ops.length, 1);
  assert.equal(r.ops[0].mirrorX, 620);
  assert.equal(r.ops[0].mirrorY, 449);
});

test("finished standings survive departures and late arrivals", () => {
  const {
    r,
    players: [a, b, c],
    views,
    add,
  } = fixture();
  a.score = 500;
  b.score = 100;
  r.finish();
  r.remove(a.id);
  r.remove(b.id);
  add(4);
  assert.equal(r.lastStanding, "");
  assert.equal(views[2].players.length, 3);
  assert.equal(views[2].players[0].id, a.id);
  assert.equal(views[2].players[0].score, 500);
  r.reset();
  assert.equal(views[2].players[0].id, c.id);
});
test("lobby and countdown exits award no win", () => {
  const {
    r,
    players: [a, b],
  } = fixture();
  r.remove(a.id);
  r.set("starting", 3000);
  r.remove(b.id);
  assert.equal(r.phase, "lobby");
  assert.equal(r.lastStanding, "");
});

import { readFileSync } from "node:fs";
import { blockedAgent } from "./crawler.ts";
test("crawler rules cover declared agents and allow ordinary players", () => {
  const rules = readFileSync(
    new URL("./public/robots.txt", import.meta.url),
    "utf8",
  );
  const agents = [...rules.matchAll(/^User-agent: ([\w-]+)/gm)].map(
    (m) => m[1],
  );
  assert(agents.includes("GPTBot") && agents.includes("ClaudeBot"));
  for (const agent of agents)
    assert(blockedAgent("Mozilla/5.0 " + agent.toLowerCase() + "/1.0"), agent);
  assert(!blockedAgent("Mozilla/5.0 Chrome/130.0 Safari/537.36"));
  assert(!blockedAgent("Googlebot/2.1"));
});

test("room votes expire, withdraw and pause only at the rounded threshold", () => {
  const {
    r,
    players: [a, b, c],
    add,
  } = fixture();
  const d = add(3),
    e = add(4),
    now = Date.now();
  r.moderate(a, c.id, "ballot", now);
  r.moderate(a, c.id, "ballot", now);
  assert.equal(Object.keys(r.ballots[c.id]).length, 0);
  r.moderate(a, c.id, "ballot", now);
  r.tick(now + 60001);
  assert.equal(r.ballots[c.id], undefined);
  r.set("starting", 3000);
  const end = r.deadline;
  for (const p of [a, b]) r.moderate(p, c.id, "ballot", now);
  assert.equal(!!r.trial, false);
  r.moderate(d, c.id, "ballot", now);
  r.tick(now + 5000);
  assert.equal(r.phase, "starting");
  r.moderate(c, c.id, "veto", now + 5000);
  assert.equal(!!r.trial, true);
  r.moderate(e, c.id, "veto", now + 5000);
  assert.equal(r.deadline, end + 5000);
  assert.equal(!!r.trial, false);
  r.moderate(a, c.id, "ballot", now + 5100);
  assert.equal(r.ballots[c.id], undefined);
});
test("kick timeout and unanimous confirmation transfer host and block the guest until match end", () => {
  for (const unanimous of [true, false]) {
    const {
        r,
        players: [a, b, c],
        add,
      } = fixture(),
      now = Date.now();
    for (const p of [b, c]) r.moderate(p, a.id, "ballot", now);
    if (unanimous)
      for (const p of [b, c]) r.moderate(p, a.id, "confirm", now + 10);
    else r.tick(now + 10000);
    assert.equal(r.players.length, 2);
    assert.equal(r.host, b.id);
    assert.equal(typeof add(0), "string");
    r.moderate(c, b.id, "ballot", now);
    assert.equal(!!r.trial, false);
    r.finish();
    assert.equal(typeof add(0), "object");
  }
});
test("departing target cancels the paused vote", () => {
  const {
    r,
    players: [a, b, c],
  } = fixture();
  for (const p of [a, b]) r.moderate(p, c.id, "ballot", Date.now());
  r.remove(c.id);
  assert.equal(r.trial, undefined);
});

import { BotRoom } from "./bot-room.ts";
import { action } from "./actions.ts";
test("Extra bots respect human seats, host rights, word pools and last standing", () => {
  const r = new BotRoom("ABCDEF");
  r.settings.max = 2;
  const peer = { emit() {}, disconnect() {} };
  const add = (key: string) => r.join(peer, key, key, [0, 0, 0]) as Player;
  const host = add("Host");
  const send = (p: Player, k: string, v?: unknown) =>
    action(r, p, peer, [], k, v, r.turn);
  send(host, "addBot", 0);
  send(host, "addBot", 1);
  send(host, "addBot", 2);
  assert.equal(r.players.length, 3);
  send(host, "start");
  assert.equal(r.phase, "lobby");
  const guest = add("Guest"),
    bot = r.players[1];
  assert.equal(r.present.length, 2);
  assert.equal(typeof add("Full"), "string");
  send(guest, "kick", bot.id);
  send(guest, "botLevel", [bot.id, 2]);
  assert.equal(bot.bot, "Normal");
  send(host, "botLevel", [bot.id, 2]);
  assert.equal(bot.bot, "High");
  send(guest, "ballot", bot.id);
  assert.equal(r.ballots[bot.id], undefined);
  r.configure({
    ...r.settings,
    only: true,
    custom: "chocolate,champagne,watermelon",
  });
  send(host, "start");
  assert.equal(String(r.phase), "starting");
  r.next();
  assert.ok(r.choices.every((w) => r.settings.custom.includes(w)));
  r.next();
  assert.equal(r.drawer, bot.id);
  r.playBots(Date.now() + 1500);
  assert.equal(String(r.phase), "draw");
  r.playBots(Date.now() + 4000);
  assert.ok(r.ops.length > 0);
  r.remove(host.id);
  assert.equal(r.host, guest.id);
  assert.equal(r.lastStanding, guest.id);
  assert.equal(String(r.phase), "end");
});

import { clockScale, outcome, installAudio, cue } from "./src/audio.ts";
test("Audio is inert during SSR and timer scales in the last five seconds", async () => {
  await installAudio()();
  assert.equal(cue("select"), undefined);
  assert.deepEqual(
    [6, 5, 4, 3, 2, 1].map((n) => clockScale(n, "draw")),
    [1.5, 1.7, 1.9, 2.1, 2.3, 2.5],
  );
});
test("Only winning players hear achievement, including ties and last standing", () => {
  const { r, views, players } = fixture();
  r.next();
  const old = structuredClone(views);
  players[0].score = players[1].score = 300;
  r.finish();
  assert.deepEqual(
    views.map((v, i) => outcome(old[i], v)),
    ["achievement", "achievement", "complete"],
  );
  const end = { ...views[2], lastStanding: players[2].id };
  assert.equal(outcome(old[2], end), "achievement");
  assert.equal(outcome(end, end), undefined);
  assert.equal(outcome(null, end), undefined);
});
test("Chat sends only cue the sender and guess outcomes follow server feedback", () => {
  const { r, views, players } = fixture();
  const before = structuredClone(views);
  r.guess(players[0], "hello");
  assert.equal(outcome(before[0], views[0]), "send");
  assert.equal(outcome(before[1], views[1]), undefined);
  r.next();
  assert.equal(outcome(views[0], views[0]), undefined);
  r.choices = ["hat"];
  r.choose(0);
  let last = structuredClone(views);
  r.guess(players[1], "pot");
  assert.equal(outcome(last[1], views[1]), "blocked");
  assert.equal(outcome(last[0], views[0]), undefined);
  last = structuredClone(views);
  r.guess(players[1], "hot");
  assert.equal(outcome(last[1], views[1]), "info");
  last = structuredClone(views);
  r.guess(players[1], "hat");
  assert.equal(outcome(last[1], views[1]), "success");
  assert.equal(outcome(last[0], views[0]), "notification");
});

import { nextClip } from "./src/audio.ts";
import { existsSync } from "node:fs";
test("soundboard rotates every expression independently and resolves encoded filenames", () => {
  for (const [name, count] of [
    ["Angry", 7],
    ["Crying", 4],
    ["Confused", 5],
    ["Vomiting", 2],
  ] as const) {
    const files = Array.from({ length: count }, () => nextClip(name));
    assert.equal(new Set(files).size, count);
    assert.equal(nextClip(name), files[0]);
    for (const file of files)
      assert.ok(existsSync("public/soundboard/" + decodeURIComponent(file)));
  }
});

test("Votes and returning to the lobby cue confirmed changes once", () => {
  const { views } = fixture();
  const v = views[0];
  const summary: View = { ...v, phase: "summary" };
  assert.equal(outcome(summary, { ...summary, vote: 1 }), "select");
  assert.equal(outcome(summary, summary), undefined);
  const trial = { id: views[1].me, end: 10000, start: 0, yes: [] };
  const pending = { ...v, trial };
  const accepted = { ...v, trial: { ...trial, yes: [v.me] } };
  assert.equal(outcome(v, pending), "warning");
  assert.equal(outcome(pending, accepted), "check");
  assert.equal(outcome(accepted, accepted), undefined);
  assert.equal(outcome(accepted, v), "cancel");
  assert.equal(outcome({ ...v, phase: "end" }, v), "retry");
});

import { book } from "./data/bot/site-data.ts";
import { svgPathProperties } from "svg-path-properties";

test("site-data answers and bot strokes", () => {
  for (const list of [
    words.flat(),
    ...Object.values(packs),
    Object.keys(book),
  ]) {
    assert.ok(list.length >= 6);
    assert.equal(new Set(list).size, list.length);
    for (const word of list)
      assert.match(word, /^(?=.{2,28}$)[a-z]+(?: [a-z]+)*$/);
  }
  for (const [answer, strokes] of Object.entries(book)) {
    assert.ok(strokes.length > 0, answer);
    for (const stroke of strokes) {
      assert.match(stroke, /^(?:(?:[0-9]|1[0-9]) )?M[^Mm]+$/);
      const path = new svgPathProperties(stroke.slice(stroke.indexOf("M")));
      const length = path.getTotalLength();
      assert.ok(Number.isFinite(length) && length > 0, answer);
      for (let i = 0; i <= Math.ceil(length); i++) {
        const { x, y } = path.getPointAtLength(Math.min(i, length));
        assert.ok(
          x >= 0 && x <= 100 && y >= 0 && y <= 100,
          answer + " " + stroke,
        );
      }
    }
  }
});
test("Every word count works across recycled pools, manual selection and timeouts", () => {
  for (let wordCount = 2; wordCount <= 6; wordCount++) {
    const { r } = fixture();
    r.configure({
      ...r.settings,
      wordCount,
      rounds: 10,
      only: true,
      custom: "apple,banana,cat,dog,grape,tent",
    });
    r.configure({ ...r.settings, wordCount: 7 });
    assert.equal(r.settings.wordCount, wordCount);
    for (let i = 0; i < 8; i++) {
      r.next();
      const offered = [...r.choices];
      assert.equal(new Set(offered.map(norm)).size, wordCount);
      if (i % 2) r.tick(r.deadline);
      else r.choose(wordCount - 1);
      assert.ok(offered.includes(r.word));
    }
  }
});

test("silent reactions keep the animation but carry no sound request", () => {
  const { r, players, views } = fixture();
  const user = players[0];
  const peer = r.sockets.get(user.id)!;
  action(
    r,
    user,
    peer,
    [],
    "expression",
    { name: "Angry", silent: true },
    r.turn,
  );
  assert.equal(views[1].players[0].reaction?.silent, true);
  assert.equal(views[1].players[0].reaction?.name, "Angry");
  user.reaction = undefined;
  action(r, user, peer, [], "expression", "Crying", r.turn);
  assert.equal(views[1].players[0].reaction?.silent, false);
});
