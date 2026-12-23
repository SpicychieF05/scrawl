import { site } from "../site";
import {
  useState,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
  type RefObject,
} from "react";
import { MoveHorizontal, MoveVertical, RotateCcw } from "lucide-react";
import type { Op } from "./shared";
import type { Ink } from "./board";
import "./mirror.css";

const modes = ["Vertical", "Horizontal", "Four-way"] as const;
export type Direction = (typeof modes)[number];
type Axes = { x: number; y: number };
type Point = { clientX: number; clientY: number };
export type GuideRef = {
  point: (event: Point | null) => void;
  refresh: () => void;
};

export function mirrorAxes(mode: Direction, axes: Axes, height: number) {
  return {
    mirrorX: mode === "Horizontal" ? undefined : Math.round(1598 * axes.x),
    mirrorY:
      mode === "Vertical" ? undefined : Math.round(2 * (height - 1) * axes.y),
  };
}
export function reflections({
  tool,
  mirrorX,
  mirrorY,
}: Pick<Op, "tool" | "mirrorX" | "mirrorY">) {
  const copies: [number | undefined, number | undefined][] = [
    [undefined, undefined],
  ];
  if (tool !== "mirror") return copies;
  // Older drawings only recorded the tool, with a fixed vertical axis.
  if (mirrorX === undefined && mirrorY === undefined) mirrorX = 799;
  if (mirrorX !== undefined) copies.push([mirrorX, undefined]);
  if (mirrorY !== undefined) copies.push([undefined, mirrorY]);
  if (mirrorX !== undefined && mirrorY !== undefined)
    copies.push([mirrorX, mirrorY]);
  return copies;
}

export function geometry(canvas: HTMLCanvasElement, fixedHeight?: number) {
  const b = canvas.getBoundingClientRect();
  const height =
    fixedHeight ??
    Math.max(240, Math.min(1600, Math.round((800 * b.height) / b.width)));
  const scale = Math.min(b.width / 800, b.height / height);
  const left = b.left + (b.width - 800 * scale) / 2,
    top = b.top + (b.height - height * scale) / 2;
  function locate({ clientX, clientY }: Point) {
    const x = (clientX - left) / scale,
      y = (clientY - top) / scale;
    return {
      inside: x >= 0 && x <= 800 && y >= 0 && y <= height,
      point: [
        Math.max(0, Math.min(799, Math.floor(x))),
        Math.max(0, Math.min(height - 1, Math.floor(y))),
      ],
    };
  }
  return { b, height, scale, left, top, locate };
}

export function MirrorGuides({
  ref,
  canvas,
  ink,
  color,
  width,
  direction,
  axes,
  setAxes,
  menu,
  close,
  choose,
}: {
  ref: Ref<GuideRef>;
  canvas: RefObject<HTMLCanvasElement | null>;
  ink: Ink;
  color: string;
  width: number;
  direction: Direction;
  axes: Axes;
  setAxes: (a: Axes) => void;
  menu: boolean;
  close: () => void;
  choose: (d: Direction) => void;
}) {
  const [cursor, point] = useState<Point | null>(null);
  const [, redraw] = useState(0);
  const refresh = () => redraw((n) => n + 1);
  const [hint, show] = useState(() => !localStorage.mirrorHint);
  const dragging = useRef<number | null>(null);
  useImperativeHandle(ref, () => ({
    point: (e) => point(e && { clientX: e.clientX, clientY: e.clientY }),
    refresh,
  }));
  useLayoutEffect(() => {
    const observer = new ResizeObserver(refresh);
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, [canvas]);
  const el = canvas.current;
  if (!el) return null;
  const frame = el.parentElement!.getBoundingClientRect();
  const { height, scale, left, top, locate } = geometry(
    el,
    ink.ops.length ? ink.height : undefined,
  );
  const offsetX = left - frame.left,
    offsetY = top - frame.top;
  const { mirrorX, mirrorY } = mirrorAxes(direction, axes, height);
  const hover = cursor && locate(cursor);
  const dots = hover?.inside
    ? reflections({ tool: "mirror", mirrorX, mirrorY }).map(([mx, my]) => {
        const [x, y] = hover.point;
        return [mx === undefined ? x : mx - x, my === undefined ? y : my - y];
      })
    : [];
  const dismiss = () => {
    localStorage.mirrorHint = "1";
    show(false);
  };
  function handle(horizontal: boolean, value: number) {
    const pos = (horizontal ? offsetY : offsetX) + (value * scale) / 2;
    if (pos < 0 || pos > (horizontal ? frame.height : frame.width)) return null;
    const key = horizontal ? "y" : "x";
    const change = (v: number) =>
      setAxes({ ...axes, [key]: Math.min(0.98, Math.max(0.02, v)) });
    return (
      <button
        type="button"
        className={"mirrorGrip " + (horizontal ? "across" : "down")}
        aria-label={
          horizontal ? site.mirror.horizontalHandle : site.mirror.verticalHandle
        }
        style={horizontal ? { top: pos } : { left: pos }}
        onPointerDown={(e) => {
          if (e.button !== 0 || dragging.current !== null) return;
          dragging.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          point(null);
        }}
        onPointerMove={(e) => {
          if (dragging.current !== e.pointerId) return;
          change(
            horizontal
              ? (e.clientY - top) / scale / (height - 1)
              : (e.clientX - left) / scale / 799,
          );
        }}
        onLostPointerCapture={() => {
          dragging.current = null;
        }}
        onKeyDown={(e) => {
          if (!e.key.startsWith("Arrow")) return;
          e.preventDefault();
          change(
            axes[key] +
              (["ArrowUp", "ArrowLeft"].includes(e.key) ? -0.01 : 0.01),
          );
        }}
      >
        {horizontal ? <MoveVertical /> : <MoveHorizontal />}
      </button>
    );
  }
  return (
    <>
      <svg
        className="mirrorOverlay"
        aria-hidden="true"
        viewBox={"0 0 800 " + height}
        style={{
          left: offsetX,
          top: offsetY,
          width: 800 * scale,
          height: height * scale,
        }}
      >
        {mirrorX !== undefined && (
          <line x1={mirrorX / 2} x2={mirrorX / 2} y2={height} />
        )}
        {mirrorY !== undefined && (
          <line y1={mirrorY / 2} y2={mirrorY / 2} x2={800} />
        )}
        {dots.length > 0 && (
          <polyline
            points={(dots.length === 4
              ? [dots[0], dots[1], dots[3], dots[2], dots[0]]
              : dots
            ).join(" ")}
          />
        )}
        {dots.map(([x, y], i) => (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={Math.max(5 / scale, width / 2 + 2 / scale)}
              stroke="#30264c"
              strokeWidth={1.5 / scale}
              fill="none"
            />
            <circle
              cx={x}
              cy={y}
              r={width / 2}
              fill={color}
              fillOpacity={i ? 0.7 : 0.38}
              stroke="white"
              strokeWidth={1 / scale}
            />
          </g>
        ))}
      </svg>
      {mirrorX !== undefined && handle(false, mirrorX)}
      {mirrorY !== undefined && handle(true, mirrorY)}
      {menu ? (
        <div
          className="mirrorPanel"
          role="group"
          aria-label={site.mirror.direction}
        >
          {modes.map((d) => (
            <button
              key={site.mirror[d]}
              aria-pressed={direction === d}
              onClick={() => {
                choose(d);
                close();
                dismiss();
              }}
            >
              {d}
            </button>
          ))}
          <button
            aria-label={site.mirror.recenter}
            title={site.mirror.recenter}
            onClick={() => {
              setAxes({ x: 0.5, y: 0.5 });
              close();
            }}
          >
            <RotateCcw />
          </button>
        </div>
      ) : (
        hint && (
          <div className="mirrorPanel mirrorHint">
            <span>
              <strong>{site.mirror.title}</strong> ·{" "}
              <span className="mouseTip">{site.mirror.hover}</span>
              <span className="touchTip">{site.mirror.hold}</span>{" "}
              {site.mirror.move}
            </span>
            <button onClick={dismiss}>{site.mirror.dismiss}</button>
          </div>
        )
      )}
    </>
  );
}
