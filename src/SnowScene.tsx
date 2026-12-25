import { site } from "../site";
import { cue } from "./audio";
import { useState } from "react";
export function christmasTheme(
  look: number[] = JSON.parse(localStorage.look || "[]"),
) {
  return look?.[0] === 8 && look?.[2] === 5;
}

const shades = ["#ff5462", "#ffcc42", "#82eecc", "#b295ff", "#6ddaff"];
function Bauble({ index }: { index: number }) {
  const [place, P] = useState({
      y: 24 + index * 22,
      size: 46,
      shade: index,
      side: index % 2,
    }),
    [pop, B] = useState(false);
  return (
    <button
      aria-label={site.home.crack}
      className={"bauble" + (pop ? " burst" : "")}
      style={
        {
          "--shift": (place.y % 15) + "px",
          "--width": 20 + place.size * 0.18 + "px",
          top: place.y + "%",
          width: place.size,
          background: shades[place.shade],
          [place.side ? "right" : "left"]: "min(4vw,calc((100vw - 795px)/2))",
        } as React.CSSProperties
      }
      onClick={() => {
        if (pop) return;
        cue("snap");
        B(true);
        setTimeout(() => {
          P({
            y: 17 + index * 22 + Math.random() * 15,
            size: 34 + Math.random() * 24,
            shade: (place.shade + 1 + Math.floor(Math.random() * 4)) % 5,
            side: 1 - place.side,
          });
          B(false);
        }, 350);
      }}
    >
      ✦
    </button>
  );
}
export function SnowScene() {
  return (
    <>
      <div className="snowScene" aria-hidden>
        <svg viewBox="0 0 1000 94" preserveAspectRatio="none">
          <path
            d="M-20 4Q120 115 250 5Q375 95 500 5Q625 95 750 5Q880 115 1020 4"
            stroke="#0f775e"
            strokeWidth="14"
            fill="none"
          />
          <path
            d="M-20 4Q120 115 250 5Q375 95 500 5Q625 95 750 5Q880 115 1020 4"
            stroke="#ffd257"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="1 24"
            fill="none"
          />
          {[250, 500, 750].map((x) => (
            <g
              key={x}
              transform={"translate(" + x + " 15)"}
              stroke="#292040"
              strokeWidth="2"
              fill="#ee414c"
            >
              <path d="M-4 4L-18 34L-7 30L0 39L4 5L20 32L23 22L35 23L7 0Z" />
              <path d="M0 0Q-38 -29 -31 7Q-29 24 0 4Q33 28 32 0Q30 -22 0 0Z" />
              <circle r="7" fill="#ffda56" />
            </g>
          ))}
        </svg>
        {Array.from({ length: 48 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 53) % 100) + "%",
              width: 3 + (i % 6),
              animationDuration: 6 + (i % 8) + "s",
              animationDelay: -i * 0.77 + "s",
            }}
          />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <Bauble index={i} key={i} />
      ))}
    </>
  );
}
