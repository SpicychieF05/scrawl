import { cue } from "./audio";
import { useState, useRef, useEffect } from "react";
import { Buddy, colors } from "./art";
import { Ink } from "./board";
import type { Player, Art } from "./shared";
const site = "https://scrawl-cm.pages.dev";
export function Figure({
  look,
  paint = false,
}: {
  look: number[];
  paint?: boolean;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-40 -8 300 220"
      width="900"
      height="660"
      stroke="#292040"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <g transform="translate(0 0)">
        <svg width="220" height="206">
          <Buddy look={look} />
        </svg>
      </g>
      {paint ? (
        <>
          <g transform="translate(30 147) rotate(-23)">
            <rect
              x="-8"
              y="-74"
              width="16"
              height="109"
              rx="8"
              fill="#ffce43"
            />
            <path d="M-9 -58L-13 -83H13L9 -58Z" fill="#ddd9fa" />
            <path
              d="M-12 -83Q-32 -103 4 -131Q2 -118 14 -106Q24 -90 12 -83Z"
              fill="#ff717e"
            />
          </g>
          <g transform="translate(203 137) rotate(-31)">
            <path
              d="M-32 15C-64 -47 38 -55 43 -9Q47 13 24 12Q11 12 18 27C23 47 -18 44 -32 15Z"
              fill="#ffdf96"
            />
            {["#fa6475", "#ffb320", "#70de9a", "#5e9fff", "#a482ff"].map(
              (fill, i) => (
                <circle
                  key={i}
                  cx={[-7, -21, -13, 6, 25][i]}
                  cy={[24, 5, -16, -24, -13][i]}
                  r="8"
                  fill={fill}
                  strokeWidth="2"
                />
              ),
            )}
          </g>
        </>
      ) : (
        <g transform="translate(29 144) rotate(-23)">
          <rect
            x="-14"
            y="-101"
            width="28"
            height="139"
            rx="5"
            fill="#ffce43"
          />
          <path d="M-14 -100L0 -135L14 -100Z" fill="#fff3cc" />
          <path d="M-5 -121L0 -135L5 -121Z" fill="#292040" />
          <path d="M-6 -92V5" stroke="white" />
          <rect x="-14" y="15" width="28" height="23" rx="5" fill="#ff8398" />
          <rect x="-14" y="6" width="28" height="12" fill="white" />
        </g>
      )}
      <ellipse cx="34" cy="146" rx="16" ry="13" fill={colors[look[0]]} />
      {paint && (
        <ellipse cx="178" cy="151" rx="14" ry="12" fill={colors[look[0]]} />
      )}
    </svg>
  );
}
export async function card(
  el: HTMLElement,
  mode: string,
  players: Player[] = [],
  gallery: Art[] = [],
) {
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d")!;
  const wide = mode === "banner" || mode === "wide";
  const W = (canvas.width = wide ? 1600 : 1080),
    H = (canvas.height = wide ? 900 : 1080);
  await document.fonts.load('100px "Lilita One"');

  c.fillStyle = "#d8ccff";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#cbbafa";
  for (let x = 0; x < W; x += 54)
    for (let y = 0; y < H; y += 54) {
      c.beginPath();
      c.arc(x, y, 3, 0, 7);
      c.fill();
    }
  const ink = "#292040";
  const label = (s: string, x: number, y: number, n: number, max = 960) => {
    c.fillStyle = ink;
    c.textAlign = "center";
    c.font = n + 'px "Lilita One"';
    c.fillText(s, x, y, max);
  };
  const logo = (x: number, y: number, n: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(-0.066);
    c.font = n + 'px "Lilita One"';
    c.lineJoin = "round";
    c.textAlign = "left";
    const letters = [..."Scrawl"],
      widths = letters.map((l) => c.measureText(l).width);
    let dx = -widths.reduce((a, b) => a + b) / 2;
    for (const shadow of [true, false]) {
      let a = dx;
      letters.forEach((l, i) => {
        c.save();
        c.translate(a, Math.sin(i * 2) * n * 0.055);
        c.rotate((i - 2) * 0.035);
        c.lineWidth = n * 0.085;
        c.strokeStyle = ink;
        if (shadow) {
          c.strokeText(l, 0, n * 0.09);
          c.strokeText(l, 0, 0);
        } else {
          c.fillStyle = [
            "#ff837e",
            "#ffdb55",
            "#7ae3bc",
            "#83caff",
            "#ff9bc8",
            "#ffda57",
          ][i];
          c.fillText(l, 0, 0);
        }
        c.restore();
        a += widths[i];
      });
    }
    c.restore();
  };
  const images = await Promise.all(
    Array.from(el.children).map(async (svg) => {
      const img = new Image();
      img.src =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await img.decode();
      return img;
    }),
  );
  if (wide) {
    logo(500, 534, 268);
    c.drawImage(images[0], 910, 178, 700, 514);
  } else if (mode === "preview") c.drawImage(images[0], -6, 139, 1092, 801);
  else if (players.length) {
    logo(540, 126, 145);
    const best = gallery
      .filter((a) => a.ops.length)
      .sort((a, b) => b.up - a.up || a.down - b.down)[0];
    if (best) {
      const tile = document.createElement("canvas");
      tile.width = 800;
      const pen = new Ink();
      pen.connect(tile);
      pen.reset(best.ops);
      const scale = Math.min(790 / tile.width, 340 / tile.height);
      c.fillStyle = "white";
      c.fillRect(120, 178, 840, 355);
      c.drawImage(
        tile,
        540 - (tile.width * scale) / 2,
        355 - (tile.height * scale) / 2,
        tile.width * scale,
        tile.height * scale,
      );
      label(best.word + " · " + best.artist, 540, 585, 42);
    } else label("Last player standing!", 540, 410, 76);
    players.slice(0, 3).forEach((p, i) => {
      let x = [540, 192, 888][i],
        y = i ? 696 : 620;
      c.drawImage(images[i], x - 135, y, 270, 198);
      label(i + 1 + ". " + p.name, x, y + 225, 40, 310);
      label(p.score + " pts", x, y + 266, 35);
    });
  } else {
    logo(540, 227, 238);
    c.drawImage(images[0], 98, 280, 884, 648);
  }
  if (["post", "match"].includes(mode))
    label("scrawl-cm.pages.dev", 540, 1030, 44);
  return canvas.toDataURL();
}
export function Share({
  players,
  gallery,
}: {
  players?: Player[];
  gallery?: Art[];
}) {
  const [show, Show] = useState(false);
  const [url, set] = useState(""),
    [msg, M] = useState("");
  const ref = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const caption =
    (players ? players[0].name + " won our Scrawl match! " : "") +
    "Draw terribly. Guess confidently. Laugh together. 🎨 Play Scrawl with 2–10 friends! Built by @heres_chirantan " +
    site +
    " #Scrawl #DrawingGame";
  const look = JSON.parse(localStorage.look || "[0,0,0,0]");
  useEffect(() => {
    if (!show) return;
    void (async () => {
      dialog.current?.showModal();
      cue("open", 0.36);
      M("");
      try {
        set(
          await card(
            ref.current!,
            players ? "match" : "post",
            players,
            gallery,
          ),
        );
      } catch {
        M("Could not render this card. Please try again.");
      }
    })();
  }, [show]);
  return (
    <>
      <button className={players ? "" : "insta"} onClick={() => Show(true)}>
        {!players && (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            stroke="white"
            fill="none"
          >
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17" cy="7" r="1" fill="white" stroke="none" />
          </svg>
        )}
        {players ? "Share match" : "Share on Insta"}
      </button>
      {show && (
        <dialog
          className="shareCard"
          ref={dialog}
          onClose={() => {
            cue("close", 0.32);
            set("");
            Show(false);
          }}
        >
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <h2>{players ? "Match highlights" : "Share Scrawl"}</h2>
          <div style={{ display: "none" }} ref={ref}>
            {players ? (
              players
                .slice(0, 3)
                .map((p) => <Figure key={p.id} look={p.look} />)
            ) : (
              <Figure look={look} />
            )}
          </div>
          {url && (
            <>
              <img width="260" src={url} alt="Scrawl post" />
              <textarea
                readOnly
                value={caption}
                onFocus={(e) => e.target.select()}
              />
              <div className="row">
                <a
                  onClick={() => cue("complete")}
                  download="Scrawl.png"
                  href={url}
                >
                  Save PNG
                </a>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(caption);
                      cue("copy");
                      M(
                        "Caption copied. Attach the PNG and paste the caption.",
                      );
                    } catch {
                      M("Select and copy the caption above.");
                    }
                  }}
                >
                  Copy caption
                </button>
                {navigator.share !== undefined && (
                  <button
                    className="yellow"
                    onClick={async () => {
                      const file = new File(
                        [await (await fetch(url)).blob()],
                        "Scrawl.png",
                        { type: "image/png" },
                      );
                      try {
                        if (!navigator.canShare?.({ files: [file] }))
                          return M(
                            "Save the PNG and copy the caption instead.",
                          );
                        await navigator.share({ files: [file], text: caption });
                        cue("send");
                      } catch {
                        M("Sharing cancelled or unavailable.");
                      }
                    }}
                  >
                    Share
                  </button>
                )}
              </div>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Instagram ↗
              </a>
            </>
          )}
          <p>
            {msg ||
              "Save the image and copy the caption if Instagram drops the text."}
          </p>
        </dialog>
      )}
    </>
  );
}
