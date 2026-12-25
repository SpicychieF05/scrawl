import { christmasTheme } from "./SnowScene";
import { site } from "../site";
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
const { payee, upi, aid, presets, seconds: duration } = site.payment;
const amounts = presets.map((p) => p.amount);
function payment(amount: number, name: string, message: string) {
  const note = [name.trim(), message.trim()].filter(Boolean).join(" - ");
  return (
    "upi://pay?pa=" +
    upi +
    "&pn=" +
    encodeURIComponent(payee) +
    "&am=" +
    amount.toFixed(2) +
    "&cu=INR&aid=" +
    encodeURIComponent(aid) +
    (note ? "&tn=" + encodeURIComponent(note) : "")
  );
}
function Signature() {
  return (
    <a
      className="signature"
      href={site.links.portfolio}
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 1000 1000" aria-hidden fill="#C6F82E">
        <path d="M343 343 C202 343 98 446 98 585 C98 725 202 827 343 827 L827 827 L744 744 L343 744 C248 744 181 679 181 585 C181 491 248 426 343 426 Z" />
        <path d="M387 540 L387 302 C387 198 446 116 535 80 L619 242 L703 80 C792 116 851 198 851 302 L851 804 L768 721 L768 302 C768 263 738 242 706 254 C694 259 684 268 678 281 L643 349 L595 349 L560 281 C554 268 544 259 532 254 C500 242 470 263 470 302 L470 540 Z" />
      </svg>
      {site.developer}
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
  const festive = christmasTheme();
  const [dark, D] = useState(localStorage.dark === "yes");
  const [interacted, interact] = useState(false),
    [poster, showPoster] = useState(false);
  const [value, V] = useState(String(site.payment.defaultAmount)),
    [name, N] = useState(""),
    [message, M] = useState("");
  const [ticket, T] = useState<Ticket | null>(null),
    [seconds, S] = useState<number>(duration);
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
    S(duration);
    T({
      url: payment(amount, name, message),
      amount: amount.toFixed(2),
      end: Date.now() + duration * 1000,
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
      A(site.support.copied);
    } catch {
      cue("error");
      window.prompt(site.support.copyPrompt, text);
    }
  }
  async function share() {
    const url = site.links.game + "/";
    if (navigator.share)
      try {
        await navigator.share({
          title: site.name,
          text: site.support.invitation,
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
    <div
      className={
        "app support" + (festive ? " christmas" : "") + (dark ? " dark" : "")
      }
    >
      {!festive && <div className="back" />}
      <header>
        <a className="backGame" href={site.routes.home}>
          <ArrowLeft size={19} />
          {site.support.back}
        </a>
        <Logo />
        <div className="row">
          <Sound />
          <button
            aria-label={site.common.toggleTheme}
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
          <h1>{site.support.heading}</h1>
          <p>{site.support.intro}</p>
          <p>
            {site.support.intent} <strong>{site.support.promise}</strong>
          </p>
          <p>{site.support.request}</p>
          <p className="credit">{site.common.credit}</p>
          <Signature />
          <div className="otherWays">
            <button onClick={share}>
              <Share2 />
              {site.support.share}
            </button>
            <Share />
          </div>
        </article>
        <section
          ref={card}
          className="paper chaiCard"
          aria-label={site.support.title}
        >
          {ticket ? (
            <div className="scan">
              <h2>
                {site.support.pay}
                {ticket.amount}
              </h2>
              <p>{site.support.scan}</p>
              <QRCodeSVG
                value={ticket.url}
                size={236}
                level="M"
                marginSize={4}
                title={site.support.qrTitle}
              />
              <b>{payee}</b>
              <button className="plain copyId" onClick={() => copy(upi)}>
                {upi}
                <Copy />
              </button>
              <div className="countdown" role="timer">
                <Clock3 size={16} />
                {site.support.expires} {seconds}s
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
                {site.support.openApp}
              </a>
              <div className="row">
                <button
                  className="plain"
                  onClick={() => {
                    cue("back");
                    close("form");
                  }}
                >
                  {site.support.edit}
                </button>
                <button
                  onClick={() =>
                    close(Date.now() >= ticket.end ? "expired" : "thanks")
                  }
                >
                  <Check />
                  {site.support.sent}
                </button>
              </div>
              <small>{site.support.verify}</small>
            </div>
          ) : status === "thanks" ? (
            <div className="gratitude">
              <Heart size={58} fill="#ff829e" />
              <h2>{site.support.thankYou}</h2>
              <p>{site.support.thanksMessage}</p>
              <small>{site.support.status}</small>
              <a className="payApp yellow" href={site.routes.home}>
                {site.support.returnGame}
              </a>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                generate();
              }}
            >
              <h2>{site.support.title}</h2>
              {status === "expired" && (
                <p className="timeOut" role="status">
                  {site.support.expired}{" "}
                  <button
                    type="button"
                    className="plain"
                    onClick={() => close("thanks")}
                  >
                    {site.support.alreadySent}
                  </button>
                </p>
              )}
              <fieldset>
                <legend>{site.support.choose}</legend>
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
                      <span>{presets[i].label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                {site.support.amount} <small>{site.support.range}</small>
                <span className="rupee">
                  <i>₹</i>
                  <input
                    aria-label={site.support.amount}
                    inputMode="decimal"
                    placeholder={site.support.customAmount}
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
                <small className="bad">{site.support.invalidAmount}</small>
              )}
              <label>
                {site.support.name} <small>{site.support.optional}</small>
                <input
                  value={name}
                  placeholder={site.support.namePlaceholder}
                  maxLength={20}
                  onChange={(e) => N(e.target.value)}
                />
              </label>
              <label>
                {site.support.message}{" "}
                <small>
                  {site.support.optionalNote} {message.trim().length}/{limit}
                </small>
                <input
                  maxLength={50}
                  placeholder={site.support.messagePlaceholder}
                  value={message}
                  onChange={(e) => M(e.target.value)}
                />
              </label>
              <small className={noteOK ? "" : "bad"}>
                {noteOK ? site.support.note : site.support.tooLong}
              </small>
              <button className="yellow big" disabled={!valid || !noteOK}>
                <QrCode />
                {valid
                  ? site.support.generateAmount + Number(value) + " QR"
                  : site.support.generate}
              </button>
              <small className="foot">
                {site.support.direct} {payee} · {site.support.visible}{" "}
                {duration}s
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
