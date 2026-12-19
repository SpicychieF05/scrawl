import { Room, norm, customWords, type Peer } from "./game.ts";
import {
  expressions,
  type Player,
  type Expression,
  type Op,
  type Settings,
} from "./src/shared.ts";
export function validProfile({
  key,
  name,
  look,
}: {
  key: unknown;
  name: unknown;
  look: unknown;
}) {
  return !(
    typeof key !== "string" ||
    !/^[a-f0-9]{32}$/.test(key) ||
    typeof name !== "string" ||
    !Array.isArray(look) ||
    ![3, 4].includes(look.length) ||
    !look.every((n, i) => Number.isInteger(n) && n >= 0 && n < [9, 5, 6, 3][i])
  );
}
export function action(
  r: Room,
  p: Player,
  s: Peer,
  messages: number[],
  kind: string,
  value: unknown,
  turn: number,
) {
  const notice = (msg: string) => s.emit("notice", msg);
  const now = Date.now();
  r.tick(now);
  if (turn !== r.turn) return;
  r.touched = now;
  if (kind === "leave") {
    r.remove(p.id);

    s.emit("removed", "");
    return;
  }
  if (["confirm", "veto", "ballot"].includes(kind) && typeof value === "string")
    return r.moderate(p, value, kind, now);
  if (r.trial) return;
  if (kind === "expression") {
    const request = value as { name?: unknown; silent?: boolean } | null;
    const name = (
      typeof value === "string" ? value : request?.name
    ) as Expression;
    if (!expressions.includes(name)) return;
    if (p.reaction && p.reaction.until > now + 3000) return;
    p.reaction = { name, until: now + 3500, silent: request?.silent === true };
    r.sync();
    return;
  }
  if (kind === "chat" && typeof value === "string") {
    while (messages.length && now - messages[0] >= 3000) messages.shift();
    if (messages.length >= 5) return notice("Slow down for a second");
    messages.push(now);
    r.guess(p, value);
  }
  if (
    kind === "vote" &&
    r.phase === "summary" &&
    p.id !== r.drawer &&
    typeof value === "number" &&
    [1, -1].includes(value)
  ) {
    r.votes[p.id] = value;
    r.sync();
  }
  if (p.id === r.drawer) {
    if (
      kind === "pick" &&
      r.phase === "pick" &&
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < r.choices.length
    )
      r.choose(value);
    if (kind === "ink" && r.phase === "draw") r.ink(value as Op);
  }
  if (p.id !== r.host) return;
  if (kind === "reset" && r.phase === "end") r.reset();
  if (r.phase !== "lobby") return;
  if (kind === "addBot" && typeof value === "number") r.addBot(value);
  if (
    kind === "botLevel" &&
    Array.isArray(value) &&
    [0, 1, 2].includes(value[1])
  ) {
    const bot = r.players.find((q) => q.bot && q.id === value[0]);
    if (bot) {
      bot.bot = ["Normal", "Mid", "High"][value[1]];
      r.sync();
    }
  }
  // Apply clicks in arrival order even when the host still sees an older view.
  if (kind === "increase" || kind === "decrease") {
    if (
      value !== "rounds" &&
      value !== "time" &&
      value !== "choiceTime" &&
      value !== "wordCount" &&
      value !== "max"
    )
      return;
    const step = value === "time" ? 10 : value === "choiceTime" ? 5 : 1;
    r.configure({
      ...r.settings,
      [value]: r.settings[value] + (kind === "increase" ? step : -step),
    });
  }
  if (kind === "settings" && value && typeof value === "object")
    r.configure({ ...r.settings, ...(value as Partial<Settings>) });
  if (
    kind === "kick" &&
    typeof value === "string" &&
    value !== p.id &&
    r.players.some((x) => x.id === value)
  ) {
    r.sockets.get(value)?.emit("removed", "The host removed you.");
    r.remove(value);
  }
  if (kind === "start" && r.present.length >= 2) {
    if (
      r.settings.only &&
      new Set(customWords(r.settings.custom).map(norm)).size <
        r.settings.wordCount
    )
      return notice(
        "Add at least " + r.settings.wordCount + " different words",
      );
    r.set("starting", 3000);
  }
}
