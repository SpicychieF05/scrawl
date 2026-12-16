import { packs } from "./packs.ts";
import test from "node:test";
import assert from "node:assert/strict";
import type { Socket } from "socket.io";
import { Room, points, close, norm, customWords } from "./game.ts";
import { words } from "./words.ts";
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
