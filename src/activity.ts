import { palette, type Op } from "./shared";
const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!;
const original = link.getAttribute("href")!;
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 32;
const c = canvas.getContext("2d")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let last = 0,
  timer = 0,
  frame = 0,
  ink = "";
function paint() {
  if (
    performance.now() - last >= 495 ||
    reduced.matches ||
    document.documentElement.classList.contains("calm")
  ) {
    link.href = original;
    timer = frame = 0;
    return;
  }
  const x = 2 + (frame % 10) * 2;
  c.clearRect(0, 0, 32, 32);
  c.lineJoin = c.lineCap = "round";
  c.beginPath();
  c.moveTo(1, 28);
  c.lineTo(x, 28);
  for (const [color, width] of [
    ["white", 6],
    ["#292040", 5],
    [ink, 3],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  c.save();
  c.translate(x, 28);
  c.rotate(0.25 + Math.sin(frame * 1.4) * 0.07);
  c.strokeStyle = "#292040";
  c.lineWidth = 1.8;
  for (const [path, color] of [
    ["M0 0L-5 -8V-26Q-5 -28 -3 -28H3Q5 -28 5 -26V-8Z", "#ffd449"],
    ["M-5 -21V-26Q-5 -28 -3 -28H3Q5 -28 5 -26V-21Z", "#ff7995"],
    ["M0 0L-5 -8H5Z", "#fff0bd"],
  ]) {
    const shape = new Path2D(path);
    c.fillStyle = color;
    c.fill(shape);
    c.stroke(shape);
  }
  c.restore();
  link.href = canvas.toDataURL();
  frame++;
  timer = window.setTimeout(paint, 105);
}
export function drawing(op: Pick<Op, "tool" | "color">) {
  if (
    !["pen", "pencil", "paintball", "brush", "mirror"].includes(op.tool) ||
    reduced.matches ||
    document.documentElement.classList.contains("calm")
  )
    return;
  ink = typeof op.color === "number" ? palette[op.color] : op.color;
  last = performance.now();
  if (!timer) paint();
}
