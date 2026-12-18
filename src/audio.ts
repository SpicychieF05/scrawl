import { createUISFX, type CueName, type UISFXPlayer } from "uisfx";
import { rank, type View } from "./shared.ts";

let ctx: AudioContext | undefined, ui: UISFXPlayer | undefined;
const volume = () =>
  Math.max(0, Math.min(100, Number(localStorage.volume ?? 70))) / 100;
const enabled = () => localStorage.muted !== "yes";
let hoverUntil = 0,
  preview = 0;
export function cue(name: CueName, gain = 0.48, rate = 1) {
  if (
    !ui ||
    ctx?.state !== "running" ||
    !enabled() ||
    !volume() ||
    (document.hidden && name !== "mention")
  )
    return;
  hoverUntil = performance.now() + 125;
  return ui.play(name, {
    volume: gain,
    playbackRate: rate,
    loop: false,
    cooldownMs: name === "volume-change" ? 0 : 80,
    retrigger: "restart",
  });
}
export function hover(group: "tool" | "size" | "color", pointer: string) {
  if (
    pointer !== "mouse" ||
    performance.now() < hoverUntil ||
    !matchMedia("(min-width:721px) and (hover:hover) and (pointer:fine)")
      .matches
  )
    return;
  cue("hover", 0.15, { tool: 0.84, size: 1, color: 1.18 }[group]);
}
export function preferences(sample = false) {
  if (!enabled() || !volume()) silence();
  ui?.setEnabled(enabled());
  ui?.setVolume(volume());
  if (!enabled() || !volume()) {
    return;
  }
  if (sample) {
    const now = performance.now();
    if (now >= preview) {
      preview = now + 75;
      cue("volume-change", 0.65);
    }
  }
}
let scratch: AudioBufferSourceNode | undefined,
  fade: GainNode | undefined,
  expiry = 0,
  noise: AudioBuffer | undefined;
export function stopStroke() {
  clearTimeout(expiry);
  if (scratch && fade && ctx) {
    fade.gain.setTargetAtTime(0, ctx.currentTime, 0.005);
    scratch.stop(ctx.currentTime + 0.03);
  }
  scratch = undefined;
  fade = undefined;
}
export function friction(tool: string) {
  if (
    !ctx ||
    ctx.state !== "running" ||
    document.hidden ||
    !enabled() ||
    !volume() ||
    !["pencil", "brush"].includes(tool)
  )
    return;
  if (!scratch) {
    noise ??= ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    if (!data[0])
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    scratch = ctx.createBufferSource();
    scratch.buffer = noise;
    scratch.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = tool === "brush" ? 900 : 3300;
    fade = ctx.createGain();
    fade.gain.value = 0;
    fade.gain.setTargetAtTime(volume() * 0.025, ctx.currentTime, 0.01);
    scratch.connect(filter).connect(fade).connect(ctx.destination);
    scratch.start();
  }
  clearTimeout(expiry);
  expiry = window.setTimeout(stopStroke, 85);
}
function silence() {
  stopStroke();
  ui?.stopAll();
}
export function installAudio() {
  if (typeof window === "undefined") return async () => {};
  const abort = new AbortController(),
    opts = { capture: true, signal: abort.signal };
  function unlock(e: Event) {
    if (!e.isTrusted || !window.AudioContext) return;
    try {
      ctx ??= new AudioContext();
      ui ??= createUISFX({
        pack: "minimal",
        volume: volume(),
        enabled: enabled(),
        context: ctx,
        maxVoices: 3,
      });
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  }
  for (const event of ["pointerdown", "pointerup", "keydown"])
    window.addEventListener(event, unlock, opts);
  window.addEventListener("blur", stopStroke, opts);
  document.addEventListener("visibilitychange", silence, opts);
  window.addEventListener("storage", () => preferences(), opts);
  window.addEventListener("partyPop", () => cue("bonus"), opts);
  window.addEventListener("leverClick", () => cue("snap", 0.38), opts);
  window.addEventListener("chime", () => cue("swipe"), opts);
  async function cleanup() {
    abort.abort();
    silence();
    const player = ui,
      context = ctx;
    ui = undefined;
    ctx = undefined;
    noise = undefined;
    await player?.destroy();
    await context?.close();
  }
  window.addEventListener(
    "pagehide",
    (e) => {
      if (e.persisted) silence();
      else void cleanup();
    },
    opts,
  );
  return cleanup;
}

export function clockScale(left: number, phase: View["phase"]) {
  return (
    1.5 +
    (phase === "pick" || phase === "draw"
      ? Math.min(5, Math.max(0, 6 - left)) * 0.2
      : 0)
  );
}
// Only one outcome is announced per server snapshot, in priority order.
export function outcome(old: View | null, v: View): CueName | undefined {
  if (!old)
    return v.phase === "pick" && v.drawer === v.me
      ? "mention"
      : v.phase === "lobby" && v.code
        ? "connect"
        : undefined;
  const me = v.me,
    changed = v.phase !== old.phase;
  if (changed && v.phase === "end") {
    const scores = v.players.map((p) => p.score);
    const won = v.lastStanding
      ? v.lastStanding === me
      : v.players.some((p) => p.id === me && p.score === Math.max(...scores));
    return won ? "achievement" : "complete";
  }
  if (!old.trial && v.trial) return "warning";
  if (old.trial && !v.trial)
    return v.players.some((p) => p.id === old.trial!.id) ? "cancel" : "delete";
  if (changed && v.phase === "starting") return "start";
  if (changed && v.phase === "pick" && v.drawer === me) return "mention";
  if (changed && v.phase === "draw") return "select";
  if (v.hits[me] && !old.hits[me]) return "success";
  const lead = (s: View) => [...s.players].sort(rank)[0];
  const prior = lead(old);
  if (
    prior?.score > 0 &&
    prior.id !== me &&
    lead(v)?.id === me &&
    v.players.length === old.players.length
  )
    return "level-up";
  if (changed && v.phase === "summary")
    return v.now >= old.deadline ? "stop" : "complete";
  if (v.players.length !== old.players.length)
    return v.players.length > old.players.length ? "receive" : "back";
  if (
    v.players.some(
      (p) =>
        p.reaction &&
        p.reaction.until > v.now &&
        old.players.find((q) => q.id === p.id)?.reaction?.until !==
          p.reaction.until,
    )
  )
    return "reaction";
  if (v.phase === "draw") {
    const last = v.chat.at(-1);
    if (
      last?.result &&
      (old.chat.length !== v.chat.length ||
        JSON.stringify(last) !== JSON.stringify(old.chat.at(-1))) &&
      (last.recipient === me ||
        last.name === v.players.find((p) => p.id === me)?.name)
    )
      return last.result === "close" ? "info" : "blocked";
    if (Object.keys(v.hits).length > Object.keys(old.hits).length)
      return "notification";
  }

  if (
    v.phase === "lobby" &&
    JSON.stringify(old.settings) !== JSON.stringify(v.settings) &&
    me === v.host
  )
    return old.settings.lock !== v.settings.lock
      ? v.settings.lock
        ? "lock"
        : "unlock"
      : "select";
  return undefined;
}
export function announce(old: View | null, v: View) {
  const sound = outcome(old, v);
  if (old?.phase === "draw" && v.phase !== "draw") stopStroke();
  if (sound)
    cue(
      sound,
      sound === "blocked"
        ? 0.21
        : sound === "notification"
          ? 0.25
          : sound === "achievement"
            ? 0.8
            : 0.48,
      sound === "blocked" ? 0.72 : 1,
    );
}
