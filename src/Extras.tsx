import { cue, preferences } from "./audio";
import { useState, useRef, useEffect } from "react";
import { Buddy } from "./art";
import { Choice } from "./Choice";
const chapters = [
  [
    "Getting started",
    "Start a room",
    "Pick a nickname and customize your buddy. Choose Create room or use Solo studio to practice.",
    "Tap the chain for an invite link or the copy icon for the six-character code. A friend can paste that code in Join room.",
    "The host sets rounds, seats, drawing time and word-choice time. Start with 2–10 players.",
  ],
  [
    "Home Alone?",
    "Play with bots",
    "Choose Home Alone? below Join room. Add one to three bots and set each to Normal, Mid or High. You’re the only host.",
    "Draw first, then guess each bot’s sketch. Higher levels guess sooner and more accurately. Guesses are simulated from the answer and drawing progress.",
    "Your match runs in this tab. Refreshing or leaving ends it.",
  ],
  [
    "Word packs",
    "Set the challenge",
    "Open Custom words & topics in the lobby. Choose packs such as Fruits or Tech, or leave everything off for a mix.",
    "Add words separated by commas or new lines. Choose Only custom words with at least three different entries to play your own set.",
    "Lock the room to keep new players out during a match.",
  ],
  [
    "Drawing",
    "Make your clue count",
    "Choose one of three words before the timer runs out. Draw the idea without spelling it.",
    "Use pen (P), brush (B), pencil (N), paintball (A), fill (G) or mirror (M). Pick a size and a color, or mix your own with the last swatch.",
    "Drag the eraser (E) or hold it on a stroke to remove that line. Undo with Ctrl/⌘ Z. Scroll or pinch to zoom and pan with two fingers or right-drag.",
  ],
  [
    "Guessing",
    "Guess before time runs out",
    "Type in chat. On phones tap the chat bubble to see the canvas above the keyboard.",
    "Red means wrong. Orange means one edit away. Green means you got it. Close and correct guesses stay private.",
    "Guess early for up to 500 points. The artist earns points for quick, correct guesses. Gold marks the leader.",
  ],
  [
    "Reactions",
    "Say it with your buddy",
    "Hold your character, then drag to an expression or tap one of the four faces.",
    "The whole room sees your reaction for a few seconds. The gear identifies the room creator.",
  ],
  [
    "Room safety",
    "Vote to remove a player",
    "With at least three online players, hold right-click on another avatar for 0.8 seconds. On touchscreens use a long press. Repeat to withdraw. Votes last a minute.",
    "At 60% of eligible players the game pauses for ten seconds. The person facing removal cannot vote.",
    "One Don’t cancels the vote and names the player who saved them. Unanimous Kick or time running out removes the player. Cancelled votes have a two-minute cooldown.",
  ],
  [
    "Results",
    "Keep your favorites",
    "Vote after each drawing. Votes choose highlights and never change scores. The last player remaining during a match wins.",
    "Open Gallery for replays. Save your highlight sheet or share a podium card before the host starts another game.",
  ],
  [
    "Preferences",
    "Sound and motion",
    "Tap the speaker to mute. Hold it for the master volume slider. Use the moon or sun to switch themes.",
    "Reduce motion here or in your device settings. Your preferences stay in this browser.",
  ],
];
export function Guide() {
  const [index, set] = useState(0),
    chapter = chapters[index];
  return (
    <div className="guide">
      <h2>How to play</h2>
      <nav role="radiogroup" aria-label="Guide section">
        {chapters.map(([name], i) => (
          <button
            key={name}
            role="radio"
            aria-checked={i === index}
            tabIndex={i === index ? 0 : -1}
            onKeyDown={(e) => {
              const delta = ["ArrowDown", "ArrowRight"].includes(e.key)
                ? 1
                : ["ArrowUp", "ArrowLeft"].includes(e.key)
                  ? -1
                  : 0;
              if (!delta) return;
              e.preventDefault();
              const next = (i + chapters.length + delta) % chapters.length;
              cue("select");
              set(next);
              e.currentTarget
                .parentElement!.querySelectorAll("button")
                [next].focus();
            }}
            onClick={() => {
              if (i !== index) cue("select");
              set(i);
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <Choice
        label="Guide section"
        items={chapters.map((c) => c[0])}
        index={index}
        change={set}
      />
      <section>
        <Buddy look={[2, 0, 1, 1]} />
        <h3>{chapter[1]}</h3>
        <ol>
          {chapter.slice(2).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <label>
          <input
            type="checkbox"
            defaultChecked={localStorage.calm === "1"}
            onChange={(e) => {
              cue(e.target.checked ? "toggle-on" : "toggle-off");
              localStorage.calm = e.target.checked ? "1" : "0";
              document.documentElement.classList.toggle(
                "calm",
                e.target.checked,
              );
            }}
          />{" "}
          Reduce motion
        </label>
        <button
          className="yellow"
          onClick={() => {
            cue("forward");
            set((index + 1) % chapters.length);
          }}
        >
          {chapters[(index + 1) % chapters.length][0]} →
        </button>
      </section>
    </div>
  );
}
export function Footer() {
  return (
    <footer>
      The owner of this site is not responsible for any user-generated content
      (drawings, messages, usernames). <a href="/privacy">Privacy</a>
    </footer>
  );
}
export function Privacy() {
  return (
    <div className={"app" + (localStorage.dark === "yes" ? " dark" : "")}>
      <article className="privacy paper">
        <a href="/">← Scrawl</a>
        <h1>Privacy</h1>
        <p>
          Scrawl is an independent drawing and guessing game inspired by
          skribbl.io. It is not affiliated with or endorsed by skribbl.io.
        </p>
        <h2>What other players see</h2>
        <p>
          Your nickname, character, drawings and room messages are shared with
          players. Anyone in a room can save or capture content. Keep
          invitations private and leave personal details out of drawings and
          chat.
        </p>
        <h2>Rooms and storage</h2>
        <p>
          Cloudflare hosts the site and processes connection information such as
          your IP address. Room data includes game settings, messages, drawings,
          scores, votes and guest identifiers. The game clears empty rooms after
          disconnect grace periods and expires rooms after an hour of
          inactivity. Cloudflare may keep operational logs under its own
          policies.
        </p>
        <p>
          Your browser stores preferences, nickname, avatar, guest identifier,
          last room and whether you saw the support invitation. Clear site data
          to remove local settings. This can also remove access to your seat.
        </p>
        <h2>Sharing and support</h2>
        <p>
          Scrawl runs without ads and does not sell player data. Share cards and
          payment QR codes are generated in your browser. Your payment app and
          recipient may receive your payment details and optional note. The game
          does not store your payment form or verify transfers. Instagram and
          other services you choose have their own privacy practices.
        </p>
        <h2>Contact</h2>
        <a href="mailto:connect.chirantan@gmail.com">
          connect.chirantan@gmail.com
        </a>{" "}
        · <a href="https://cm.runs-on.dev/">Chirantan Mallick’s portfolio</a>
      </article>
    </div>
  );
}
export function Sound() {
  const [muted, U] = useState(localStorage.muted === "yes");
  function toggle() {
    localStorage.muted = muted ? "no" : "yes";
    preferences();
  }
  useEffect(() => {
    function sync() {
      U(localStorage.muted === "yes");
      V(Number(localStorage.volume ?? 70));
    }
    window.addEventListener("scrawl-volume", sync);
    return () => window.removeEventListener("scrawl-volume", sync);
  }, []);
  const [open, O] = useState(false),
    [vol, V] = useState(Number(localStorage.volume ?? 70)),
    timer = useRef(0),
    held = useRef(false);
  function panel(next: boolean) {
    if (next !== open) {
      cue(next ? "expand" : "collapse", 0.28);
      O(next);
    }
  }
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  return (
    <div
      className="soundControl"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) panel(false);
      }}
    >
      <button
        aria-label="Toggle sound"
        title="Sound · Hold for volume"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={() => {
          held.current = false;
          timer.current = window.setTimeout(() => {
            held.current = true;
            panel(!open);
          }, 450);
        }}
        onPointerCancel={stop}
        onPointerLeave={stop}
        onPointerUp={stop}
        onClick={(e) => {
          if (held.current && e.detail) return;
          if (open) panel(false);
          else {
            toggle();
            if (muted) cue("toggle-on");
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") panel(true);
          if (e.key === "Escape") panel(false);
        }}
      >
        {muted || !vol ? <VolumeX /> : <Volume2 />}
      </button>
      {open && (
        <div>
          <output>{vol}%</output>
          <input
            type="range"
            aria-label="Master volume"
            value={vol}
            onChange={(e) => {
              localStorage.volume = e.target.value;
              V(+e.target.value);
              if (muted && +e.target.value) toggle();
              preferences(true);
            }}
          />
        </div>
      )}
    </div>
  );
}
import { VolumeX, Volume2 } from "lucide-react";
document.documentElement.classList.toggle("calm", localStorage.calm === "1");
for (const event of ["contextmenu", "copy", "dragstart", "selectstart"])
  document.addEventListener(event, (e) => {
    if (
      !(e.target as Element).closest?.("input,textarea,.privacy,.shareCard img")
    )
      e.preventDefault();
  });
let frame = 0;
window.addEventListener("pointermove", (e) => {
  if (
    frame ||
    e.pointerType !== "mouse" ||
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    for (const el of document.querySelectorAll<HTMLElement>(
      ".avatar .buddy,.teaBuddy .buddy",
    )) {
      const b = el.getBoundingClientRect();
      el.style.setProperty(
        "--eyeX",
        Math.tanh((e.clientX - b.x - b.width / 2) / 160) * 4 + "px",
      );
      el.style.setProperty(
        "--eyeY",
        Math.tanh((e.clientY - b.y - b.height / 2) / 160) * 3 + "px",
      );
    }
  });
});
