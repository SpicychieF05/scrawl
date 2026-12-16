import { Buddy } from "./art";
export function ChaiArt({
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
