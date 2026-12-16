import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowUpRight,
  Share2,
  Star,
  Copy,
  Check,
  Clock3,
  QrCode,
  Heart,
  Smartphone,
  Moon,
  Sun,
} from "lucide-react";
import { Buddy, Logo } from "./art";

const payee = "Chirantan Mallick",
  upi = "mallickchirantan@oksbi";
const amounts = [12, 25, 50, 100, 250, 500];
const treats = ["Sutta", "Chai", "Coffee", "Snack", "Pizza", "Feast"];
function payment(amount: number, name: string, message: string) {
  const note = [name.trim(), message.trim()].filter(Boolean).join(" - ");
  return (
    "upi://pay?pa=" +
    upi +
    "&pn=" +
    encodeURIComponent(payee) +
    "&am=" +
    amount.toFixed(2) +
    "&cu=INR&aid=uGICAgMD44dvGFQ" +
    (note ? "&tn=" + encodeURIComponent(note) : "")
  );
}
function Signature() {
  return (
    <a
      className="signature"
      href="https://cm.runs-on.dev/"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 1000 1000" aria-hidden fill="#C6F82E">
        <path d="M343 343 C202 343 98 446 98 585 C98 725 202 827 343 827 L827 827 L744 744 L343 744 C248 744 181 679 181 585 C181 491 248 426 343 426 Z" />
        <path d="M387 540 L387 302 C387 198 446 116 535 80 L619 242 L703 80 C792 116 851 198 851 302 L851 804 L768 721 L768 302 C768 263 738 242 706 254 C694 259 684 268 678 281 L643 349 L595 349 L560 281 C554 268 544 259 532 254 C500 242 470 263 470 302 L470 540 Z" />
      </svg>
      {payee}
      <ArrowUpRight size={17} />
    </a>
  );
}

function ChaiArt({
  level,
  thanks = false,
}: {
  level: number;
  thanks?: boolean;
}) {
  const n = thanks ? 5 : level;
  return (
    <div className={"teaArt level" + n} aria-hidden>
      <svg
        viewBox="0 0 440 176"
        className="scene"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M26 151Q211 143 413 151M70 161h88M289 160h54" />
        <path
          d="M32 110q-27 -18 -2 -29q25 0 5 34t23 -1M333 87q74 -49 86 5q3 22 -23 18"
          strokeDasharray="4 8"
        />
        <g
          className="inked"
          style={{ color: n >= 1 ? "#ffce39" : "transparent" }}
          fill="currentColor"
          stroke="var(--ink)"
        >
          <path d="M92 37l6 17 19 4 -16 10 2 19 -15 -12 -17 7 6 -18 -11 -14 20 2Z" />
          <path d="M365 15q3 26 21 27 -18 3 -21 27 -5 -23 -20 -27 17 -3 20 -27Z" />
        </g>
        <g
          transform="translate(68 133) rotate(-25)"
          stroke="var(--ink)"
          fill={n >= 2 ? "#ffcb54" : "var(--paper)"}
        >
          <rect x="0" y="-9" width="79" height="18" rx="2" />
          <path
            fill={n >= 2 ? "#ff8087" : "var(--paper)"}
            d="M1 -9h12V9H1q-12 -7 0 -18Z"
          />
          <path d="M79 -9L100 0 79 9Z" fill="var(--paper)" />
          <path d="M94 0h4M19 -8V9M26 -2h43" />
        </g>
        <g
          transform="translate(319 126) rotate(17)"
          fill={n >= 3 ? "#ff90ae" : "var(--paper)"}
        >
          <path d="M0 20C-51 -2 -13 -39 0 -12C21 -40 55 -9 0 20Z" />
        </g>
        <g fill={n >= 4 ? "#81dfbf" : "var(--paper)"}>
          <path d="M143 10l5 12 13 4 -13 4 -5 12 -5 -12 -13 -4 13 -4Z" />
          <circle cx="406" cy="123" r="9" />
          <circle cx="47" cy="42" r="6" />
        </g>
      </svg>
      <div className="teaBuddy" key={n}>
        <Buddy look={[0, [0, 1, 0, 2, 1, 2][n], n >= 4 ? 0 : 4, 0]} />
      </div>
      <svg
        className="cup"
        viewBox="0 0 110 100"
        fill="none"
        stroke="#292040"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path
          strokeWidth="3"
          d="M32 31Q19 22 32 12M50 29Q36 18 49 4M66 31Q55 24 68 15"
        />
        <path d="M74 51C116 33 104 82 77 73" strokeWidth="9" />
        <path d="M74 51C116 33 104 82 77 73" stroke="#fff6e8" strokeWidth="3" />
        <path fill="#fff6e8" d="M12 43Q15 96 48 95Q80 96 84 43Z" />
        <ellipse cx="48" cy="43" rx="36" ry="8" fill="#c37942" />
        <path
          fill="#ff797b"
          strokeWidth="2"
          d="M48 82Q25 66 41 62Q45 62 48 66Q54 58 60 65Q65 72 48 82Z"
        />
      </svg>
      {n === 5 && (
        <div className="party">
          {Array.from({ length: 26 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 98) + "%",
                top: ((i * 19) % 69) + "%",
                background: ["#f87391", "#5eccac", "#ffcc42", "#9260df"][i % 4],
                animationDelay: (i % 6) * 0.06 + "s",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
type Ticket = { url: string; amount: string; end: number };
export function Support() {
  const [dark, D] = useState(localStorage.dark === "yes");
  const [value, V] = useState("50"),
    [name, N] = useState(""),
    [message, M] = useState("");
  const [ticket, T] = useState<Ticket | null>(null),
    [seconds, S] = useState(60);
  const [status, B] = useState<"form" | "expired" | "thanks">("form");
  const [alert, A] = useState("");
  const card = useRef<HTMLElement>(null);
  const valid =
    /^\d{1,4}(\.\d{1,2})?$/.test(value) &&
    Number(value) >= 1 &&
    Number(value) <= 5000;
  const level = Math.max(
    0,
    amounts.findLastIndex((a) => a <= Number(value)),
  );
  const limit = 50 - (name.trim() ? name.trim().length + 3 : 0);
  const noteOK = message.trim().length <= limit;
  function top() {
    if (innerWidth < 850)
      requestAnimationFrame(() =>
        card.current?.scrollIntoView({ block: "start" }),
      );
  }
  function close(next: typeof status) {
    T(null);
    B(next);
    top();
  }
  function generate() {
    if (!valid || !noteOK) return;
    const amount = Number(value);
    S(60);
    T({
      url: payment(amount, name, message),
      amount: amount.toFixed(2),
      end: Date.now() + 60000,
    });
    B("form");
    top();
  }
  useEffect(() => {
    if (!ticket) return;
    function tick() {
      if (!ticket) return;
      const left = Math.ceil((ticket.end - Date.now()) / 1000);
      if (left <= 0) {
        T(null);
        B("expired");
      } else S(left);
    }
    const interval = setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [ticket]);
  useEffect(() => {
    if (alert) {
      const t = setTimeout(() => A(""), 2400);
      return () => clearTimeout(t);
    }
  }, [alert]);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      A("Copied!");
    } catch {
      window.prompt("Copy this", text);
    }
  }
  async function share() {
    const url = location.origin + "/";
    if (navigator.share)
      try {
        await navigator.share({
          title: "Scrawl",
          text: "Draw something ridiculous with me!",
          url,
        });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    await copy(url);
  }
  return (
    <div className={"app support" + (dark ? " dark" : "")}>
      <div className="back" />
      <header>
        <a className="backGame" href="/">
          <ArrowLeft size={19} />
          Back to game
        </a>
        <Logo />
        <button
          aria-label="Toggle theme"
          onClick={() => {
            localStorage.dark = dark ? "no" : "yes";
            D(!dark);
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <main className="chaiPage">
        <article>
          <ChaiArt level={level} thanks={status === "thanks"} />
          <h1>Ek chai toh pila de, bhai!</h1>
          <p>
            Hi, I’m Chirantan. I made Scrawl for that moment when you draw a
            perfectly good elephant and your best friend types “potato”.
          </p>
          <p>
            I wanted friends to be able to share a link and play without signing
            up. Scrawl is free to play.{" "}
            <strong>There are no ads, and I don’t sell your data.</strong>
          </p>
          <p>
            A little chai money helps me keep the game running and make more
            things like this. Just playing with your friends makes my day, too.
          </p>
          <Signature />
          <div className="otherWays">
            <button onClick={share}>
              <Share2 />
              Share Scrawl
            </button>
            <a
              href="https://github.com/SpicychieF05/scrawl"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Star size={19} />
              Star on GitHub
            </a>
          </div>
        </article>
        <section
          ref={card}
          className="paper chaiCard"
          aria-label="Support Scrawl"
        >
          {ticket ? (
            <div className="scan">
              <h2>Pay ₹{ticket.amount}</h2>
              <p>Scan with your UPI app</p>
              <QRCodeSVG
                value={ticket.url}
                size={236}
                level="M"
                marginSize={4}
                title="Scan to support Scrawl"
              />
              <b>{payee}</b>
              <button className="plain copyId" onClick={() => copy(upi)}>
                {upi}
                <Copy />
              </button>
              <div className="countdown" role="timer">
                <Clock3 size={16} />
                QR and link close in {seconds}s
              </div>
              <a
                className="payApp yellow"
                href={ticket.url}
                onClick={(e) => {
                  if (Date.now() >= ticket.end) {
                    e.preventDefault();
                    close("expired");
                  }
                }}
              >
                <Smartphone size={20} />
                Pay with UPI app
              </a>
              <div className="row">
                <button className="plain" onClick={() => close("form")}>
                  Edit amount
                </button>
                <button
                  onClick={() =>
                    close(Date.now() >= ticket.end ? "expired" : "thanks")
                  }
                >
                  <Check />
                  I’ve sent it
                </button>
              </div>
              <small>
                Check the recipient and amount in your app. Scrawl can’t verify
                transfers.
              </small>
            </div>
          ) : status === "thanks" ? (
            <div className="gratitude">
              <Heart size={58} fill="#ff829e" />
              <h2>Shukriya, bhai!</h2>
              <p>
                Thanks for backing Scrawl. The next cup of chai is dedicated to
                you.
              </p>
              <small>
                This is a personal thank-you. Check your UPI app for payment
                status.
              </small>
              <a className="payApp yellow" href="/">
                Back to Scrawl
              </a>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                generate();
              }}
            >
              <h2>Support Scrawl</h2>
              {status === "expired" && (
                <p className="timeOut" role="status">
                  The QR and link closed. Check your UPI app before trying
                  again.{" "}
                  <button
                    type="button"
                    className="plain"
                    onClick={() => close("thanks")}
                  >
                    I’ve already sent it
                  </button>
                </p>
              )}
              <fieldset>
                <legend>Choose an amount</legend>
                <div className="treats">
                  {amounts.map((a, i) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={Number(value) === a}
                      onClick={() => V(String(a))}
                    >
                      <b>₹{a}</b>
                      <span>{treats[i]}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                Amount <small>₹1 – ₹5,000</small>
                <span className="rupee">
                  <i>₹</i>
                  <input
                    aria-label="Amount"
                    inputMode="decimal"
                    placeholder="Custom amount"
                    value={value}
                    onChange={(e) => V(e.target.value)}
                    maxLength={8}
                  />
                </span>
              </label>
              {!valid && value && (
                <small className="bad">
                  Enter ₹1 to ₹5,000 with up to two decimal places.
                </small>
              )}
              <label>
                Your name <small>Optional</small>
                <input
                  value={name}
                  placeholder="Name or nickname"
                  maxLength={20}
                  onChange={(e) => N(e.target.value)}
                />
              </label>
              <label>
                Message{" "}
                <small>
                  Optional · {message.trim().length}/{limit}
                </small>
                <input
                  maxLength={50}
                  placeholder="A little note for Chirantan"
                  value={message}
                  onChange={(e) => M(e.target.value)}
                />
              </label>
              <small className={noteOK ? "" : "bad"}>
                {noteOK
                  ? "Your name and message go in the UPI note. Some apps may shorten or omit it."
                  : "Shorten your message to fit the UPI note."}
              </small>
              <button className="yellow big" disabled={!valid || !noteOK}>
                <QrCode />
                {valid ? "Generate ₹" + Number(value) + " QR" : "Generate QR"}
              </button>
              <small className="foot">
                Direct UPI to Chirantan Mallick · QR visible for 60s
              </small>
            </form>
          )}
        </section>
      </main>
      {alert && (
        <div className="toast" role="status">
          {alert}
        </div>
      )}
    </div>
  );
}
