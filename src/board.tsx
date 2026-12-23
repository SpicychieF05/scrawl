import { site } from "../site";
import { cue, hover } from "./audio";
import { memo, useEffect, useState, useRef, type PointerEvent } from "react";
import {
  Pipette,
  PaintBucket,
  PenTool,
  Pencil,
  Paintbrush,
  Droplets,
  Eraser,
  Undo2,
  Trash2,
  FlipHorizontal,
  Download,
  RotateCcw,
} from "lucide-react";
import { palette, sizes, type Op, type Art } from "./shared";
import {
  MirrorGuides,
  mirrorAxes,
  reflections,
  geometry,
  type Direction,
  type GuideRef,
} from "./Mirror";
import { drawing } from "./activity";
export class Ink {
  ops: Op[] = [];
  canvas: HTMLCanvasElement | null = null;
  connect(c: HTMLCanvasElement | null) {
    this.canvas = c;
    if (c) this.render();
  }
  reset(ops: Op[] = []) {
    this.ops = ops;
    this.render();
  }
  get height() {
    return this.ops[0]?.height ?? 600;
  }
  add(o: Op) {
    const first = !this.ops.length;
    this.ops.push(o);
    if (first || o.tool === "undo" || o.tool === "remove") this.render();
    else this.paint(o);
  }
  render() {
    if (!this.canvas) return;
    const ctx = this.canvas.getContext("2d")!;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 800, this.height);
    for (const group of this.visibleGroups())
      for (const o of group) this.paint(o);
  }
  visibleGroups() {
    const groups: Op[][] = [];
    for (const o of this.ops) {
      if (o.tool === "undo") {
        groups.pop();
        continue;
      }
      if (o.start || !groups.length) groups.push([]);
      groups.at(-1)!.push(o);
    }
    const hidden = new Set(
      groups.flatMap((g) => (g[0].tool === "remove" ? [g[0].target] : [])),
    );
    return groups.map((g, i) =>
      hidden.has(i) || g[0].tool === "remove" ? [] : g,
    );
  }
  strokeAt(x: number, y: number) {
    const groups = this.visibleGroups();
    const probe = new Ink();
    probe.canvas = document.createElement("canvas");
    probe.canvas.width = probe.canvas.height = 7;
    const ctx = probe.canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.translate(3 - x, 3 - y);
    for (let i = groups.length - 1; i >= 0; i--) {
      const group = groups[i];
      if (!group.length) continue;
      const tool = group[0].tool;
      if (tool === "clear") break;
      if (tool === "fill") continue;
      ctx.clearRect(x - 3, y - 3, 7, 7);
      for (const o of group) probe.paint(o);
      if (
        ctx.getImageData(0, 0, 7, 7).data.some((n, j) => j % 4 === 3 && n > 15)
      )
        return tool === "eraser" ? -1 : i;
    }
    return -1;
  }
  paint(o: Op) {
    if (!this.canvas) return;
    const ctx = this.canvas.getContext("2d")!;
    const { tool, points: p, color, size } = o;
    if (tool === "clear") {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 800, this.height);
      return;
    }
    const hex =
      tool === "eraser"
        ? "#ffffff"
        : typeof color === "string"
          ? color
          : palette[color];
    if (tool === "fill") {
      const img = ctx.getImageData(0, 0, 800, this.height),
        d = img.data;
      const stack = [p[1] * 800 + p[0]],
        seen = new Uint8Array(800 * this.height);
      const [r, g, b] = d.slice(stack[0] * 4, stack[0] * 4 + 3);
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      while (stack.length) {
        const n = stack.pop()!;
        if (seen[n]) continue;
        seen[n] = 1;
        const i = n * 4;
        if (
          Math.max(
            Math.abs(d[i] - r),
            Math.abs(d[i + 1] - g),
            Math.abs(d[i + 2] - b),
          ) > 24
        )
          continue;
        d.set(rgb, i);
        if (n % 800) stack.push(n - 1);
        if (n % 800 !== 799) stack.push(n + 1);
        if (n >= 800) stack.push(n - 800);
        if (n < (this.height - 1) * 800) stack.push(n + 800);
      }
      ctx.putImageData(img, 0, 0);
      return;
    }
    ctx.strokeStyle = ctx.fillStyle = hex;
    ctx.lineCap = ctx.lineJoin = "round";
    const radius = sizes[size] / 2;
    if (tool === "paintball") {
      // Seed each burst by position so replay and every peer produce the same droplets.
      for (let i = o.start ? 0 : 2; i < p.length; i += 2) {
        const x = p[i],
          y = p[i + 1],
          r = radius * 2 + 6;
        let seed = 1 + x + 800 * y;
        const rand = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        ctx.beginPath();
        for (let j = 0; j < 22; j++) {
          const a = (j * Math.PI) / 11,
            d = r * (0.72 + rand() * 0.54);
          ctx.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
        }
        ctx.fill();
        for (let j = 0; j < 14; j++) {
          const a = rand() * Math.PI * 2,
            d = r * (1.25 + rand() * 1.5);
          ctx.beginPath();
          ctx.arc(
            x + d * Math.cos(a),
            y + d * Math.sin(a),
            r * (0.04 + rand() * 0.12),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      return;
    }
    if (tool === "brush" || tool === "pencil") {
      ctx.save();
      const brush = tool === "brush";
      for (let i = o.start ? 0 : 2; i < p.length; i += 2)
        for (let j = -3; j <= 3; j++) {
          ctx.globalAlpha = brush ? (j === 3 ? 0.32 : 0.64) : 0.24;
          ctx.lineWidth = brush ? radius * 0.95 : Math.max(0.6, radius * 0.16);
          const dx = j * radius * (brush ? 0.5 : 0.12),
            dy = dx * (brush ? -0.55 : 0.65);
          if (i === 0) {
            ctx.beginPath();
            ctx.arc(p[0] + dx, p[1] + dy, ctx.lineWidth / 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(p[i - 2] + dx, p[i - 1] + dy);
            ctx.lineTo(p[i] + dx, p[i + 1] + dy);
            ctx.stroke();
          }
        }
      ctx.restore();
      return;
    }
    ctx.lineWidth = sizes[size];
    for (const [mx, my] of reflections(o)) {
      const x = (i: number) => (mx === undefined ? p[i] : mx - p[i]);
      const y = (i: number) => (my === undefined ? p[i] : my - p[i]);
      if (o.start) {
        ctx.beginPath();
        ctx.arc(x(0), y(1), sizes[size] / 2, 0, 2 * Math.PI);
        ctx.fill();
      }

      for (let i = 2; i < p.length; i += 2) {
        ctx.beginPath();
        ctx.moveTo(x(i - 2), y(i - 1));
        ctx.lineTo(x(i), y(i + 1));
        ctx.stroke();
      }
    }
  }
  save(name: string) {
    if (!this.canvas) return;
    const a = document.createElement("a");
    a.download = name + ".png";
    a.href = this.canvas.toDataURL();
    a.click();
    cue("complete");
  }
}
const sizeKeys = "QWRTYU";
const toolKeys = ["P", "B", "N", "A", "E", "G", "M", "Z", "Del"];
const colorKey = (i: number) => (i >= 10 ? "⇧" : "") + ((i + 1) % 10);
const tools = [
  ["pen", PenTool, site.canvas.pen],
  ["brush", Paintbrush, site.canvas.brush],
  ["pencil", Pencil, site.canvas.pencil],
  ["paintball", Droplets, site.canvas.paintball],
  ["eraser", Eraser, site.canvas.eraser],
  ["fill", PaintBucket, site.canvas.fill],
  ["mirror", FlipHorizontal, site.canvas.mirror],
  ["undo", Undo2, site.canvas.undo],
  ["clear", Trash2, site.canvas.clear],
] as const;
export const Board = memo(function Board({
  ink,
  send,
  solo = false,
  chatSlot,
}: {
  ink: Ink;
  send?: (op: Op) => void;
  solo?: boolean;
  chatSlot?: (el: HTMLSpanElement | null) => void;
}) {
  const [keys, showKeys] = useState(false);
  const [tool, T] = useState<Op["tool"]>("pen"),
    [color, C] = useState<Op["color"]>(0),
    [custom, setCustom] = useState("#843af4"),
    [size, S] = useState(2);
  // Native change fires on commitment, unlike React's continuous color input.
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = picker.current;
    if (!input) return;
    const commit = () => cue("select");
    input.addEventListener("change", commit);
    return () => input.removeEventListener("change", commit);
  }, [!!send]);
  const guides = useRef<GuideRef>(null);
  const [direction, setDirection] = useState<Direction>("Vertical");
  const [axes, setAxes] = useState({ x: 0.5, y: 0.5 });
  const [menu, setMenu] = useState(false);
  const longPress = useRef(0),
    held = useRef(false),
    preview = useRef(false);
  function openMirror() {
    clearTimeout(longPress.current);
    held.current = true;
    flush(true);
    T("mirror");
    setMenu(true);
  }
  useEffect(() => () => clearTimeout(longPress.current), []);
  const pending = useRef<Op | null>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const emit = useRef(send);
  emit.current = send;
  const hold = useRef<number | null>(null);
  function commitEraser() {
    if (hold.current === null) return;
    clearTimeout(hold.current);
    hold.current = null;
    if (pending.current)
      ink.add({ ...pending.current, points: [...pending.current.points] });
  }
  function flush(stop = false) {
    if (stop) {
      commitEraser();
    }
    if (hold.current !== null) return;
    const op = pending.current;
    if (!op) return;
    if (op.start || op.points.length > 2) emit.current?.(op);
    pending.current = stop
      ? null
      : { ...op, start: false, points: op.points.slice(-2) };
  }
  function select(t: Op["tool"]) {
    flush(true);
    setMenu(false);
    if (t === "clear" || t === "undo") {
      if (!ink.ops.length) return;
      const o = {
        height: ink.height,
        tool: t,
        points: [],
        start: true,
        t: 0,
        color,
        size,
      };
      ink.add(o);
      send?.(o);
      cue(t === "clear" ? "delete" : "undo");
    } else {
      T(t);
      cue(
        t === "eraser"
          ? "deselect"
          : t === "mirror"
            ? "toggle-on"
            : t === "fill"
              ? "drop"
              : "select",
      );
    }
  }
  useEffect(() => {
    ink.connect(ref.current);
    const timer = setInterval(() => flush(), 50);
    return () => {
      clearInterval(timer);
      if (hold.current !== null) clearTimeout(hold.current);
      hold.current = null;
      pending.current = null;
      ink.connect(null);
    };
  }, [ink]);
  useEffect(() => {
    if (!send) return;
    function key(e: KeyboardEvent) {
      if (
        e.isComposing ||
        document.querySelector("dialog[open]") ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLInputElement && e.target.type !== "color")
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "escape") setMenu(false);
      if (e.altKey) return;
      if (e.ctrlKey || e.metaKey) {
        if (k === "z" && !e.shiftKey) {
          e.preventDefault();
          select("undo");
        }
        return;
      }
      if (k === "f2") {
        e.preventDefault();
        showKeys(true);
        return;
      }
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if (digit) {
        const i = ((Number(digit[1]) + 9) % 10) + (e.shiftKey ? 10 : 0);
        cue("select");
        C(i);
        if (tool === "eraser") T("pen");
        return;
      }
      if (e.shiftKey) return;
      const t = toolKeys.indexOf(k === "delete" ? "Del" : k.toUpperCase());
      if (t >= 0) {
        if (!e.repeat) select(tools[t][0]);
        return;
      }
      if (k === "c" && !e.repeat) {
        picker.current?.click();
        return;
      }
      if (k === "s" && solo && !e.repeat) {
        ink.save(site.name);
        return;
      }
      if (k === "x" && zoom > 1) {
        moveView(1, 0, 0);
        cue("back");
        return;
      }
      const n = k.length === 1 ? sizeKeys.indexOf(k.toUpperCase()) : -1;
      if (n >= 0 || k === "[" || k === "]") {
        const next =
          n >= 0
            ? n
            : Math.max(
                0,
                Math.min(sizes.length - 1, size + (k === "]" ? 1 : -1)),
              );
        if (next !== size) cue("select");
        S(next);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    const hide = () => showKeys(false);
    const up = (e: KeyboardEvent) => {
      if (e.key === "F2") hide();
    };
    window.addEventListener("keyup", up);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", hide);
    };
  }, []);
  const [zoom, Z] = useState(1);
  const view = useRef({ x: 0, y: 0, z: 1 });
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const touching = useRef<PointerEvent<HTMLCanvasElement> | null>(null);
  const delayed = useRef(0);
  const pinching = useRef(false);
  const pan = useRef<{ x: number; y: number } | null>(null);
  function moveView(z: number, x: number, y: number, dx = 0, dy = 0) {
    const canvas = ref.current!;
    const rect = canvas.parentElement!.getBoundingClientRect();
    const old = view.current;
    z = Math.min(10, Math.max(1, z));
    const ratio = z / old.z;
    const clamp = (value: number, length: number) =>
      Math.max(length * (1 - z), Math.min(0, value));
    x -= rect.left;
    y -= rect.top;
    const tx = clamp(x - (x - old.x) * ratio + dx, rect.width);
    const ty = clamp(y - (y - old.y) * ratio + dy, rect.height);
    view.current = { x: tx, y: ty, z };
    canvas.style.transform =
      "translate(" + tx + "px," + ty + "px) scale(" + z + ")";
    guides.current?.refresh();
    Z(z);
  }
  useEffect(() => {
    if (!send) return;
    const el = ref.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      if (pending.current || fingers.current.size) return;
      const delta = e.deltaY * (e.deltaMode ? 16 : 1);
      moveView(
        view.current.z * Math.exp(-delta * 0.0025),
        e.clientX,
        e.clientY,
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    const observer = new ResizeObserver(() => moveView(1, 0, 0));
    observer.observe(el.parentElement!);
    return () => {
      clearTimeout(delayed.current);
      observer.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, [!!send]);
  function beginTouch() {
    clearTimeout(delayed.current);
    const e = touching.current;
    touching.current = null;
    if (e) pointer(e);
  }
  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (!send) return;
    if (menu) {
      setMenu(false);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    guides.current?.point(e);
    const pt = { x: e.clientX, y: e.clientY };
    if (e.pointerType !== "touch") {
      if (e.button === 1 || e.button === 2) {
        e.preventDefault();
        pan.current = pt;
      } else pointer(e);
      return;
    }
    fingers.current.set(e.pointerId, pt);
    if (fingers.current.size > 1) {
      preview.current = false;
      guides.current?.point(null);
      pinching.current = true;
      touching.current = null;
      clearTimeout(delayed.current);
      if (hold.current !== null) {
        clearTimeout(hold.current);
        hold.current = null;
        pending.current = null;
      }
      flush(true);
      return;
    }
    touching.current = e;
    if (tool === "mirror")
      delayed.current = window.setTimeout(() => {
        touching.current = null;
        preview.current = true;
        navigator.vibrate?.(12);
      }, 300);
    if (tool === "eraser") delayed.current = window.setTimeout(beginTouch, 110);
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const pt = { x: e.clientX, y: e.clientY };
    if (!pinching.current) guides.current?.point(e);
    if (preview.current) return;
    if (pan.current) {
      const prev = pan.current;
      pan.current = pt;
      moveView(view.current.z, 0, 0, pt.x - prev.x, pt.y - prev.y);
      return;
    }
    const touches = fingers.current;
    const prev = touches.get(e.pointerId);
    if (prev) {
      touches.set(e.pointerId, pt);
      if (pinching.current) {
        if (touches.size === 2) {
          const other = [...touches.values()].find((p) => p !== pt)!;
          const distance = (p: typeof pt) =>
            Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
          moveView(
            (view.current.z * distance(pt)) / distance(prev),
            (prev.x + other.x) / 2,
            (prev.y + other.y) / 2,
            (pt.x - prev.x) / 2,
            (pt.y - prev.y) / 2,
          );
        }
        return;
      }
      const first = touching.current;
      if (first && Math.hypot(pt.x - first.clientX, pt.y - first.clientY) < 4)
        return;
      beginTouch();
    }
    pointer(e);
  }
  function end(e: PointerEvent<HTMLCanvasElement>) {
    preview.current = false;
    if (e.pointerType === "touch" || e.type === "pointercancel")
      guides.current?.point(null);
    if (e.type === "pointerup" && !pinching.current) beginTouch();
    else {
      touching.current = null;
      clearTimeout(delayed.current);
    }
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) pinching.current = false;
    pan.current = null;
    flush(true);
  }
  function pointer(e: PointerEvent<HTMLCanvasElement>) {
    if (!send || !e.isPrimary) return;
    const { b, height, locate } = geometry(
      ref.current!,
      ink.ops.length ? ink.height : undefined,
    );
    const { inside, point } = locate(e);
    if (e.type === "pointerdown" && !inside) return;
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      const op = {
        height,
        tool,
        color,
        size,
        ...(tool === "mirror" && mirrorAxes(direction, axes, height)),
        points: point,
        start: true,
        t: 0,
      };
      if (tool === "eraser") {
        pending.current = op;
        hold.current = window.setTimeout(() => {
          const target = ink.strokeAt(point[0], point[1]);
          if (target < 0) {
            commitEraser();
            return;
          }
          hold.current = null;
          pending.current = null;
          const remove: Op = { ...op, tool: "remove", target, points: [] };
          ink.add(remove);
          cue("delete", 0.3);
          emit.current?.(remove);
        }, 480);
        return;
      }
      drawing(op);
      ink.add({ ...op, points: [...point] });
      pending.current = op;
      if (tool === "fill") flush(true);
    } else if (pending.current) {
      const o = pending.current;
      const d = Math.hypot(
        point[0] - o.points.at(-2)!,
        point[1] - o.points.at(-1)!,
      );
      if (hold.current !== null && d < (6 * 800) / b.width) return;
      if (o.tool === "paintball" && d < sizes[o.size] * 1.7 + 10) return;
      commitEraser();
      drawing(o);
      ink.add({
        ...o,
        points: [...o.points.slice(-2), ...point],
        start: false,
      });
      o.points.push(...point);
      if (o.points.length >= 126) flush();
    }
  }
  return (
    <div className={keys ? "board showKeys" : "board"}>
      <div className={send ? "zoomFrame" : "unzoomed"}>
        <canvas
          ref={ref}
          width="800"
          height="600"
          aria-label={site.canvas.drawing}
          data-tool={send ? tool : undefined}
          onPointerDown={start}
          onPointerMove={move}
          onPointerLeave={() => guides.current?.point(null)}
          onPointerUp={end}
          onPointerCancel={end}
          onContextMenu={(e) => e.preventDefault()}
          onLostPointerCapture={end}
        />
        {send && tool === "mirror" && (
          <MirrorGuides
            ref={guides}
            canvas={ref}
            ink={ink}
            color={typeof color === "string" ? color : palette[color]}
            width={sizes[size]}
            direction={direction}
            axes={axes}
            setAxes={setAxes}
            menu={menu}
            close={() => setMenu(false)}
            choose={setDirection}
          />
        )}
        {send && zoom > 1 && (
          <button
            className="zoomReset"
            data-key="X"
            title={site.canvas.resetZoom}
            onClick={() => {
              moveView(1, 0, 0);
              cue("back");
            }}
          >
            {Math.round(zoom * 100)}
            {site.canvas.reset}
          </button>
        )}
      </div>
      {send && (
        <div
          className="toolbar"
          onPointerMove={(e) => {
            if (
              e.pointerType !== "mouse" ||
              !matchMedia("(hover:hover) and (pointer:fine)").matches
            )
              return;
            const bar = e.currentTarget;
            if (
              localStorage.magnifyTools === "0" ||
              document.documentElement.classList.contains("calm") ||
              matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              return;
            const nodes = Array.from(
              bar.querySelectorAll<HTMLElement>("button[title],.picker"),
            );
            const group = (el: Element) =>
              el.closest(".sizes,.palette,.toolbar > .row");
            const active = group(e.target as Element);
            const scales = nodes.map((b) => {
              if (!active || group(b) !== active) return 0;
              const rect = b.getBoundingClientRect();
              return Math.max(
                0,
                1 -
                  Math.hypot(
                    e.clientX - rect.left - rect.width / 2,
                    e.clientY - rect.top - rect.height / 2,
                  ) /
                    78,
              );
            });
            nodes.forEach((b, i) =>
              b.style.setProperty("--dock", String(1 + 0.5 * scales[i])),
            );
          }}
          onPointerLeave={(e) =>
            e.currentTarget
              .querySelectorAll<HTMLElement>("[title]")
              .forEach((b) => b.style.removeProperty("--dock"))
          }
        >
          <div className="row">
            {tools.map(([v, I, label], idx) => (
              <button
                key={v}
                onPointerEnter={(e) => {
                  if (!["undo", "clear"].includes(v))
                    hover("tool", e.pointerType);
                }}
                data-key={toolKeys[idx]}
                title={label}
                aria-label={label}
                className={tool === v ? "active" : ""}
                {...(v === "mirror" && {
                  "aria-expanded": menu,
                  onContextMenu: (e) => {
                    e.preventDefault();
                    openMirror();
                  },
                  onPointerDown: (e) => {
                    held.current = false;
                    if (e.button === 0)
                      longPress.current = window.setTimeout(openMirror, 450);
                  },
                  onPointerUp: () => clearTimeout(longPress.current),
                  onPointerCancel: () => clearTimeout(longPress.current),
                  onPointerLeave: () => clearTimeout(longPress.current),
                })}
                onClick={(e) => {
                  if (v === "mirror" && held.current && e.detail) return;
                  if (v === "mirror" && tool === "mirror") setMenu(!menu);
                  else select(v);
                }}
              >
                <I />
              </button>
            ))}
            {solo && (
              <button
                data-key="S"
                title={site.common.savePNG}
                onClick={() => ink.save(site.name)}
              >
                <Download />
              </button>
            )}
            {chatSlot && <span className="artistChatSlot" ref={chatSlot} />}
            <div className="row sizes">
              {sizes.map((n, i) => (
                <button
                  key={n}
                  data-key={sizeKeys[i]}
                  onPointerEnter={(e) => hover("size", e.pointerType)}
                  title={n + " px · [ / ]"}
                  className={i === size ? "active" : ""}
                  onClick={() => {
                    cue("select");
                    S(i);
                  }}
                >
                  <i style={{ width: n / 2 + 2, height: n / 2 + 2 }} />
                </button>
              ))}
            </div>
          </div>
          {tool === "eraser" && <small>{site.canvas.eraserHint}</small>}
          <div className="palette">
            {palette.map((v, i) => (
              <button
                key={v}
                data-key={colorKey(i)}
                title={v + " (" + colorKey(i) + ")"}
                onPointerEnter={(e) => hover("color", e.pointerType)}
                aria-label={site.canvas.ink + " " + v}
                style={{ background: v }}
                className={color === i ? "selected" : ""}
                onClick={() => {
                  cue("select");
                  C(i);
                  if (tool === "eraser") T("pen");
                }}
              />
            ))}
            <label
              data-key="C"
              title={site.canvas.customColor}
              onPointerEnter={(e) => hover("color", e.pointerType)}
              className={
                "picker" + (typeof color === "string" ? " selected" : "")
              }
              style={{
                background: typeof color === "string" ? custom : undefined,
              }}
            >
              <Pipette size={16} />
              <input
                type="color"
                ref={picker}
                aria-label={site.canvas.customColor}
                value={custom}
                onClick={() => {
                  cue("select");
                  C(custom);
                  if (tool === "eraser") T("pen");
                }}
                onChange={(e) => {
                  setCustom(e.target.value);
                  C(e.target.value);
                  if (tool === "eraser") T("pen");
                }}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
});
export function highlights(gallery: Art[], winner: string) {
  const best = gallery
    .filter((a) => a.ops.length)
    .sort((a, b) => b.up - a.up || a.down - b.down)
    .slice(0, 6);
  if (!best.length) return;
  const columns = Math.min(3, best.length);
  const sheet = document.createElement("canvas"),
    tile = document.createElement("canvas");
  sheet.width = columns * 480 + 48;
  sheet.height = 202 + Math.ceil(best.length / columns) * 446;
  tile.width = 800;
  tile.height = 600;
  const ink = new Ink();
  ink.connect(tile);
  const c = sheet.getContext("2d")!;
  c.fillStyle = "#d5c7ff";
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.fillStyle = "#292040";
  c.font = '72px "Lilita One"';
  c.fillText(site.name, 42, 86);
  c.font = '900 30px "Nunito Variable"';
  c.fillText(
    site.canvas.highlightTitle + " " + winner,
    46,
    135,
    sheet.width - 92,
  );
  best.forEach((art, i) => {
    const x = 48 + (i % columns) * 480,
      y = 170 + Math.floor(i / columns) * 446;
    ink.reset(art.ops);
    c.fillStyle = "#292040";
    c.fillRect(x - 4, y - 4, 440, 411);
    c.fillStyle = "white";
    c.fillRect(x, y, 432, 396);
    const scale = Math.min(432 / tile.width, 324 / tile.height);
    c.drawImage(
      tile,
      x + (432 - tile.width * scale) / 2,
      y + (324 - tile.height * scale) / 2,
      tile.width * scale,
      tile.height * scale,
    );
    c.fillStyle = "#292040";
    c.font = '30px "Lilita One"';
    c.fillText(art.word, x + 14, y + 350, 400);
    c.font = '800 21px "Nunito Variable"';
    c.fillText(
      "by " + art.artist + "  •  " + art.up + " likes",
      x + 14,
      y + 379,
      400,
    );
  });
  const a = document.createElement("a");
  a.download = site.name + "-favorites.png";
  a.href = sheet.toDataURL();
  a.click();
  cue("complete");
}
export function Replay({ ops, name }: { ops: Op[]; name: string }) {
  const [n, N] = useState(0),
    [ink] = useState(() => new Ink());
  useEffect(() => {
    ink.reset();
    let last = 0,
      total = 0,
      index = 0;
    const times = ops.map((o) => {
      total += Math.min(250, Math.max(0, o.t - last));
      last = o.t;
      return total;
    });
    const start = performance.now(),
      speed = Math.max(1, total / 5500);
    let frame = 0;
    function play() {
      while (
        index < ops.length &&
        times[index] <= (performance.now() - start) * speed
      )
        ink.add(ops[index++]);
      if (index < ops.length) frame = requestAnimationFrame(play);
    }
    if (!n && matchMedia("(prefers-reduced-motion: reduce)").matches)
      ink.reset([...ops]);
    else play();
    return () => cancelAnimationFrame(frame);
  }, [n, ops, ink]);
  return (
    <div className="replay">
      <Board ink={ink} />
      <div className="row">
        <button
          onClick={() => {
            cue("play", 0.35);
            N(n + 1);
          }}
        >
          <RotateCcw />
          {site.canvas.replay}
        </button>
        <button
          onClick={() => {
            const final = new Ink(),
              canvas = document.createElement("canvas");
            canvas.width = 800;
            canvas.height = 600;
            final.connect(canvas);
            final.reset(ops);
            final.save(name);
          }}
        >
          <Download />
          {site.canvas.save}
        </button>
      </div>
    </div>
  );
}
