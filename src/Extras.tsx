import { cue, preferences } from "./audio";
import { useState, useRef, useEffect } from "react";
import { Buddy } from "./art";
import { Choice } from "./Choice";
const chapters = [
  [
    "Start here",
    "Draw a clue. Guess the word.",
    "Each turn, one player draws a secret word. Everyone else types guesses in chat. Take turns until everyone has drawn once. That’s one round.",
    "To play with friends, enter a nickname and choose Create room. Use the link icon to invite friends, or copy the six-character code.",
    "Got a code? Choose Join room, enter your nickname and paste the code.",
    "Want to practice? Open Solo studio for a blank canvas without a timer.",
  ],
  [
    "Room setup",
    "Set up a match",
    "As host, choose the number of rounds. Draw time is the time to sketch. The Choose word timer gives the artist time to pick a word.",
    "Use Word choices to offer 2–6 words per turn. Use Human seats to set the player limit. You can add up to two bots without using those seats.",
    "Turn on Lock once started to prevent new players from joining mid-game.",
    "When at least two people are in the room, press Start game.",
  ],
  [
    "Home Alone?",
    "Play on your own with bots",
    "On the home screen, choose Home Alone? and add one to three bots.",
    "Set each bot’s guessing skill. High guesses faster and gets more answers right than Normal.",
    "Pick your rounds and word choices, then press Start bot match. You draw first. When a bot draws, guess in chat.",
    "The match runs in this tab. Leaving or refreshing ends it.",
  ],
  [
    "Word packs",
    "Pick a topic or write your own clues",
    "In the lobby, open Custom words & topics. Select one or more topics, or leave them blank for a mix.",
    "To add your own words, separate them with commas or put each on a new line. Use 2–28 English letters, spaces or hyphens per entry.",
    "For a private list, turn on Only custom words. If Word choices is 4, include at least four different answers.",
    "These choices apply to human artists. Bots draw from their own sketchbook.",
  ],
  [
    "Drawing",
    "Draw the word you picked",
    "Choose a word before the timer runs out. If you wait too long, Scrawl picks one for you.",
    "Choose a tool, a size and a color. The last swatch lets you mix a color. Try drawing a slice and a few toppings for pizza.",
    "Draw the idea without spelling the answer. Mirror copies your strokes on the opposite side. Fill colors an enclosed area.",
    "Made a mistake? Tap Undo, drag the eraser over part of a line, or hold the eraser still on a line to remove the whole stroke.",
  ],
  [
    "Mirror",
    "Draw both sides at once",
    "Select Mirror (M). Hover to see where the copies will land. The dots match your brush size and color.",
    "On a phone, drag to draw. To look first, hold still for a moment, then slide your finger. Lift to finish without drawing.",
    "Right-click or hold the Mirror button. Choose Vertical for left and right, Horizontal for top and bottom, or Four-way for both.",
    "Drag the arrow handles to move the dashed lines. Recenter them from the Mirror menu. Copies beyond the canvas are clipped. Only you see the guides.",
  ],
  [
    "Canvas controls",
    "Zoom and use shortcuts",
    "Point at the detail you want to draw and scroll to zoom. On a phone, pinch around that spot.",
    "Once zoomed in, drag with the right mouse button or two fingers to move around. Tap Reset to see the whole canvas.",
    "On desktop, hold F2 to see a key on each tool, size and color. Release it to hide the labels. The ⇧ symbol means Shift.",
    "Use Ctrl or ⌘ with Z to undo. In Solo studio, press S to save a PNG.",
  ],
  [
    "Guessing",
    "Type your guesses in chat",
    "Watch the drawing and the blanks above it. Type your guess and press Enter or tap Send. Try as often as you like within the chat limit.",
    "On phones, chat opens when it’s your turn to guess. If you close it, tap the chat bubble to bring it back.",
    "Red means wrong. Orange means you’re one edit away. For example, hot is close to hat. Green means correct.",
    "Once you get it right, only the artist and other successful guessers see your new messages.",
  ],
  [
    "Scores & results",
    "Earn points and save drawings",
    "Guess early to earn up to 500 points. The artist earns points when other players guess correctly. Gold marks the leader.",
    "After each turn, rate the drawing with a thumbs up or down. Votes help select highlights and don’t affect points.",
    "The highest score wins. If everyone else leaves during a multiplayer match, the last person wins.",
    "Open Gallery to replay or save sketches. Save highlights before the host starts another game.",
  ],
  [
    "Reactions",
    "React with your character",
    "Press and hold your avatar on the leaderboard until the four faces appear.",
    "Choose Angry, Crying, Vomiting or Confused. Players who have animated reactions enabled will see your choice.",
    "To keep reactions quiet, open Settings and turn off Reaction sounds. You won’t hear anyone’s clips, and your reactions will be silent for everyone.",
  ],
  [
    "Room safety",
    "Vote to remove a player",
    "With at least three humans online, hold the right mouse button on another player’s avatar. On a phone, press and hold the avatar.",
    "The boot shows how many votes they have. Repeat the gesture to withdraw your vote. Each vote lasts one minute.",
    "At 60% of eligible voters, the match pauses for ten seconds. The player facing removal cannot vote.",
    "Choose Don’t to cancel the kick. One person is enough. If everyone votes Kick or time runs out, the player leaves the room.",
  ],
  [
    "Preferences",
    "Adjust volume and motion",
    "On desktop, hover over the speaker to show the slider. Click the speaker to mute or restore sound.",
    "On a phone, tap the speaker to open the slider. Drag it to zero to mute, or raise it to turn sound back on.",
    "Open the gear beside How to play or Leave to adjust sounds, motion and canvas controls. You can also choose whether chat opens automatically on a phone. This browser remembers your settings.",
  ],
];
const switches = [
  [
    "quietReactions",
    "Reaction sounds",
    "Turn off to send silent reactions and mute other players’ clips.",
  ],
  [
    "animatedReactions",
    "Animated reactions",
    "Show reactions on player avatars. You can still send them when hidden.",
  ],
  [
    "hoverSounds",
    "Canvas hover sounds",
    "Play a sound when you hover over tools, sizes or colors.",
  ],
  [
    "countdownTicks",
    "Countdown ticks",
    "Hear the last five seconds of word selection and drawing.",
  ],
  [
    "magnifyTools",
    "Magnify canvas tools",
    "Enlarge tools, sizes and colors under your mouse unless motion is reduced.",
  ],
  [
    "autoChat",
    "Open mobile chat automatically",
    "Open chat when you start guessing. You can always tap the chat button.",
  ],
  [
    "calm",
    "Reduce motion",
    "Limit animations and transitions. Your device’s motion preference also applies.",
  ],
] as const;

export function Preferences() {
  return (
    <section className="settingsSheet">
      <h2>Settings</h2>
      <div>
        {switches.map(([key, title, description]) => (
          <label key={key}>
            <span>
              {title}
              <small>{description}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label={title}
              defaultChecked={
                key === "quietReactions"
                  ? localStorage[key] !== "1"
                  : key === "calm"
                    ? localStorage[key] === "1"
                    : localStorage[key] !== "0"
              }
              onChange={(e) => {
                const on = e.target.checked;
                localStorage[key] = (key === "quietReactions" ? !on : on)
                  ? "1"
                  : "0";
                if (key === "quietReactions") preferences();
                if (key === "calm")
                  document.documentElement.classList.toggle("calm", on);
                cue(on ? "toggle-on" : "toggle-off");
              }}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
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
    const restore = muted || vol === 0;
    if (!vol) localStorage.volume = localStorage.lastVolume || "70";
    localStorage.muted = restore ? "no" : "yes";
    preferences();
    if (restore) cue("toggle-on");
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
    root = useRef<HTMLDivElement>(null);
  function panel(next: boolean) {
    if (next !== open) {
      cue(next ? "expand" : "collapse", 0.28);
      O(next);
    }
  }
  const stop = () => clearTimeout(timer.current);
  const touch = useRef(false);
  useEffect(() => stop, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) O(false);
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open]);
  return (
    <div
      className="soundControl"
      ref={root}
      onPointerEnter={(e) => {
        stop();
        touch.current = e.pointerType === "touch";
        if (
          e.pointerType === "mouse" &&
          matchMedia("(hover:hover) and (pointer:fine)").matches
        )
          O(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse")
          timer.current = window.setTimeout(() => O(false), 240);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          panel(false);
          root.current?.querySelector("button")?.focus();
        }
      }}
      onBlur={(e) => {
        if (
          !e.currentTarget.contains(e.relatedTarget) &&
          !e.currentTarget.matches(":hover") &&
          !(e.relatedTarget as Element | null)?.closest(".chat")
        )
          panel(false);
      }}
    >
      <button
        aria-label="Volume controls"
        aria-expanded={open}
        title="Volume"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          touch.current = e.pointerType === "touch";
        }}
        onClick={() => {
          stop();
          if (
            touch.current ||
            !matchMedia("(hover:hover) and (pointer:fine)").matches
          ) {
            panel(!open);
            return;
          }
          toggle();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") panel(true);
        }}
      >
        {muted || !vol ? <VolumeX /> : <Volume2 />}
      </button>
      {open && (
        <div>
          <output>{muted ? 0 : vol}%</output>
          <input
            type="range"
            aria-label="Master volume"
            value={muted ? 0 : vol}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (n > 0) localStorage.lastVolume = String(n);
              else if (vol > 0) localStorage.lastVolume = String(vol);
              localStorage.volume = String(n);
              localStorage.muted = n ? "no" : "yes";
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
