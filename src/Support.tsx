import { cue } from "./audio";
import { expandSupport } from "./genie";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowUpRight,
  Share2,
  Copy,
  Check,
  Clock3,
  QrCode,
  Heart,
  Smartphone,
  Moon,
  Sun,
} from "lucide-react";
import { ChaiArt } from "./ChaiArt";
import { Footer, Sound } from "./Extras";
import { Share } from "./Share";
import { Logo } from "./art";

import { Postcard } from "./Postcard";
const payee = "Chirantan Mallick",
  upi = "mallickchirantan@oksbi";
const amounts = [12, 25, 50, 100, 250, 500];
const treats = ["Sutta", "Chai", "Coffee", "Pizza", "Feast", "Celebration"];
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

type Ticket = { url: string; amount: string; end: number };
export function Support() {
  const page = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (page.current) expandSupport(page.current);
  }, []);
  const [dark, D] = useState(localStorage.dark === "yes");
  const [interacted, interact] = useState(false),
    [poster, showPoster] = useState(false);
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
    if (next === "thanks") showPoster(true);
    top();
  }
  function generate() {
    if (!valid || !noteOK) return;
    const amount = Number(value);
    cue("check");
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
      cue("copy");
      A("Copied!");
    } catch {
      cue("error");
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
        cue("send");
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
        <div className="row">
          <Sound />
          <button
            aria-label="Toggle theme"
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
      <main ref={page} className="chaiPage">
        <article>
          <ChaiArt
            amount={interacted && valid ? Number(value) : 0}
            level={level}
            thanks={status === "thanks"}
          />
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
          <p className="credit">
            Scrawl is an independent drawing and guessing game inspired by
            skribbl.io. It is not affiliated with or endorsed by skribbl.io.
          </p>
          <Signature />
          <div className="otherWays">
            <button onClick={share}>
              <Share2 />
              Share Scrawl
            </button>
            <Share />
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
                    cue("blocked");
                    close("expired");
                  }
                }}
              >
                <Smartphone size={20} />
                Pay with UPI app
              </a>
              <div className="row">
                <button
                  className="plain"
                  onClick={() => {
                    cue("back");
                    close("form");
                  }}
                >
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
                      onClick={() => {
                        if (Number(value) !== a || !interacted) cue("select");
                        interact(true);
                        V(String(a));
                      }}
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
                    onChange={(e) => {
                      interact(true);
                      V(e.target.value);
                    }}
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
      <Footer />
      {poster && <Postcard close={() => showPoster(false)} />}
      {alert && (
        <div className="toast" role="status">
          {alert}
        </div>
      )}
    </div>
  );
}
