import { site } from "../site";
import { Sound } from "./Extras";
import { cue, postcardMusic } from "./audio";
import { useRef, useState, useEffect } from "react";
import { Buddy } from "./art";
import chai from "./kullad.svg";

const lights = ["#ffdd72", "#f85b65", "#6fe2c8", "#ffecc4"];
function ornaments(c: CanvasRenderingContext2D, year: number) {
  c.save();
  c.textAlign = "center";
  c.font = '79px "Lilita One"';
  for (const [i, digit] of [...String(year)].entries()) {
    const t = (15 + i * 2) / 24,
      x = 56 + 1488 * t,
      y = 73 + 576 * t * (1 - t),
      cy = 304 - (i % 2) * 27;
    c.save();
    c.translate(x, cy);
    c.strokeStyle = "#ffde8e";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, y - cy);
    c.lineTo(0, -55);
    c.stroke();
    c.fillStyle = "#ffce69";
    c.fillRect(-15, -71, 30, 17);
    const g = c.createRadialGradient(-23, -35, 2, 0, 0, 65);
    g.addColorStop(0, i % 2 ? "#56dcb9" : "#ff9179");
    g.addColorStop(0.6, i % 2 ? "#0b967d" : "#df3645");
    g.addColorStop(1, i % 2 ? "#014a59" : "#911737");
    c.shadowColor = "#091637aa";
    c.shadowBlur = 11;
    c.shadowOffsetY = 8;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 59, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.stroke();
    c.fillStyle = "#fff9df";
    c.shadowOffsetY = 4;
    c.fillText(digit, 0, 27);
    c.strokeStyle = "#fff9d9ba";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 48, 3.55, 4.23);
    c.stroke();
    c.restore();
  }
  c.restore();
}
// A fixed paper texture keeps the print identical across edits and animation frames.
function grain(c: CanvasRenderingContext2D) {
  const image = c.getImageData(0, 0, 1600, 1200),
    p = image.data;
  let seed = 2027;
  for (let i = 0; i < p.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = (seed >>> 24) / 15 - 8.5;
    p[i] += v;
    p[i + 1] += v;
    p[i + 2] += v;
  }
  c.putImageData(image, 0, 0);
}
function Scene({ winter }: { winter: boolean }) {
  const [c, e, h, k] = JSON.parse(localStorage.look || "[2,0,1,1]");
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1600"
      height="1200"
      viewBox="0 0 1600 1200"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={winter ? "#14264b" : "#402373"} />
          <stop offset="1" stopColor={winter ? "#437795" : "#a283db"} />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#ffe594" stopOpacity=".76" />
          <stop offset="1" stopColor="#ffc765" stopOpacity="0" />
        </radialGradient>
        <pattern id="knit" width="8" height="7" patternUnits="userSpaceOnUse">
          <path
            d="M0 1L4 6L8 1"
            fill="none"
            stroke="#fff"
            opacity=".23"
            strokeWidth="2"
          />
        </pattern>
        <filter id="lift" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow
            dx="2"
            dy="7"
            stdDeviation="6"
            floodColor="#101535"
            floodOpacity=".48"
          />
        </filter>
        <linearGradient id="pine" x2=".35" y2="1">
          <stop stopColor="#29ad91" />
          <stop offset="1" stopColor="#075445" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1200" fill="#fff1cc" />
      <rect
        x="26"
        y="26"
        width="1548"
        height="1148"
        fill="none"
        stroke={winter ? "#cb394e" : "#643caa"}
        strokeWidth="21"
        strokeDasharray="50 24"
      />
      <rect x="52" y="52" width="1496" height="1096" rx="30" fill="url(#sky)" />
      {Array.from({ length: 115 }, (_, i) => (
        <circle
          key={i}
          cx={75 + ((i * 179) % 1440)}
          cy={75 + ((i * i * 71) % 921)}
          r={(i % 5) + 1}
          fill="white"
          opacity=".62"
        />
      ))}
      <path
        d="M55 72Q800 360 1545 72"
        stroke="#1d1837"
        strokeWidth="8"
        fill="none"
      />
      {Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        if (winter && [15, 17, 19, 21].includes(i)) return null;
        return (
          <g
            key={i}
            transform={
              "translate(" +
              (56 + 1488 * t) +
              " " +
              (73 + 576 * t * (1 - t)) +
              ")"
            }
          >
            <path stroke="#1d1837" strokeWidth="9" d="M0 0v17" />
            <circle cy="27" r="49" fill="url(#glow)" />
            <ellipse cy="27" rx="11" ry="15" fill={lights[i % 4]} />
          </g>
        );
      })}
      {winter && (
        <g filter="url(#lift)">
          <path
            d="M131 802Q440 837 739 802"
            fill="none"
            stroke="#f0ba71"
            strokeWidth="5"
          />
          {[198, 345, 500, 653].map((x, i) => (
            <g
              key={i}
              transform={
                "translate(" +
                x +
                " " +
                (i === 1 || i === 2 ? 816 : 806) +
                ") rotate(" +
                (i % 2 ? -9 : 8) +
                ")"
              }
            >
              <path
                d="M22 21Q35 -19 42 1L39 21"
                stroke="#ffd27b"
                strokeWidth="5"
                fill="none"
              />
              <path
                id={"sock" + i}
                d="M-35 21H35V88Q35 111 5 111H-44Q-74 111 -68 89Q-66 76 -35 68Z"
                fill={["#df3857", "#08866f", "#ce304a", "#2269a2"][i]}
              />

              <path
                d="M-35 21H35V88Q35 111 5 111H-44Q-74 111 -68 89Q-66 76 -35 68Z"
                fill="url(#knit)"
              />
              <path
                d="M-35 51l12 -10 12 10 11 -10 11 10 12 -10 12 10M-35 60H35"
                fill="none"
                stroke="#ffe6bb"
                strokeWidth="4"
              />
              <path
                d="M-50 73Q-87 90 -56 108L-42 111Q-34 89 -50 73M35 77Q10 77 10 110Q39 106 35 77"
                fill="#fff0d1"
              />
              <rect
                x="-42"
                y="8"
                width="84"
                height="24"
                rx="9"
                fill="#fff4db"
              />
              <path
                d="M-32 18H32"
                stroke="#decaae"
                strokeDasharray="3 5"
                strokeWidth="6"
              />
            </g>
          ))}
        </g>
      )}
      <path
        d="M52 969Q380 868 800 955T1548 915V1118Q1548 1148 1518 1148H82Q52 1148 52 1118Z"
        fill="#fffbef"
      />
      {winter && (
        <g filter="url(#lift)" transform="translate(1370 387)">
          <path
            fill="url(#pine)"
            stroke="#e7f7ff"
            strokeWidth="12"
            d="M0 0L-104 179L-57 165L-159 340L-104 327L-191 524Q-50 582 168 523L100 328L145 347L54 160L102 178Z"
          />
          <path
            fill="#ffda5b"
            d="M0 -53L15 -16L56 -15L22 10L32 53L0 29L-35 52L-21 11L-54 -16L-14 -18Z"
          />
          {Array.from({ length: 17 }, (_, i) => (
            <circle
              key={i}
              cx={Math.sin(i * 4) * (30 + i * 6)}
              cy={104 + i * 25}
              r="13"
              fill={lights[i % 4]}
            />
          ))}
        </g>
      )}
      <ellipse
        cx="1115"
        cy="945"
        rx="212"
        ry="27"
        fill="#202548"
        opacity=".18"
      />
      <svg x="818" y="380" width="600" height="600">
        <Buddy look={[c, e, winter ? 5 : h, k]} />
      </svg>
      {winter &&
        [0, 1].map((i) => (
          <g
            key={i}
            transform={
              "translate(" + (1292 + i * 118) + " " + (856 + i * 32) + ")"
            }
          >
            <rect
              filter="url(#lift)"
              width="115"
              height="112"
              rx="9"
              fill={i ? "#66daca" : "#ec4c58"}
            />
            <path stroke="#ffdd73" strokeWidth="16" d="M0 28H115M57 0V112" />
            <path
              fill="none"
              stroke="#ffdd73"
              strokeWidth="10"
              d="M57 0C-28 -44 70 -57 57 0C106 -61 138 -1 57 0"
            />
          </g>
        ))}
    </svg>
  );
}
async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
function svg(el: Element) {
  return load(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(el)),
  );
}
/* From Uiverse.io by rraushan1205 - https://uiverse.io/rraushan1205/giant-pug-8
MIT License, Copyright (c) Praashoo7, Praashoo7 (Prashant), rraushan1205 (Raushan Raj) */
function SnowLever({ pull }: { pull: () => void }) {
  const [down, setDown] = useState(false);
  const drag = useRef<number | null>(null),
    lock = useRef(0);
  function fire() {
    if (performance.now() < lock.current) return;
    lock.current = performance.now() + 900;
    setDown(true);
    window.dispatchEvent(new Event("leverClick"));
    pull();
  }
  useEffect(() => {
    if (!down) return;
    const id = setTimeout(() => {
      setDown(false);
      cue("swipe", 0.29);
    }, 380);
    return () => clearTimeout(id);
  }, [down]);
  return (
    <button
      type="button"
      title={site.postcard.throwSnow}
      aria-label={site.postcard.throwSnow}
      className="snowLever"
      data-down={down}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = e.clientY;
      }}
      onPointerMove={(e) => {
        if (drag.current !== null && e.clientY - drag.current > 14) {
          drag.current = null;
          fire();
        }
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onClick={fire}
    >
      <span />
    </button>
  );
}
export function Postcard({ close }: { close: () => void }) {
  const [text, T] = useState(""),
    [msg, M] = useState(""),
    [file, F] = useState<File>(),
    [ready, Ready] = useState(false),
    [revealed, Reveal] = useState(false);
  const launch = useRef<() => void>(() => {}),
    anim = useRef(0);
  const calm = () =>
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<HTMLDivElement>(null);
  const now = new Date(),
    winter = now.getMonth() === 11,
    year = now.getFullYear() + 1;
  const caption =
    (winter ? site.postcard.holidayGreeting + " " : "") +
    site.postcard.caption +
    " " +
    site.links.game;
  useEffect(() => {
    dialog.current?.showModal();
    return () => cancelAnimationFrame(anim.current);
  }, []);
  useEffect(() => {
    if (revealed) {
      if (winter) return postcardMusic();
      cue("reward");
      return;
    }
    if (!ready) return;
    if (calm()) {
      Reveal(true);
      return;
    }
    const t = setTimeout(() => window.dispatchEvent(new Event("chime")), 1050);
    return () => clearTimeout(t);
  }, [ready, revealed, winter]);
  useEffect(() => {
    let cancelled = false;
    F(undefined);
    async function render() {
      const layer = scene.current!.firstElementChild!.cloneNode(
        true,
      ) as SVGElement;
      const paw = layer.querySelector(".rightPaw")!;
      const path = new Path2D(paw.getAttribute("d")!);
      const color = paw.closest("svg")!.getAttribute("fill")!;
      if (winter) paw.remove();
      const [bg, mark, cup] = await Promise.all([
        svg(layer),
        svg(document.querySelector(".signature svg")!),
        load(chai),
        document.fonts.load('900 42px "Nunito Variable"'),
        document.fonts.load('100px "Lilita One"'),
      ]);
      if (cancelled) return;
      const base = document.createElement("canvas");
      base.width = 1600;
      base.height = 1200;
      const c = base.getContext("2d")!;

      c.drawImage(bg, 0, 0);
      if (winter) ornaments(c, year);
      c.save();
      c.shadowColor = "#12183466";
      c.shadowBlur = 10;
      c.shadowOffsetY = 8;
      c.drawImage(cup, 800, 775, 156, 190);
      c.restore();
      c.save();
      c.shadowColor = "#08153585";
      c.shadowOffsetY = 6;
      c.shadowBlur = 4;
      function line(
        s: string,
        y: number,
        size: number,
        color = "#fff6df",
        body = false,
      ) {
        c.fillStyle = color;
        c.font = body
          ? "900 " + size + 'px "Nunito Variable"'
          : size + 'px "Lilita One"';
        c.fillText(s, 126, y, 737);
      }
      line(winter ? site.postcard.merry : site.postcard.thanks, 371, 121);
      line(
        winter ? site.postcard.christmas : site.postcard.chai,
        489,
        134,
        "#ffdc77",
      );
      const display = text.trim();
      line(
        winter ? site.postcard.newYear : site.postcard.day,
        568,
        66,
        "#a7f5dd",
      );
      line(
        (winter ? site.postcard.thanks : site.postcard.cheers) +
          (display ? ", " + display : "") +
          "!",
        659,
        53,
        "white",
        true,
      );
      line(site.postcard.lineOne, 718, 41, "white", true);
      line(site.postcard.lineTwo, 769, 41, "white", true);
      c.restore();
      let x = 121;
      c.font = '94px "Lilita One"';
      c.lineJoin = "round";
      c.lineWidth = 12;
      c.strokeStyle = "#292040";
      for (const [i, l] of [..."Scrawl"].entries()) {
        c.strokeText(l, x, 1068);
        c.fillStyle = [
          "#ff837e",
          "#ffdb55",
          "#7ae3bc",
          "#83caff",
          "#ff9bc8",
          "#ffda57",
        ][i];
        c.fillText(l, x, 1068);
        x += c.measureText(l).width + 3;
      }
      c.fillStyle = "#292040";
      c.font = '900 37px "Nunito Variable"';
      c.fillText(new URL(site.links.game).host, x + 32, 1056);
      c.beginPath();
      c.roundRect(1090, 997, 84, 84, 16);
      c.fill();
      c.drawImage(mark, 1093, 1000, 78, 78);
      c.fillText(new URL(site.links.portfolio).host, 1195, 1054);
      const out = canvas.current!,
        ctx = out.getContext("2d")!;
      const drawPaw = (angle: number) => {
        ctx.save();
        // Map the existing Buddy path into its original nested SVG viewport.
        ctx.translate(818, 380 + (600 * 7) / 220);
        ctx.scale(600 / 220, 600 / 220);
        ctx.translate(166, 141);
        ctx.rotate(angle);
        ctx.translate(-166, -141);
        ctx.fillStyle = color;
        ctx.strokeStyle = "#282041";
        ctx.lineWidth = 5;
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.fill(path);
        ctx.stroke(path);
        ctx.restore();
      };
      cancelAnimationFrame(anim.current);
      ctx.drawImage(base, 0, 0);
      if (winter) drawPaw(0);
      grain(ctx);
      const still = document.createElement("canvas");
      still.width = 1600;
      still.height = 1200;
      still.getContext("2d")!.drawImage(out, 0, 0);
      launch.current = () => {
        cancelAnimationFrame(anim.current);
        const start = performance.now(),
          quiet = calm();
        const step = (now: number) => {
          const t = Math.max(0, Math.min(1, (now - start) / 850));
          ctx.drawImage(still, 0, 0);
          if (t === 1) return;
          const swing =
            t < 0.3
              ? t / 0.3
              : t < 0.5
                ? 1 - (t - 0.3) * 8
                : Math.min(0, -0.6 + (t - 0.5) * 1.6);
          if (!quiet) {
            ctx.drawImage(base, 1248, 694, 142, 154, 1248, 694, 142, 154);
            drawPaw(-1.48 * swing);
          }
          const u = Math.max(0, (t - 0.33) / 0.67);
          const x = quiet ? 1310 : 1320 - 950 * u,
            y = quiet ? 777 : 704 - 1230 * u + 1380 * u * u;
          ctx.save();
          ctx.globalAlpha = Math.min(1, t * 10, (1 - t) * 8);
          const g = ctx.createRadialGradient(x - 10, y - 12, 2, x, y, 34);
          g.addColorStop(0, "white");
          g.addColorStop(1, "#acd8ff");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, quiet ? 22 : Math.min(32, t * 170), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          anim.current = requestAnimationFrame(step);
        };
        anim.current = requestAnimationFrame(step);
      };
      Ready(true);
      still.toBlob((b) => {
        if (b && !cancelled)
          F(new File([b], site.name + "-thanks.png", { type: "image/png" }));
      });
    }
    render().catch(() => M(site.postcard.error));
    return () => {
      cancelled = true;
    };
  }, [text, winter, year]);
  async function share() {
    if (!file) return;
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption });
        cue("send");
      } else {
        await navigator.clipboard.writeText(caption);
        cue("copy");
        M(site.postcard.copied);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") M(caption);
    }
  }
  return (
    <dialog
      className="postcard"
      ref={dialog}
      aria-label={site.postcard.title}
      onClose={() => {
        cue("close", 0.32);
        close();
      }}
    >
      <Sound />
      <button
        className="close"
        aria-label={site.postcard.close}
        onClick={() => dialog.current?.close()}
      >
        ×
      </button>
      <div hidden ref={scene}>
        <Scene winter={winter} />
      </div>
      <div
        className={
          "envelope " + (revealed ? "revealed" : ready ? "opening" : "loading")
        }
      >
        {!revealed && (
          <>
            <div className="mailBack" />
            <div className="mailFlap">
              <i>✦</i>
            </div>
            <div className="mailPocket" onAnimationEnd={() => Reveal(true)} />
            <button
              className="skipMail"
              aria-label={site.postcard.skip}
              onClick={() => Reveal(true)}
            />
          </>
        )}
        <canvas
          width="1600"
          height="1200"
          ref={canvas}
          aria-label={site.postcard.alt}
        />
      </div>
      <div className="row">
        {winter && revealed && <SnowLever pull={() => launch.current()} />}
        <input
          className="postcardName"
          aria-label={site.postcard.name}
          placeholder={site.postcard.name}
          maxLength={32}

          value={text}
          onChange={(e) => T(e.target.value)}
        />
      </div>
      <div className="row">
        <button
          disabled={!file}
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(file!);
            a.download = file!.name;
            a.click();
            cue("complete");
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          }}
        >
          {site.common.savePNG}
        </button>
        <button className="yellow" disabled={!file} onClick={share}>
          {site.postcard.share}
        </button>
      </div>
      <small>{msg || site.postcard.status}</small>
    </dialog>
  );
}
