import type { Peer } from "../game";
import { BotRoom } from "../bot-room";
import { action } from "../actions";
export function practice(
  name: string,
  look: number[],
  levels: number[],
  rounds: number,
  wordCount: number,
  emit: Peer["emit"],
) {
  const r = new BotRoom("");
  r.settings = {
    ...r.settings,
    max: levels.length + 1,
    rounds,
    wordCount,
    time: 40,
  };
  const host: Peer = {
    emit: (event, ...args) => emit(event, ...structuredClone(args)),
    disconnect() {},
  };
  const seat = r.join(host, "human", name, look);
  if (typeof seat === "string") throw Error(seat);
  const user = seat;
  levels.forEach((level) => r.addBot(level));
  const messages: number[] = [];
  function tick() {
    const now = Date.now();
    r.tick(now);
    r.playBots(now);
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
