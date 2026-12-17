import { useRef, useState, useEffect } from "react";
import { Buddy, colors } from "./art";
import chai from "./kullad.svg";
const site = "scrawl-cm.pages.dev";
const lights = ["#ffdd72", "#f85b65", "#6fe2c8", "#ffecc4"];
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
            <circle cy="27" r="27" fill={lights[i % 4]} opacity=".14" />
            <ellipse cy="27" rx="11" ry="15" fill={lights[i % 4]} />
          </g>
        );
      })}
      {winter &&
        [112, 244, 383, 515, 653].map((x, i) => (
          <g
            key={x}
            transform={
              "translate(" + x + " " + (898 - (i % 2) * 15) + ") scale(.62)"
            }
          >
            <rect
              width="127"
              height="155"
              fill={i % 2 ? "#b65551" : "#416184"}
            />
            <path
              d="M-20 0L65 -84L147 0Z"
              fill="#264261"
              stroke="#eefaff"
              strokeWidth="14"
            />
            <path d="M20 35H47V67H20ZM81 35H108V67H81Z" fill="#ffdd87" />
          </g>
        ))}
      <path
        d="M52 969Q380 868 800 955T1548 915V1118Q1548 1148 1518 1148H82Q52 1148 52 1118Z"
        fill="#fffbef"
      />
      {winter && (
        <g transform="translate(1370 387)">
          <path
            fill="#147862"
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
      <svg x="818" y="380" width="600" height="600">
        <Buddy look={[c, e, winter ? 5 : h, k]} />
      </svg>
      {winter &&
        [0, 1].map((i) => (
          <g
            key={i}
            transform={
              "translate(" + (1270 + i * 118) + " " + (838 + i * 39) + ")"
            }
          >
            <rect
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
export function Postcard({ name, close }: { name: string; close: () => void }) {
  const [text, T] = useState(name),
    [hide, H] = useState(false),
    [msg, M] = useState(""),
    [file, F] = useState<File>(),
    [shots, S] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<HTMLDivElement>(null);
  const now = new Date(),
    winter = now.getMonth() === 11,
    year = now.getFullYear() + 1;
  const caption =
    (winter ? "Merry Christmas and a happy " + year + "! " : "") +
    "I’m supporting Scrawl, a drawing game for friends. https://" +
    site;
  useEffect(() => {
    dialog.current?.showModal();
    const t = setTimeout(() => window.dispatchEvent(new Event("chime")), 540);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    let cancelled = false;
    F(undefined);
    async function render() {
      const [bg, mark, cup] = await Promise.all([
        svg(scene.current!.firstElementChild!),
        svg(document.querySelector(".signature svg")!),
        load(chai),
        document.fonts.load('900 42px "Nunito Variable"'),
        document.fonts.load('100px "Lilita One"'),
      ]);
      if (cancelled) return;
      const c = canvas.current!.getContext("2d")!;
      c.drawImage(bg, 0, 0);
      c.drawImage(cup, 800, 775, 156, 190);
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
      line(winter ? "Merry" : "Thank you", 396, 135);
      line(winter ? "Christmas!" : "for the chai!", 526, 139, "#ffdc77");
      const display = hide ? "" : text.trim();
      line(
        winter ? "And a happy " + year + " in advance!" : "You made my day.",
        605,
        48,
        "#a7f5dd",
      );
      line(
        (winter ? "Thank you" : "Cheers") +
          (display ? ", " + display : "") +
          "!",
        700,
        53,
        "white",
        true,
      );
      line("You keep the pencils sharp", 757, 41, "white", true);
      line("and the chai warm.", 806, 41, "white", true);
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
      c.fillText(site, x + 32, 1056);
      c.beginPath();
      c.roundRect(1090, 997, 84, 84, 16);
      c.fill();
      c.drawImage(mark, 1093, 1000, 78, 78);
      c.fillText("cm.runs-on.dev", 1195, 1054);
      canvas.current!.toBlob((b) => {
        if (b && !cancelled)
          F(new File([b], "Scrawl-thanks.png", { type: "image/png" }));
      });
    }
    render().catch(() =>
      M("Could not load the artwork. Please reopen your card."),
    );
    return () => {
      cancelled = true;
    };
  }, [text, hide, winter, year]);
  async function share() {
    if (!file) return;
    try {
      if (navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], text: caption });
      else {
        await navigator.clipboard.writeText(caption);
        M("Caption copied. Save the PNG to attach it.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") M(caption);
    }
  }
  return (
    <dialog
      className="postcard"
      ref={dialog}
      aria-label="Your thank-you postcard"
      onClose={close}
    >
      <button
        className="close"
        aria-label="Close postcard"
        onClick={() => dialog.current?.close()}
      >
        ×
      </button>
      <div hidden ref={scene}>
        <Scene winter={winter} />
      </div>
      <div className="envelope">
        <canvas
          width="1600"
          height="1200"
          ref={canvas}
          aria-label="Personalized thank-you card"
        />
        {winter && (
          <button
            className="secret"
            aria-label="Tap the tree ornament"
            onClick={() => S(shots + 1)}
          />
        )}
        {!!shots && shots % 3 === 0 && (
          <div className="snowball" key={shots}>
            <b
              style={{
                background: colors[JSON.parse(localStorage.look || "[2]")[0]],
              }}
            />
            {[0, 1, 2].map((i) => (
              <i key={i} style={{ animationDelay: i * 0.17 + "s" }} />
            ))}
          </div>
        )}
      </div>
      <div className="row">
        <input
          aria-label="Name on postcard"
          placeholder="Name on postcard"
          maxLength={32}
          disabled={hide}
          value={text}
          onChange={(e) => T(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={hide}
            onChange={(e) => H(e.target.checked)}
          />{" "}
          Hide my name
        </label>
      </div>
      <div className="row">
        <button
          disabled={!file}
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(file!);
            a.download = file!.name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          }}
        >
          Save PNG
        </button>
        <button className="yellow" disabled={!file} onClick={share}>
          Share card
        </button>
      </div>
      <small>
        {msg || "A personal thank-you. Check your UPI app for payment status."}
      </small>
    </dialog>
  );
}
