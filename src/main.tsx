import { site } from "../site";
import { createPortal, flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CloudSocket } from "./cloud-socket";
import { io } from "socket.io-client";
import {
  CircleHelp,
  MessageCircle,
  Sun,
  Moon,
  Dices,
  ChevronRight,
  ChevronLeft,
  Users,
  Plus,
  ArrowRight,
  Paintbrush,
  Check,
  Copy,
  X,
  Settings as Gear,
  Send,
  LogOut,
  ThumbsUp,
  ThumbsDown,
  Pencil,
  Clock3,
  SlidersHorizontal,
  Images,
  Play,
  Link2,
} from "lucide-react";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/nunito/index.css";
import "./style.css";
import "./support.css";
import "./extras.css";
import "./season.css";
import { Choice } from "./Choice";
import { drawing } from "./activity";
import { christmasTheme, SnowScene } from "./SnowScene";
import chai from "./kullad.svg";
import { Sound, Guide, Privacy, Footer, Preferences } from "./Extras";
import { Share } from "./Share";
import { fromChaiButton } from "./genie";
import { FirstGame } from "./FirstGame";
import {
  type Player,
  expressions,
  type View,
  type Op,
  type Art,
  type Settings,
  topics,
  rank,
} from "./shared";
import { Backdrop, Logo, Buddy, colors } from "./art";
import { Ink, Board, Replay, highlights } from "./board";

const socket: Pick<CloudSocket, "on" | "emit" | "connected" | "disconnect"> & {
  connect?: () => void;
} =
  import.meta.env.MODE === "cloudflare"
    ? new CloudSocket()
    : io({ autoConnect: false });
let practiceGame: ReturnType<typeof import("./bots").practice> | undefined;
const events = new EventTarget();
function listen<T extends unknown[]>(event: string, fn: (...args: T) => void) {
  socket.on(event, fn);
  events.addEventListener(event, (e) => fn(...(e as CustomEvent<T>).detail));
}
const ink = new Ink();
let current: View | null = null;
let offset = 0;
const notices = new Map([
  ["Vote recorded", site.room.recorded],
  ["Vote withdrawn", site.room.withdrawn],
  ["This room is full.", site.home.full],
  ["This game is locked.", site.home.locked],
  ["Room not found. Check the invite code.", site.home.missing],
]);
const difficultyLabels = [site.home.normal, site.home.mid, site.home.high];
const botLabel = (level: string) =>
  difficultyLabels[["Normal", "Mid", "High"].indexOf(level)] ?? level;
const invite =
  (location.pathname.startsWith(site.routes.room)
    ? location.pathname
        .slice(site.routes.room.length)
        .match(/^[A-Z0-9]{6}/i)?.[0]
        ?.toUpperCase()
    : "") || "";
const random = (n: number) => Math.floor(Math.random() * n);
const profile = () => [random(9), random(5), random(6), random(3)];
const token =
  localStorage.seat ||
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
localStorage.seat = token;
import { clockScale, cue, stopMedia, installAudio, announce } from "./audio";
const teardown = installAudio();
if (import.meta.hot) import.meta.hot.dispose(teardown);
document.addEventListener(
  "click",
  (e) => {
    const button = (e.target as Element).closest?.(
      "button:not(:disabled),a[href]",
    );
    if (!button) return;
    if (button.closest(".guide nav,.snowLever")) return;
    if (
      !document.documentElement.classList.contains("calm") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      button.animate(
        [{ scale: ".95" }, { scale: "1.025", offset: 0.68 }, { scale: "1" }],
        { duration: 180, easing: "ease-out" },
      );
  },
  true,
);
const act = (kind: string, value?: unknown) => {
  if (practiceGame) return practiceGame.send(kind, value);
  if (socket.connected) socket.emit("action", kind, value, current?.turn);
};
const sendInk = (op: Op) => act("ink", op);
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" onClick={close} aria-label={site.common.close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function App() {
  const [v, V] = useState<View | null>(null),
    [modal, M] = useState(""),
    [note, N] = useState(""),
    [offline, O] = useState(false);
  const [dark, D] = useState(localStorage.dark === "yes");
  const [name, A] = useState<string>(localStorage.nickname || ""),
    [look, L] = useState<number[]>(
      localStorage.look
        ? [...JSON.parse(localStorage.look), 0].slice(0, 4)
        : [0, 0, 0, 0],
    );
  useEffect(() => {
    localStorage.look = JSON.stringify(look);
  }, [look]);
  const [code, C] = useState(invite),
    [join, J] = useState(!!invite),
    [solo, S] = useState(false),
    [gallery, G] = useState<Art[]>([]);
  const [busy, B] = useState(false),
    [practice] = useState(() => new Ink());
  const toast = useRef(0);
  const [showThanks, setShowThanks] = useState(false);
  const dock = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (v || solo || join) return;
    const link = dock.current;
    if (!link) return;
    const check = () => {
      const gap = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (gap <= 3 || gap > 42) link.classList.toggle("atBottom", gap <= 3);
    };
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    check();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      link.classList.remove("atBottom");
    };
  }, [v, solo, join]);
  const festive = christmasTheme(look);
  const previous = useRef({ festive, modal });
  useEffect(() => {
    if (festive && !previous.current.festive) cue("bonus");
    else if (modal && modal !== previous.current.modal) cue("open");
    else if (!modal && previous.current.modal && !v && !busy) cue("close");
    previous.current = { festive, modal };
  }, [festive, modal, v, busy]);
  const participated = useRef(false);
  function notice(s: string) {
    if (
      /^(Choose a nickname|Enter the 6|Room not found|This room|Invalid|Add at least|Could not)/.test(
        s,
      )
    )
      cue("error");
    N(s);
    clearTimeout(toast.current);
    toast.current = window.setTimeout(() => N(""), 3300);
  }
  function enter(id: string) {
    if (name.trim().length < 2) return notice(site.home.nicknameError);
    if (join && id.length !== 6) return notice(site.home.codeError);
    localStorage.nickname = name.trim();
    localStorage.look = JSON.stringify(look);
    B(true);
    socket.connect?.();
    socket.emit("join", { name, look, code: id, key: token });
  }
  const [levels, levelsSet] = useState([0, 1, 2]),
    [count, countSet] = useState(1),
    [rounds, roundsSet] = useState(1),
    [wordCount, setWordCount] = useState(3);
  async function startPractice() {
    B(true);
    try {
      const { practice } = await import("./bots");
      const nickname = name.trim() || "Player";
      if (nickname.replace(/[^\p{L}\p{N} _!.-]/gu, "").trim().length < 2) {
        M("");
        notice(site.home.botNicknameError);
        return;
      }
      if (name.trim()) localStorage.nickname = nickname;
      practiceGame = practice(
        nickname,
        look,
        levels.slice(0, count),
        rounds,
        wordCount,
        (event, ...detail) =>
          events.dispatchEvent(new CustomEvent(event, { detail })),
      );
      M("");
    } catch (err) {
      M("");
      notice(err instanceof Error ? err.message : site.home.botError);
    } finally {
      B(false);
    }
  }
  function home(msg = "") {
    stopMedia();
    practiceGame?.stop();
    practiceGame = undefined;
    sessionStorage.removeItem("last");
    participated.current = false;
    setShowThanks(false);
    current = null;
    socket.disconnect();
    V(null);
    B(false);
    O(false);
    S(false);
    M("");
    J(false);
    C("");
    G([]);
    ink.reset();
    history.replaceState({}, "", site.routes.home);
    if (msg) notice(msg);
  }
  useEffect(() => {
    let lost = false;
    let ballot: "check" | "uncheck" | undefined;
    listen("connect", () => {
      if (current)
        socket.emit("join", {
          name: localStorage.nickname,
          look: JSON.parse(localStorage.look),
          key: token,
          code: current.code,
        });
    });
    listen("connect_error", () => {
      if (!current) {
        socket.disconnect();
        B(false);
        cue("error");
        notice(site.home.connectionError);
      } else O(true);
    });
    listen("disconnect", () => {
      if (current && !lost) {
        lost = true;
        cue("disconnect");
        O(true);
      }
    });
    listen("removed", (msg: string) => {
      lost = false;
      cue(msg ? "delete" : "back");
      home(msg === "Removed by room vote." ? site.home.removed : msg);
    });
    listen("notice", (msg: string) => {
      // Match the original server messages even when the public wording changes.
      if (msg === "Vote recorded") ballot = "check";
      if (msg === "Vote withdrawn") ballot = "uncheck";
      if (msg.startsWith("Voting ")) cue("blocked", 0.28);
      if (msg === "Removed by room vote.") return home(site.home.removed);
      const message = notices.get(msg) ?? msg;
      if (
        current &&
        (msg === "This room is full." ||
          msg === "This game is locked." ||
          msg.includes("Room not found"))
      )
        return home(message);
      B(false);
      notice(message);
    });
    listen("view", (view: View) => {
      if (ballot && !view.trial) cue(ballot, 0.3);
      ballot = undefined;
      if (view.turn !== current?.turn) ink.reset();
      if (lost) {
        lost = false;
        cue("connect");
      } else announce(current, view);
      if (view.phase === "lobby") G([]);
      if (!current && view.code)
        history.replaceState({}, "", site.routes.room + view.code);
      if (view.phase === "lobby" || view.phase === "starting")
        participated.current = false;
      if (view.phase === "draw" || view.phase === "pick")
        participated.current = true;
      if (view.phase === "end" && current?.phase !== "end") {
        if (
          participated.current &&
          !view.lastStanding &&
          view.players.some((p) => p.id === view.me) &&
          !localStorage.getItem("scrawl.firstGamePrompt")
        ) {
          setShowThanks(true);
        }
        participated.current = false;
      }
      current = view;
      offset = view.now - Date.now();
      V(view);
      O(false);
      B(false);
    });
    listen("op", (turn: number, op: Op) => {
      if (current?.turn === turn) {
        drawing(op);
        ink.add(op);
      }
    });
    listen("history", (turn: number, ops: Op[]) => {
      if (current?.turn === turn) {
        ink.reset(ops);
        V({ ...current });
      }
    });
    listen("gallery", G);
    if (invite && name && sessionStorage.last === invite) enter(invite);
  }, []);
  useEffect(() => {
    if (v?.code) sessionStorage.last = v.code;
    else if (!invite) sessionStorage.removeItem("last");
  }, [v?.code]);
  function edit(i: number, n: number) {
    if (
      look[i] !== n &&
      !(
        (i === 0 && n === 8 && look[2] === 5) ||
        (i === 2 && n === 5 && look[0] === 8)
      )
    )
      cue("select");
    L(look.map((x, j) => (i === j ? n : x)));
  }
  useEffect(() => {
    function title() {
      const seconds = v
        ? Math.ceil((v.deadline - offset - Date.now()) / 1000)
        : 0;
      const text = !v
        ? solo
          ? site.home.solo
          : site.room.title
        : v.phase === "lobby"
          ? site.room.waiting
          : v.phase === "end"
            ? site.room.end
            : v.phase === "summary"
              ? site.room.results
              : v.trial
                ? site.room.voting
                : v.hits[v.me]
                  ? "🎉 You got it!"
                  : seconds <= 10 && seconds > 0
                    ? "⏳ " + seconds + "s remaining!"
                    : v.drawer === v.me
                      ? "🎨 Your turn!"
                      : v.phase === "draw"
                        ? "✏️ " +
                          v.players.find((p) => p.id === v.drawer)?.name +
                          " " +
                          site.room.drawing
                        : v.phase === "pick"
                          ? site.room.choosing
                          : site.room.starting;
      const next = text + " \u00b7 " + site.name;
      if (document.title !== next) document.title = next;
    }
    title();
    if (!v?.deadline) return;
    const id = setInterval(title, 500);
    return () => clearInterval(id);
  }, [v, solo]);
  const room = v?.code;
  async function copy(codeOnly = false) {
    if (!room) return;
    const url = codeOnly ? room : location.origin + site.routes.room + room;
    try {
      await navigator.clipboard.writeText(url);
      cue("copy");
      notice(codeOnly ? site.room.codeCopied : site.room.linkCopied);
    } catch {
      cue("error");
      prompt(
        codeOnly ? site.room.copyCodePrompt : site.room.copyLinkPrompt,
        url,
      );
    }
  }
  return (
    <div
      className={
        "app" +
        (dark ? " dark" : "") +
        (festive ? " christmas" : "") +
        (solo ? " studioDesk" : v ? " gameDesk" : "")
      }
    >
      {!solo && !v && (festive ? <SnowScene /> : <Backdrop />)}
      <header>
        <div className="row">
          <button
            className="openSettings"
            aria-label={site.common.settings}
            title={site.common.settings}
            onClick={() => M("settings")}
          >
            <Gear />
          </button>{" "}
          {v || solo ? (
            <button
              aria-label={site.common.leave}
              className="leaveGame"
              onClick={() => M("leave")}
            >
              <LogOut />
              <span>{site.common.leave}</span>
            </button>
          ) : (
            <button onClick={() => M("help")}>
              <CircleHelp />
              {site.common.help}
            </button>
          )}
          {v?.code && (
            <div
              className="roomShare"
              role="group"
              aria-label={site.room.sharing}
            >
              <strong>{room}</strong>
              <button
                className="copyRoomLink"
                title={site.room.copyLink}
                aria-label={site.room.copyLink}
                onClick={() => copy()}
              >
                <Link2 />
              </button>
              <button
                title={site.room.copyCode}
                aria-label={site.room.copyCode}
                onClick={() => copy(true)}
              >
                <Copy />
              </button>
            </div>
          )}
        </div>
        {(v || solo) && <Logo />}
        <div className="row">
          <Sound />
          <button
            aria-label={site.common.toggleTheme}
            title={site.common.theme}
            onClick={() => {
              cue(dark ? "toggle-off" : "toggle-on");
              localStorage.dark = dark ? "no" : "yes";
              D(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      {offline && <strong className="toast">{site.room.reconnecting}</strong>}
      {!v && !solo && (
        <main className="home">
          <Logo />
          <p className="tag">{site.home.tagline}</p>
          <section className="paper entry">
            <div className="character">
              <button
                className="plain avatar"
                onClick={() => M("edit")}
                aria-label={site.home.customizeAvatar}
              >
                <Buddy look={look} />
              </button>
              <div className="row">
                <button onClick={() => M("edit")}>
                  <SlidersHorizontal />
                  {site.home.customize}
                </button>
                <button
                  title={site.home.randomize}
                  aria-label={site.home.randomize}
                  onClick={() => {
                    cue("select");
                    L(profile());
                  }}
                >
                  <Dices />
                </button>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enter(join ? code : "");
              }}
            >
              <label>
                {site.home.nickname}
                <input
                  value={name}
                  onChange={(e) => A(e.target.value)}
                  placeholder={site.home.namePlaceholder}
                  maxLength={16}
                  autoComplete="off"
                />
              </label>
              {join && (
                <label>
                  {site.home.roomCode}
                  <input
                    maxLength={6}
                    value={code}
                    onChange={(e) => C(e.target.value.trim().toUpperCase())}
                    placeholder={site.home.codePlaceholder}
                  />
                </label>
              )}
              <button disabled={busy} className="yellow big">
                {join ? <Users /> : <Plus />}
                {busy
                  ? site.home.connecting
                  : join
                    ? site.home.join
                    : site.home.create}
                <ArrowRight className="arrow" />
              </button>
              <button
                type="button"
                className="big"
                onClick={() => {
                  cue(join ? "back" : "forward");
                  J(!join);
                  C("");
                }}
              >
                {join ? <ChevronLeft /> : <Users />}
                {join ? site.common.back : site.home.join}
              </button>
              {!join && (
                <button
                  disabled={busy}
                  type="button"
                  className="botEntry"
                  onClick={() => M("bots")}
                >
                  <Users />
                  {site.home.alone} <small>{site.home.bots}</small>
                </button>
              )}
            </form>
          </section>
          <button
            className="plain studio"
            onClick={() => {
              cue("open");
              S(true);
            }}
          >
            <Paintbrush />
            {site.home.solo}
            <ChevronRight />
          </button>
        </main>
      )}
      {!v && !solo && <Footer />}
      {v?.trial && <Trial v={v} />}{" "}
      {((!v && !solo && !join) || v?.phase === "end" || showThanks) && (
        <a
          ref={dock}
          aria-label={site.support.button}
          className={"chaiLink" + (v ? " resultsDock" : "")}
          href={site.routes.support}
          onClick={fromChaiButton}
          target={v ? "_blank" : undefined}
          rel="noopener noreferrer"
        >
          <img src={chai} alt="" />
          <span>{site.support.button}</span>
        </a>
      )}
      {showThanks && (
        <FirstGame dock={dock} done={() => setShowThanks(false)} />
      )}
      {solo && (
        <main className="solo paper">
          <h2>{site.home.solo}</h2>
          <small className="keyTip">{site.canvas.shortcuts}</small>
          <Board ink={practice} send={() => {}} solo />
        </main>
      )}
      {v && (
        <Game
          key={v.phase === "end" ? "end" : "game"}
          v={v}
          copy={() => copy()}
          gallery={gallery}
        />
      )}
      {modal === "leave" && (
        <Modal
          close={() => {
            if (v) cue("close");
            M("");
          }}
        >
          <h2>{solo ? site.home.leaveStudio : site.home.leaveRoom}</h2>
          <p>{solo ? site.home.studioWarning : site.home.roomWarning}</p>
          <button
            className="yellow"
            onClick={() => {
              if (solo) home();
              else if (socket.connected) act("leave");
              else home();
            }}
          >
            {site.common.leave}
          </button>
        </Modal>
      )}
      {modal === "bots" && (
        <Modal
          close={() => {
            if (!busy) M("");
          }}
        >
          <div className="botSetup">
            <h2>{site.home.alone}</h2>
            <p>{site.home.botDescription}</p>
            <div className="row">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  aria-pressed={n === count}
                  onClick={() => {
                    if (n !== count) cue("select");
                    countSet(n);
                  }}
                >
                  {n} {n === 1 ? site.home.botSingle : site.home.botPlural}
                </button>
              ))}
            </div>
            {levels.slice(0, count).map((level, i) => (
              <label key={i}>
                <Buddy
                  look={
                    [
                      [2, 0, 1, 1],
                      [3, 1, 2, 2],
                      [1, 0, 3, 0],
                    ][i]
                  }
                />
                {site.home.botNames[i]}
                <Choice
                  label={
                    site.home.bot + " " + (i + 1) + " " + site.home.knowledge
                  }
                  items={difficultyLabels}
                  index={level}
                  change={(n) =>
                    levelsSet(levels.map((v, j) => (i === j ? n : v)))
                  }
                />
              </label>
            ))}
            <label>
              {site.room.choices}
              <Choice
                label={site.room.choices}
                items={["2", "3", "4", "5", "6"]}
                index={wordCount - 2}
                change={(i) => setWordCount(i + 2)}
              />
            </label>{" "}
            <label>
              {site.room.rounds}
              <Choice
                label={site.room.rounds}
                items={["1", "2", "3"]}
                index={rounds - 1}
                change={(i) => roundsSet(i + 1)}
              />
            </label>
            <button
              disabled={busy}
              className="yellow big"
              onClick={startPractice}
            >
              {busy ? site.home.loading : site.home.startBots}
            </button>
          </div>
        </Modal>
      )}
      {modal === "settings" && (
        <Modal
          close={() => {
            if (v) cue("close");
            M("");
          }}
        >
          <Preferences />
        </Modal>
      )}
      {modal === "help" && (
        <Modal close={() => M("")}>
          <Guide />
        </Modal>
      )}
      {modal === "edit" && (
        <Modal close={() => M("")}>
          <h2>{site.home.character}</h2>
          <div
            className={"hatPreview" + (look[2] === 5 ? " festiveChoice" : "")}
          >
            <Buddy look={look} />
          </div>
          <div className="row kinds">
            {[site.home.blob, site.home.kitty, site.home.bear].map((n, i) => (
              <button
                key={n}
                className={look[3] === i ? "active" : ""}
                aria-pressed={look[3] === i}
                onClick={() => edit(3, i)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="row swatches">
            {colors.map((color, i) => (
              <button
                key={color}
                className={i === 8 ? "festiveChoice" : undefined}
                aria-label={
                  i === 8
                    ? site.home.christmasRed
                    : site.home.color + " " + (i + 1)
                }
                style={{ background: color }}
                onClick={() => edit(0, i)}
              >
                {i === look[0] && <Check />}
              </button>
            ))}
          </div>
          {[site.home.expression, site.home.headwear].map((label, i) => (
            <div className="row cycle" key={i}>
              <button
                aria-label={site.home.previous + " " + label}
                onClick={() => edit(i + 1, (look[i + 1] + 4 + i) % (5 + i))}
              >
                <ChevronLeft />
              </button>
              {i === 1 && look[2] === 5 ? site.home.santaHat : label}{" "}
              {look[i + 1] + 1}/{5 + i}
              <button
                aria-label={site.home.next + " " + label}
                onClick={() => edit(i + 1, (look[i + 1] + 1) % (5 + i))}
              >
                <ChevronRight />
              </button>
            </div>
          ))}
          <button
            className="yellow big"
            onClick={() => {
              localStorage.look = JSON.stringify(look);
              M("");
            }}
          >
            {site.common.done}
          </button>
        </Modal>
      )}
      {note && (
        <div role="status" className="toast">
          {note}
        </div>
      )}
    </div>
  );
}
function ChatBox({ v, slot }: { v: View; slot: HTMLSpanElement | null }) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const drawing = v.phase === "draw";
  const guessing = drawing && v.me !== v.drawer;
  useEffect(() => {
    if (v.phase !== "lobby" || v.trial) return;
    function volumeDone(e: Event) {
      if (
        (e.target as Element)?.closest?.(".soundControl") &&
        !matchMedia("(max-width:660px)").matches
      )
        field.current?.focus({ preventScroll: true });
    }
    document.addEventListener("click", volumeDone);
    return () => document.removeEventListener("click", volumeDone);
  }, [v.phase, v.trial]);
  const dismissed = useRef(false);
  function closeChat() {
    dismissed.current = true;
    field.current?.blur();
    setOpen(false);
  }
  useLayoutEffect(() => {
    if (open) field.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const phone = matchMedia("(max-width:660px)");
    function update() {
      if (!drawing || !phone.matches) setOpen(false);
      else if (guessing && !dismissed.current && localStorage.autoChat !== "0")
        setOpen(true);
    }
    update();
    phone.addEventListener("change", update);
    return () => phone.removeEventListener("change", update);
  }, [drawing, guessing]);
  useEffect(() => {
    if (!guessing || v.trial) return;
    let frame = 0;
    function restore() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (
          document.querySelector("dialog[open]") ||
          document.activeElement?.matches("textarea") ||
          (matchMedia("(max-width:660px)").matches && !open)
        )
          return;
        field.current?.focus({ preventScroll: true });
      });
    }
    restore();
    function escapeFocus(e: KeyboardEvent) {
      if (e.key === "Escape") restore();
    }
    document.addEventListener("click", restore, true);
    document.addEventListener("contextmenu", restore, true);
    document.addEventListener("pointerup", restore, true);
    document.addEventListener("keydown", escapeFocus, true);
    window.addEventListener("focus", restore);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", restore, true);
      document.removeEventListener("contextmenu", restore, true);
      document.removeEventListener("pointerup", restore, true);
      document.removeEventListener("keydown", escapeFocus, true);
      window.removeEventListener("focus", restore);
    };
  }, [guessing, open, v.trial]);
  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    function fit() {
      root.style.setProperty(
        "--visible",
        (viewport?.height ?? window.innerHeight) + "px",
      );
      root.style.setProperty("--top", (viewport?.offsetTop ?? 0) + "px");
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        cue("collapse", 0.3);
        closeChat();
      }
    }
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    window.addEventListener("keydown", escape);
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      window.removeEventListener("keydown", escape);
      root.style.removeProperty("--top");
      root.style.removeProperty("--visible");
    };
  }, [open]);

  const [text, T] = useState(""),
    ref = useRef<HTMLDivElement>(null);
  const trigger = (
    <button
      className="chatFab yellow"
      aria-label={site.chat.open}
      aria-expanded={open}
      onClick={() => {
        cue("expand", 0.3);
        flushSync(() => setOpen(true));
      }}
    >
      <MessageCircle />
    </button>
  );
  const privateMode =
    v.phase === "draw" && (v.me === v.drawer || !!v.hits[v.me]);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [v.chat, open]);
  useEffect(() => T(""), [privateMode, v.turn]);
  return (
    <>
      {drawing && (slot ? createPortal(trigger, slot) : trigger)}
      <section
        className={
          "paper chat" +
          (drawing ? " drawerChat" : "") +
          (drawing && open ? " chatOpen" : "")
        }
      >
        {drawing && (
          <button
            className="hideChat"
            aria-label={site.chat.close}
            onClick={() => {
              cue("collapse", 0.3);
              closeChat();
            }}
          >
            <X />
          </button>
        )}
        <h3>{privateMode ? site.chat.artist : site.chat.room}</h3>
        <div className="feed" aria-live="polite" ref={ref}>
          {v.chat.map((m, i) => (
            <div
              className={
                m.result === "close"
                  ? "closeGuess"
                  : (m.result ??
                    (m.private ? "whisper" : m.name ? "" : "system"))
              }
              key={i}
            >
              {m.name && <b>{m.name} </b>}
              {m.text}
              {m.result && (
                <small>
                  {" "}
                  {m.result === "correct"
                    ? site.chat.right
                    : m.result === "close"
                      ? site.chat.closeGuess
                      : site.chat.wrong}
                </small>
              )}
            </div>
          ))}
        </div>
        {privateMode && (
          <small>
            {v.me !== v.drawer ? site.chat.correct + " " : ""}
            {site.chat.privateHint}
          </small>
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) act("chat", text);
            T("");
          }}
        >
          <input
            ref={field}
            enterKeyHint="send"
            value={text}
            maxLength={80}
            onChange={(e) => T(e.target.value)}
            disabled={!["draw", "lobby"].includes(v.phase)}
            placeholder={
              privateMode
                ? site.chat.privatePlaceholder
                : v.phase === "draw"
                  ? site.chat.guessPlaceholder
                  : site.chat.chatPlaceholder
            }
          />
          <button title={site.chat.send} className="yellow">
            <Send />
          </button>
        </form>
      </section>
    </>
  );
}
function Lobby({ v, copy }: { v: View; copy: () => void }) {
  const host = v.host === v.me,
    s = v.settings,
    bots = v.players.filter((p) => p.bot),
    can = v.players.filter((p) => !p.bot && !p.away).length >= 2;

  const change = (patch: Partial<Settings>) =>
    act("settings", {
      ...patch,
    });
  return (
    <section className="paper lobby">
      <h2>{site.room.lobby}</h2>
      <button className="invite" onClick={copy}>
        <Link2 />
        {site.room.copyLink}
      </button>
      {(
        [
          ["rounds", site.room.rounds, 1, 10],
          ["time", site.room.drawTime, 30, 180],
          ["choiceTime", site.room.chooseTime, 5, 60],
          ["wordCount", site.room.choices, 2, 6],
          [
            "max",
            site.room.seats,
            Math.max(2, v.players.length - bots.length),
            10,
          ],
        ] as const
      ).map(([k, label, min, max]) => (
        <div key={k} className="row option">
          {label}
          <div className="row">
            <button
              disabled={!host || s[k] <= min}
              aria-label={site.common.decrease + " " + label}
              onClick={() => act("decrease", k)}
            >
              −
            </button>
            <strong>
              {s[k]}
              {k === "time" || k === "choiceTime" ? "s" : ""}
            </strong>
            <button
              disabled={!host || s[k] >= max}
              aria-label={site.common.increase + " " + label}
              onClick={() => act("increase", k)}
            >
              +
            </button>
          </div>
        </div>
      ))}
      {host && (
        <div className="roomBots">
          <div className="row option">
            {site.room.bots}{" "}
            <div className="row">
              <button
                aria-label={site.room.removeBot}
                disabled={!bots.length}
                onClick={() => act("kick", bots[bots.length - 1].id)}
              >
                −
              </button>
              <strong>{bots.length}/2</strong>
              <button
                disabled={bots.length >= 2}
                aria-label={site.room.addBot}
                onClick={() => act("addBot", 0)}
              >
                +
              </button>
            </div>
          </div>
          {bots.map((p) => (
            <div className="row option" key={p.id}>
              <span>🤖 {p.name}</span>
              <Choice
                label={p.name + " " + site.home.knowledge}
                items={difficultyLabels}
                index={["Normal", "Mid", "High"].indexOf(p.bot!)}
                change={(n) => act("botLevel", [p.id, n])}
              />
              <button
                aria-label={site.room.remove + " " + p.name}
                onClick={() => act("kick", p.id)}
              >
                −
              </button>
            </div>
          ))}
          <small>{site.room.botNote}</small>
        </div>
      )}
      <label className="roomLock">
        {site.room.lock}
        <input
          role="switch"
          type="checkbox"
          disabled={!host}
          checked={s.lock}
          onChange={() => change({ lock: !s.lock })}
        />
      </label>
      {host && (
        <details
          onToggle={(e) =>
            cue(e.currentTarget.open ? "expand" : "collapse", 0.32)
          }
        >
          <summary>
            {site.room.customTopics}{" "}
            {s.only
              ? site.room.customOnly
              : s.topics.length
                ? s.topics.length + " selected"
                : site.room.allWords}
          </summary>
          <div className="packs">
            {topics.map((t) => (
              <button
                key={t}
                disabled={s.only}
                className={s.topics.includes(t) ? "active" : ""}
                aria-pressed={s.topics.includes(t)}
                onClick={() =>
                  change({
                    topics: s.topics.includes(t)
                      ? s.topics.filter((x) => x !== t)
                      : [...s.topics, t],
                  })
                }
              >
                {t}
              </button>
            ))}
          </div>
          <small>{site.room.topicHint}</small>
          <textarea
            placeholder={site.room.wordPlaceholder}
            defaultValue={s.custom}
            maxLength={4000}
            onBlur={(e) => change({ custom: e.target.value })}
          />
          <label>
            <input
              type="checkbox"
              checked={s.only}
              onChange={() => change({ only: !s.only })}
            />{" "}
            {site.room.onlyCustom}
            {s.wordCount}+)
          </label>
        </details>
      )}
      {!host && (
        <small>
          {s.only
            ? site.room.customWords
            : s.topics.join(", ") || site.room.allWords}
        </small>
      )}
      {host ? (
        <button
          disabled={!can}
          className="yellow big"
          onClick={() => act("start")}
        >
          <Play />
          {can ? site.room.start : site.room.waitingFriend}
        </button>
      ) : (
        <p>{site.room.waitingHost}</p>
      )}
    </section>
  );
}
function Trial({ v }: { v: View }) {
  const t = v.trial!,
    ref = useRef<HTMLDialogElement>(null),
    [now, N] = useState(Date.now());
  useLayoutEffect(() => {
    ref.current?.showModal();
    const i = setInterval(() => N(Date.now()), 150);
    return () => clearInterval(i);
  }, []);
  return (
    <dialog className="trial" ref={ref} onCancel={(e) => e.preventDefault()}>
      <h2>
        {site.room.remove} {v.players.find((p) => p.id === t.id)?.name}?
      </h2>
      <strong>{Math.max(0, Math.ceil((t.end - now - offset) / 1000))}s</strong>
      <p>{site.room.vetoNote}</p>
      {v.me !== t.id && (
        <div className="row">
          <button className="yellow" onClick={() => act("veto", t.id)}>
            {site.room.veto}
          </button>
          <button
            disabled={t.yes.includes(v.me)}
            onClick={() => act("confirm", t.id)}
          >
            {site.room.kick}
          </button>
        </div>
      )}
    </dialog>
  );
}
function Character({
  player,
  own,
  now,
}: {
  player: Player;
  own: boolean;
  now: number;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  function cancel() {
    clearTimeout(timer.current);
  }
  useEffect(() => cancel, []);
  const reaction = player.reaction;
  const mood =
    reaction && reaction.until > now && localStorage.animatedReactions !== "0"
      ? reaction.name
      : undefined;
  const avatar = <Buddy look={player.look} mood={mood} />;
  if (!own && (player.bot || current?.phase === "end")) return avatar;
  if (!own)
    return (
      <button
        className="plain kickTarget"
        aria-label={site.room.voteAgainst + " " + player.name}
        title={site.room.voteHint}
        onPointerDown={(e) => {
          if (
            current?.phase === "end" ||
            !(e.button === 2 || e.pointerType === "touch")
          )
            return;
          cancel();
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          el.classList.add("voting");
          timer.current = window.setTimeout(() => {
            el.classList.remove("voting");
            act("ballot", player.id);
          }, 800);
        }}
        onPointerUp={(e) => {
          cancel();
          e.currentTarget.classList.remove("voting");
        }}
        onLostPointerCapture={(e) => {
          cancel();
          e.currentTarget.classList.remove("voting");
        }}
        onPointerCancel={cancel}
      >
        {avatar}
      </button>
    );
  return (
    <>
      <button
        className="plain reactButton"
        aria-label={site.room.chooseReaction}
        title={site.room.reactHint}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          cancel();
          e.currentTarget.setPointerCapture(e.pointerId);
          timer.current = window.setTimeout(() => {
            cue("expand", 0.28);
            setOpen(true);
          }, 450);
        }}
        onPointerUp={(e) => {
          cancel();
          if (open)
            document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLButtonElement>(".expressions button")
              ?.click();
        }}
        onLostPointerCapture={cancel}
        onPointerCancel={cancel}
        onClick={(e) => {
          if (!e.detail) {
            cue("expand", 0.28);
            setOpen(true);
          }
        }}
      >
        {avatar}
      </button>
      {open &&
        createPortal(
          <Modal
            close={() => {
              cue("collapse", 0.28);
              setOpen(false);
            }}
          >
            <Buddy look={player.look} />
            <div className="expressions">
              {expressions.map((name) => (
                <button
                  key={name}
                  aria-label={name}
                  onClick={() => {
                    act(
                      "expression",
                      localStorage.quietReactions === "1"
                        ? { name, silent: true }
                        : name,
                    );
                    setOpen(false);
                  }}
                >
                  <Buddy look={player.look} mood={name} />
                  {name}
                </button>
              ))}
            </div>
          </Modal>,
          document.querySelector(".app")!,
        )}
    </>
  );
}
function Game({
  v,
  copy,
  gallery,
}: {
  v: View;
  copy: () => void;
  gallery: Art[];
}) {
  const [now, time] = useState(Date.now()),
    [index, I] = useState(-1);
  useEffect(() => {
    const id = setInterval(() => time(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(
    0,
    Math.ceil((v.deadline - (v.trial?.start ?? now + offset)) / 1000),
  );
  const tick = useRef("");
  useEffect(() => {
    if (v.trial || left < 1 || left > 5 || !["draw", "pick"].includes(v.phase))
      return;
    const key = v.turn + v.phase + left;
    if (tick.current !== key) {
      tick.current = key;
      if (localStorage.countdownTicks !== "0")
        cue("progress-step", 0.26, 1 + (5 - left) * 0.05);
    }
  }, [left, v.phase, v.turn, v.trial]);
  const artist = v.drawer === v.me,
    drawer = v.players.find((p) => p.id === v.drawer);
  const [slot, setSlot] = useState<HTMLSpanElement | null>(null);
  const players = [...v.players].sort(
    (a, b) =>
      Number(b.id === v.lastStanding) - Number(a.id === v.lastStanding) ||
      rank(a, b),
  );
  const leader = players[0]?.score > 0 ? players[0].id : "";
  const prev = useRef({ id: "", order: [] as string[] });
  const gold = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = gold.current;
    if (
      el &&
      prev.current.id !== leader &&
      !document.documentElement.classList.contains("calm") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const step = el.parentElement!.offsetHeight;
      const distance = Math.max(1, prev.current.order.indexOf(leader)) * step;
      el.animate(
        [
          { transform: "translateY(0)", opacity: 0 },
          {
            transform: "translateY(" + distance + "px)",
            opacity: 0.92,
            offset: 0.36,
          },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 640, easing: "ease-in-out" },
      );
      const rows =
        el.parentElement!.parentElement!.querySelectorAll<HTMLElement>(
          ".player",
        );
      players.forEach((p, i) => {
        const old = prev.current.order.indexOf(p.id);
        if (old < 0 || old === i) return;
        for (const child of rows[i].children)
          if (!child.classList.contains("gold"))
            child.animate(
              [
                { transform: "translateY(" + (old - i) * step + "px)" },
                { transform: "translateY(0)" },
              ],
              {
                duration: 410,
                delay: 230,
                fill: "backwards",
                easing: "ease-out",
              },
            );
      });
    }
    prev.current = { id: leader, order: players.map((p) => p.id) };
  }, [leader, v.players]);
  const character = (p: Player) => (
    <Character player={p} own={p.id === v.me} now={now + offset} />
  );
  const scores = (
    <section className="paper scores">
      <h3>
        {v.phase === "lobby"
          ? site.room.humans +
            " " +
            v.players.filter((p) => !p.bot).length +
            "/" +
            v.settings.max
          : site.room.leaderboard}
      </h3>
      {players.map((p, i) => (
        <div
          className={"row player" + (v.me === p.id ? " mine" : "")}
          key={p.id}
        >
          {leader === p.id && (
            <span
              ref={gold}
              className="gold"
              role="img"
              aria-label={site.room.leader}
            />
          )}
          <small>{i + 1}</small>
          <span className="portrait">
            {character(p)}
            {!!v.counts?.[p.id] && (
              <small key={v.counts[p.id]} className="boot">
                🥾{v.counts[p.id]}
              </small>
            )}
          </span>
          <div className="info">
            <b
              title={
                p.bot ? site.room.botTitle + " " + botLabel(p.bot) : p.name
              }
            >
              {p.bot && <span aria-label={site.room.bot}>🤖 </span>}
              {p.name}
              {p.bot && <em> · {botLabel(p.bot)}</em>}
            </b>
            <small>
              {p.away
                ? site.room.offline +
                  " " +
                  Math.max(
                    0,
                    Math.ceil((p.away + 30000 - now - offset) / 1000),
                  ) +
                  "s"
                : v.phase === "lobby"
                  ? p.id === v.host
                    ? site.room.host
                    : site.room.ready
                  : p.score + " pts" + (p.bot ? " · Bot" : "")}
            </small>
          </div>
          {p.id === v.creator && <Gear aria-label={site.room.creator} />}
          {v.phase === "lobby" ? (
            p.id === v.host ? null : (
              v.me === v.host && (
                <button
                  className="plain"
                  title={site.room.removePlayer}
                  onClick={() => {
                    cue("open", 0.3);
                    if (confirm(site.room.remove + " " + p.name + "?"))
                      act("kick", p.id);
                    else cue("cancel", 0.3);
                  }}
                >
                  <X />
                </button>
              )
            )
          ) : v.phase === "summary" && v.hits[p.id] ? (
            <small>+{v.hits[p.id]}</small>
          ) : v.drawer === p.id ? (
            <Pencil />
          ) : v.hits[p.id] ? (
            <Check />
          ) : null}
        </div>
      ))}
    </section>
  );
  if (v.phase === "end")
    return (
      <main className="results paper">
        <h2>
          {v.lastStanding ? players[0].name + " wins!" : site.room.gameOver}
        </h2>
        {v.lastStanding && <span>{site.room.lastStanding}</span>}
        <div className="podium">
          {players.slice(0, 3).map((p, i) => (
            <div key={p.id}>
              {character(p)}
              <b>{p.name}</b>
              <strong>
                #{i + 1} · {p.score}
              </strong>
            </div>
          ))}
        </div>
        <Share players={players} gallery={gallery} />
        {gallery.some((a) => a.ops.length > 0) && (
          <button
            className="invite"
            onClick={() => highlights(gallery, players[0].name)}
          >
            <Images />
            {site.room.saveHighlights}
          </button>
        )}
        <div className="row">
          {!!gallery.length && (
            <button
              onClick={() => {
                cue("open");
                I(0);
              }}
            >
              <Images />
              {site.room.gallery}
              {gallery.length})
            </button>
          )}
          {v.host === v.me && (
            <button
              className="yellow"
              onClick={() => {
                I(-1);
                act("reset");
              }}
            >
              {site.room.playAgain}
            </button>
          )}
        </div>
        {scores}
        {gallery[index] && (
          <Modal
            close={() => {
              cue("close");
              I(-1);
            }}
          >
            <h2>{gallery[index].word}</h2>
            <p>
              {site.room.by} {gallery[index].artist} · 👍 {gallery[index].up} 👎{" "}
              {gallery[index].down}
            </p>
            <Replay ops={gallery[index].ops} name={gallery[index].word} />
            <div className="row cycle">
              <button
                aria-label={site.room.previousDrawing}
                disabled={!index}
                onClick={() => {
                  cue("skip-previous", 0.33);
                  I(index - 1);
                }}
              >
                <ChevronLeft />
              </button>
              {index + 1} / {gallery.length}
              <button
                aria-label={site.room.nextDrawing}
                disabled={index === gallery.length - 1}
                onClick={() => {
                  cue("skip-next", 0.33);
                  I(index + 1);
                }}
              >
                <ChevronRight />
              </button>
            </div>
          </Modal>
        )}
      </main>
    );
  return (
    <main className={v.phase === "draw" ? "game drawing" : "game"}>
      {scores}
      {v.phase === "lobby" ? (
        <Lobby v={v} copy={copy} />
      ) : (
        <section className="paper stage">
          <div className="row status">
            <span>
              {site.room.round} {v.round || 1}/{v.settings.rounds}
            </span>
            <strong>
              {v.phase === "draw" ? (artist ? v.word : v.mask) : ""}
            </strong>
            <span className="clockSpace">
              <span
                className={"roundClock" + (left <= 10 ? " red" : "")}
                style={{
                  transform: "scale(" + clockScale(left, v.phase) + ")",
                }}
              >
                <Clock3 />
                {left}s
              </span>
            </span>
          </div>
          {v.phase === "starting" ? (
            <h1>{left || site.room.go}</h1>
          ) : v.phase === "pick" ? (
            <div className="center">
              {drawer && character(drawer)}
              <h2>
                {artist
                  ? site.room.chooseWord
                  : drawer?.name + " " + site.room.picking}
              </h2>
              <div
                className={
                  "wordMenu" + (v.choices.length > 3 ? " manyWords" : "")
                }
              >
                {v.choices.map((word, i) => (
                  <button
                    key={i}
                    className="big"
                    onClick={() => act("pick", i)}
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          ) : v.phase === "draw" ? (
            <>
              <small>
                {artist ? (
                  <>
                    {site.room.yourTurn}
                    <span className="keyTip"> · {site.canvas.shortcuts}</span>
                  </>
                ) : (
                  (drawer?.name || site.room.artist) +
                  " " +
                  site.room.drawing +
                  " \u00b7 " +
                  v.mask.replace(/[^_a-z]/g, "").length +
                  " " +
                  site.room.letters
                )}
              </small>
              <Board
                key={v.turn}
                ink={ink}
                chatSlot={artist ? setSlot : undefined}
                send={artist ? sendInk : undefined}
              />
            </>
          ) : (
            <div className="center">
              <h2>
                {site.room.answer} {v.word}!
              </h2>
              <Replay ops={ink.ops} name={v.word} />
              <div className="row votes">
                {[1, -1].map((n) => (
                  <button
                    key={n}
                    aria-label={n === 1 ? site.room.upvote : site.room.downvote}
                    disabled={artist}
                    className={v.vote === n ? "yellow" : ""}
                    onClick={() => act("vote", n)}
                  >
                    {n === 1 ? <ThumbsUp /> : <ThumbsDown />}
                    {n === 1 ? v.up : v.down}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
      <ChatBox v={v} slot={slot} />
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
if (location.pathname.replace(/\/$/, "") === site.routes.privacy)
  root.render(<Privacy />);
else if (location.pathname.replace(/\/$/, "") === site.routes.support) {
  document.title = site.support.title + " \u00b7 " + site.developer;
  import("./Support").then(({ Support }) => root.render(<Support />));
} else root.render(<App />);
