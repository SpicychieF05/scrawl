import { cue } from "./audio";
import { useRef } from "react";
import { ChevronDown, Check } from "lucide-react";
export function Choice({
  label,
  items,
  index,
  change,
}: {
  label: string;
  items: string[];
  index: number;
  change: (n: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  function close(selected = false) {
    if (!selected) cue("collapse", 0.3);
    const d = ref.current!;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("calm")
    )
      return d.close();
    d.animate([{ opacity: 1 }, { opacity: 0, translate: "0 8px" }], {
      duration: 115,
    }).onfinish = () => d.close();
  }
  return (
    <span className="choice">
      <button
        type="button"
        aria-label={label + " · " + items[index]}
        aria-haspopup="dialog"
        onClick={(e) => {
          const d = ref.current!,
            b = e.currentTarget.getBoundingClientRect();
          d.showModal();
          cue("expand", 0.3);
          d.style.left =
            Math.max(
              8,
              Math.min(innerWidth - d.offsetWidth - 8, b.right - d.offsetWidth),
            ) + "px";
          d.style.top =
            (b.bottom + d.offsetHeight + 12 < innerHeight
              ? b.bottom + 7
              : Math.max(8, b.top - d.offsetHeight - 7)) + "px";
          d.querySelector<HTMLButtonElement>("[aria-pressed=true]")?.focus();
        }}
      >
        {items[index]}
        <ChevronDown />
      </button>
      <dialog
        ref={ref}
        onCancel={(e) => {
          e.stopPropagation();
          cue("collapse", 0.3);
        }}
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onKeyDown={(e) => {
          const buttons = Array.from(
            e.currentTarget.querySelectorAll("button"),
          );
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            buttons[
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? buttons.length - 1
                  : (buttons.indexOf(
                      document.activeElement as HTMLButtonElement,
                    ) +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      buttons.length) %
                    buttons.length
            ].focus();
          }
        }}
      >
        <strong>{label}</strong>
        {items.map((item, i) => (
          <button
            type="button"
            key={item}
            aria-pressed={i === index}
            onClick={() => {
              cue("select");
              change(i);
              close(true);
            }}
          >
            {item}
            {i === index && <Check />}
          </button>
        ))}
      </dialog>
    </span>
  );
}
