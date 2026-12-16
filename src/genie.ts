// Bend horizontal strips toward the actual support button, pulling the bottom edge in first.
async function animateGenie(
  card: HTMLElement,
  end: DOMRect,
  host: HTMLElement,
  opening: boolean,
) {
  const start = card.getBoundingClientRect();
  if (
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  const destX = end.left + end.width / 2,
    destY = end.top + end.height / 2;
  const strips = opening ? 14 : 22;
  const visible = Math.min(start.height, innerHeight - start.top);
  if (visible <= 0) return;
  const step = visible / strips;
  const smooth = (t: number) => {
    const v = Math.min(1, Math.max(t, 0));
    return v * v * (3 - 2 * v);
  };
  const layer = document.createElement("div");
  layer.className = "genieLayer";
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  const rows = Array.from({ length: strips }, (_, i) => {
    const row = document.createElement("div");
    const copy = card.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    copy.style.cssText =
      "width:" +
      start.width +
      "px;max-height:" +
      start.height +
      "px;transform:translateY(" +
      (-step * i - card.scrollTop) +
      "px)";
    row.style.cssText =
      "position:absolute;overflow:hidden;transform-origin:0 0;width:" +
      start.width +
      "px;height:" +
      (step + 0.65) +
      "px";
    row.append(copy);
    layer.append(row);
    return row;
  });
  host.append(layer);
  card.style.visibility = "hidden";
  if (!opening) host.classList.add("folding");
  const fromX = start.left + start.width / 2;
  const animations = rows.map((row, i) => {
    const frames = Array.from({ length: 41 }, (_, frame) => {
      const t = opening ? 1 - frame / 40 : frame / 40;
      const top = start.top + (destY - start.top) * smooth((t - 0.26) / 0.74);
      const bottom =
        start.top + visible + (destY - start.top - visible) * smooth(t / 0.62);
      const height = Math.max(1, bottom - top);
      const u = i / strips;
      const bend = (a: number) => smooth((t - 0.36 * (1 - a)) / 0.56);
      const k = bend(u),
        w = 1 - 0.96 * k;
      const x = fromX + (destX - fromX) * k - (start.width * w) / 2;
      const skew = ((destX - fromX) * (bend(u + 1 / strips) - k)) / step;
      return {
        transform:
          "matrix(" +
          [w, 0, skew, height / visible, x, top + u * height].join(",") +
          ")",
        opacity: 1 - smooth((t - 0.86) / 0.14),
      };
    });
    return row.animate(frames, { duration: 670, fill: "forwards" }).finished;
  });
  await Promise.allSettled(animations);
  layer.remove();
  card.style.visibility = "";
}
export async function minimize(card: HTMLElement, dock: HTMLElement) {
  if (
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  await animateGenie(
    card,
    dock.getBoundingClientRect(),
    card.closest("dialog")!,
    false,
  );
  dock.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], {
    duration: 270,
    easing: "ease-out",
  });
}

// Carry only the click position to the destination, including when it opens in another tab.
export function fromChaiButton(
  e: import("react").MouseEvent<HTMLAnchorElement>,
) {
  if (
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const link = e.currentTarget;
  const box = link.getBoundingClientRect();
  const x = Math.round((1000 * (box.left + box.width / 2)) / innerWidth);
  const y = Math.round((1000 * (box.top + box.height / 2)) / innerHeight);
  link.hash = "chai-" + x + "-" + y;
  setTimeout(() => {
    link.hash = "";
  }, 0);
}

export function expandSupport(page: HTMLElement) {
  const match = location.hash.match(/^#chai-(\d{1,4})-(\d{1,4})$/);
  if (!match) return;
  history.replaceState(history.state, "", location.pathname + location.search);
  const x = Math.min(1, Number(match[1]) / 1000) * innerWidth;
  const y = Math.min(1, Number(match[2]) / 1000) * innerHeight;
  const host = page.parentElement!;
  void animateGenie(page, new DOMRect(x, y, 0, 0), host, true).finally(() => {
    page.style.visibility = "";
  });
}
