import { christmasTheme } from "./SnowScene";
import { site, chapters, switches } from "../site";
import { cue, preferences } from "./audio";
import { useState, useRef, useEffect } from "react";
import { Buddy } from "./art";
import { Choice } from "./Choice";

export function Preferences() {
  return (
    <section className="settingsSheet">
      <h2>{site.common.settings}</h2>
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
      <h2>{site.common.help}</h2>
      <nav role="radiogroup" aria-label={site.common.guide}>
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
        label={site.common.guide}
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
      {site.common.disclaimer}{" "}
      <a href={site.routes.privacy}>{site.common.privacy}</a>
    </footer>
  );
}
export function Privacy() {
  return (
    <div
      className={
        "app" +
        (christmasTheme() ? " christmas" : "") +
        (localStorage.dark === "yes" ? " dark" : "")
      }
    >
      <article className="privacy paper">
        <a href={site.routes.home}>{site.privacy.back}</a>
        <h1>{site.common.privacy}</h1>
        <p>{site.common.credit}</p>
        <h2>{site.privacy.playersHeading}</h2>
        <p>{site.privacy.players}</p>
        <h2>{site.privacy.storageHeading}</h2>
        <p>{site.privacy.storage}</p>
        <p>{site.privacy.browser}</p>
        <h2>{site.privacy.sharingHeading}</h2>
        <p>{site.privacy.sharing}</p>
        <h2>{site.privacy.contact}</h2>
        <a href={"mailto:" + site.links.email}>{site.links.email}</a> ·{" "}
        <a href={site.links.portfolio}>{site.privacy.portfolio}</a>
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
        aria-label={site.common.volumeControls}
        aria-expanded={open}
        title={site.common.volume}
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
            aria-label={site.common.masterVolume}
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
