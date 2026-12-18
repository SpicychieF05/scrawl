import { cue } from "./audio";
export const colors = [
  "#ab88ff",
  "#ff8cac",
  "#78dcc1",
  "#ffbb57",
  "#7ecaff",
  "#f99366",
  "#d5ef73",
  "#ded5fc",
  "#ed434a",
];
import type { Expression } from "./shared";
export function Buddy({
  look: [c, e, h, kind = 0],
  mood,
}: {
  look: number[];
  mood?: Expression;
}) {
  return (
    <svg
      viewBox="0 0 220 206"
      className="buddy"
      data-mood={mood}
      fill={colors[c]}
      stroke="#282041"
      strokeWidth="5"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-label={mood || "Player character"}
    >
      <ellipse
        cx="110"
        cy="189"
        rx="77"
        ry="10"
        stroke="none"
        fill="#322265"
        opacity=".14"
      />
      <path d="M56 146Q33 150 34 177Q38 197 75 187L88 169M145 156Q185 147 186 179Q177 197 143 186L128 167" />
      {kind === 1 && (
        <g className="ears">
          {[0, 1].map((i) => (
            <g key={i} transform={i ? "translate(220) scale(-1 1)" : ""}>
              <path d="M39 96Q14 14 35 12Q49 9 89 49Z" />
              <path fill="#ffacbb" stroke="none" d="M43 72L36 26L69 49Z" />
            </g>
          ))}
        </g>
      )}
      {kind === 2 && (
        <g>
          {[44, 176].map((x) => (
            <g key={x}>
              <circle cx={x} cy="56" r="30" />
              <circle cx={x} cy="56" r="16" fill="#ffccac" strokeWidth="3" />
            </g>
          ))}
        </g>
      )}
      <path d="M110 34Q51 33 37 102Q14 184 108 180Q209 184 182 97Q168 35 110 34Z" />
      <path
        d="M40 124Q48 166 116 165Q169 164 184 125Q191 180 110 177Q38 182 40 124"
        fill="#422361"
        opacity=".18"
        stroke="none"
      />
      <path
        className="leftPaw"
        d="M53 127Q42 119 28 131Q12 151 33 159Q50 161 59 148"
      />
      <path
        className="rightPaw"
        d="M166 132Q175 118 192 132Q209 154 185 159Q170 157 166 148"
      />
      {kind === 1 && (
        <path
          strokeWidth="3"
          d="M59 125l-27 -6m27 12l-23 3m125 -9l27 -6m-27 12l23 3"
        />
      )}
      {kind === 2 && (
        <ellipse
          cx="110"
          cy="129"
          rx="29"
          ry="23"
          fill="#ffe3c9"
          stroke="none"
        />
      )}
      <g fill="#ff748e" stroke="none">
        <ellipse cx="66" cy="124" rx="13" ry="7" />
        <ellipse cx="154" cy="124" rx="13" ry="7" />
      </g>
      {mood ? (
        <g strokeWidth="7">
          {mood === "Angry" ? (
            <>
              <ellipse
                fill="#ff554c"
                opacity=".5"
                stroke="none"
                cx="110"
                cy="108"
                rx="56"
                ry="34"
              />
              <path
                d="M64 88L98 102M122 102L156 88M88 137Q110 119 132 137"
                fill="none"
              />
              <path d="M84 104v8m52 -8v8" />
              <path
                className="flare"
                d="M170 57q8 1 8 10m1 -24q0 10 -9 9m24 0q-9 1 -10 -9m0 24q1 -9 10 -10"
                stroke="#f63541"
                fill="none"
              />
            </>
          ) : mood === "Crying" ? (
            <>
              <path
                className="tears"
                d="M78 107Q66 140 75 165M142 107Q154 140 145 165"
                stroke="#22bfff"
                strokeWidth="16"
                fill="none"
              />
              <path
                d="M62 102q16 11 32 0m32 0q16 11 32 0M66 91l24 -12m40 0l24 12"
                fill="none"
              />
              <ellipse cx="110" cy="137" rx="16" ry="18" fill="#652446" />
            </>
          ) : mood === "Vomiting" ? (
            <>
              <path d="M66 89l26 13 -26 11m88 -24l-26 13 26 11" fill="none" />
              <ellipse cx="110" cy="133" rx="26" ry="16" fill="#332048" />
              <path
                className="splash"
                stroke="#419b39"
                strokeWidth="4"
                fill="#b4ea44"
                d="M91 131Q109 121 129 131L139 173q26 13 1 17H80q-25 -8 4 -16Z"
              />
              <path d="M103 142l-2 17" stroke="#e7ff95" />
            </>
          ) : (
            <>
              <circle cx="81" cy="105" r="10" fill="white" />
              <circle cx="140" cy="100" r="16" fill="white" />
              <path d="M82 105h1m52 -2h1M95 133l12 -5 9 8 12 -6" fill="none" />
              <text
                className="puzzle"
                x="162"
                y="86"
                fontSize="76"
                fontWeight="900"
                fill="#ffde51"
                paintOrder="stroke"
              >
                ?
              </text>
            </>
          )}
        </g>
      ) : (
        <>
          {[82, 138].map((x) => (
            <g
              key={x}
              style={{ translate: "var(--eyeX,0px) var(--eyeY,0px)" }}
              transform={"translate(" + x + " 104)"}
            >
              <g className="blink">
                {e === 1 ? (
                  <path d="M-10 1Q-1 -15 10 1" fill="none" />
                ) : e === 2 ? (
                  <path
                    d="M0 11L-12 -2Q-16 -16 0 -9Q16 -16 12 -2Z"
                    fill="#fb4576"
                    strokeWidth="3"
                  />
                ) : e === 3 ? (
                  <path d="M-9 -5L9 6M9 -5L-9 6" />
                ) : (
                  <>
                    <ellipse rx="7" ry="10" fill="#292240" />
                    <circle cx="-2" cy="-4" r="3" fill="white" stroke="none" />
                  </>
                )}
              </g>
            </g>
          ))}
          {e === 4 ? (
            <ellipse cx="110" cy="126" rx="6" ry="8" fill="#422344" />
          ) : (
            <>
              <path
                d="M94 120Q110 125 126 120Q124 143 109 142Q96 142 94 120"
                fill="#32203e"
                strokeWidth="4"
              />
              <path
                d="M100 132Q109 127 120 133Q110 148 100 132"
                fill="#ff8096"
                stroke="none"
              />
            </>
          )}
        </>
      )}
      <path
        d="M57 84Q59 76 67 71"
        stroke="white"
        opacity=".55"
        strokeWidth="7"
      />
      {h === 0 && (
        <g fill="#ffce43" transform="rotate(-10 107 49)">
          <path d="M75 56Q94 44 141 55L149 13L124 30L109 6L93 30L68 15Z" />
          <path d="M108 27l6 8-6 7-6-7Z" fill="#fa7c54" strokeWidth="2" />
        </g>
      )}
      {h === 1 && (
        <g fill="#6850d8">
          <path d="M30 105C27 0 191 0 190 105" fill="none" strokeWidth="13" />
          {[33, 186].map((x) => (
            <rect key={x} x={x - 13} y="89" width="26" height="52" rx="11" />
          ))}
        </g>
      )}
      {h === 2 && (
        <path
          d="M111 37Q67 38 65 8Q102 5 111 37Q116 4 151 5Q151 33 111 37"
          fill="#8cdb65"
        />
      )}
      {h === 5 && (
        <g stroke="#292040" strokeWidth="4">
          <path
            fill="#ed3948"
            d="M42 58Q63 -12 138 9Q174 13 189 61L158 45L163 62Z"
          />
          <path
            fill="#bc2041"
            stroke="none"
            d="M122 27Q159 25 177 55L155 39Z"
          />
          <path
            fill="#fffbef"
            d="M39 53Q94 20 161 46C178 49 171 73 157 67Q102 47 47 73C33 78 26 59 39 53Z"
          />
          <circle cx="188" cy="63" r="16" fill="#fffaf2" />
        </g>
      )}
      {h === 3 && (
        <g fill="#ff6668" transform="rotate(10 110 51)">
          <path d="M50 68C54 3 171 3 172 68Z" />
          <path d="M49 67Q29 80 38 84Q89 82 129 66Z" />
        </g>
      )}
    </svg>
  );
}
import { useRef, useLayoutEffect } from "react";
let played = false;
export function Logo() {
  const ref = useRef<HTMLDivElement>(null),
    clicks = useRef(0);
  useLayoutEffect(() => {
    if (!played && ref.current?.closest(".home")) {
      played = true;
      ref.current.classList.add("intro");
    }
  }, []);

  return (
    <div
      ref={ref}
      className="logo"
      onClick={() => {
        if (
          ++clicks.current % 5 === 0 &&
          !document.documentElement.classList.contains("calm") &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          const avatar = document.querySelector(".avatar .buddy");
          if (avatar) cue("swipe", 0.33);
          avatar?.animate(
            [
              { rotate: "0deg" },
              { rotate: "-22deg", translate: "0 -20%" },
              { rotate: "360deg" },
            ],
            { duration: 725 },
          );
        }
      }}
      aria-label="Scrawl"
    >
      {[..."Scrawl"].map((l, i) => (
        <span
          key={i}
          onPointerEnter={(e) => {
            if (
              !document.documentElement.classList.contains("calm") &&
              !matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              e.currentTarget.animate(
                [
                  { translate: "0 0" },
                  { translate: "0 -13%", rotate: "9deg" },
                  { translate: "0 0" },
                ],
                { duration: 360 },
              );
          }}
          style={{
            color: [
              "#ff837e",
              "#ffdb55",
              "#7ae3bc",
              "#83caff",
              "#ff9bc8",
              "#ffda57",
            ][i],
            transform:
              "translateY(" +
              [1, 4, -3, 2, -2, -4][i] +
              "%) rotate(" +
              [-10, -5, -3, 3, 5, 10][i] +
              "deg)",
          }}
        >
          {l}
        </span>
      ))}
    </div>
  );
}
export function Backdrop() {
  return (
    <div className="back" aria-hidden>
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <path
            id="star"
            d="M0 -38Q4 -5 30 0Q4 6 0 39Q-6 4 -30 0Q-5 -3 0 -38Z"
          />
          <path id="squig" d="M0 0q10 -38 23 -5t24 -4t24 -4t24 -5" />
        </defs>
        <g opacity=".55">
          <use
            href="#star"
            transform="translate(172 390) rotate(12) scale(.7)"
          />
          <use
            href="#star"
            transform="translate(1175 138) rotate(12) scale(.9)"
          />
          <use href="#star" transform="translate(326 100) scale(.58)" />
          <use href="#squig" transform="translate(26 255) rotate(-20)" />
          <use href="#squig" transform="translate(1138 787) rotate(-20)" />
          <use
            href="#squig"
            transform="translate(745 66) rotate(16) scale(.65)"
          />
          <g transform="translate(246 214) rotate(-17)">
            <circle r="55" />
            <ellipse rx="87" ry="17" transform="rotate(-9)" />
            <path d="M-23 -27q8 -10 21 -12M16 33l6 -4" />
          </g>
          <path
            d="M60 767q105 -120 160 -22c56 76 -87 55 -32 -5q49 -50 116 -48M1222 470q220 -75 131 61c-37 54 -66 -110 77 -67"
            strokeDasharray="11 15"
          />
          <g transform="translate(1265 670) rotate(15)">
            <path d="M-70 0Q-120 -16 -99 -37Q-87 -53 -67 -51Q-50 -108 -3 -74Q30 -98 44 -55Q87 -59 82 -20Q78 0 54 0Z" />
            <path d="M-50 17l-7 15M-18 18l-10 21M13 20l-9 18M41 13l-6 14" />
          </g>
          <path d="M334 538l-21 51 30 -7 -12 49 58 -79 -33 7 11 -32Z M1049 802l29 23 21 -33M986 103l29 -34 9 34 34 -11" />
          <g transform="translate(406 801) rotate(-13)">
            <path d="M0 0C-100 -93 5 -96 0 -48C28 -107 93 -45 0 0Z" />
          </g>
        </g>
        <g stroke="#31264b" strokeWidth="5">
          <g transform="translate(1190 282) rotate(38)">
            <path d="M-20 -60h40v112l-20 44 -20 -44Z" fill="#fff2d8" />
            <path
              d="M-20 -61v-22q0 -11 11 -11H9q11 0 11 11v22Z"
              fill="#ff929e"
            />
            <path d="M-20 -53h40V55l-12 -7 -10 8 -9 -8 -9 7Z" fill="#ffcd42" />
            <path d="M-6 -47V42" stroke="#fff2a2" />
            <path d="M-9 78L0 96 9 78Z" fill="#31264b" />
            <path d="M-21 -67h42v17h-42Z" fill="#faf6ff" />
          </g>
          <g transform="translate(212 574) rotate(-18)">
            <path
              d="M0 -80L24 -32 78 -23 39 16 47 71 0 45 -49 68 -38 16 -78 -25 -23 -32Z"
              fill="#ffdb56"
            />
            <path d="M-17 -7v9M18 -7v9M-7 9q8 10 15 0" />
            <path d="M-34 6h8M27 6h8" stroke="#ff9086" strokeWidth="8" />
          </g>
          <use
            href="#star"
            fill="#fff9f1"
            transform="translate(1100 552) rotate(8) scale(.75)"
          />
          <use
            href="#star"
            fill="#fff9f1"
            transform="translate(376 360) scale(.6)"
          />
        </g>
      </svg>
    </div>
  );
}
