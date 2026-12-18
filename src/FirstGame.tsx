import { cue } from "./audio";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import chai from "./kullad.svg";
import { X } from "lucide-react";
import { ChaiArt } from "./ChaiArt";

import { minimize, fromChaiButton } from "./genie";
export function FirstGame({
  dock,
  done,
}: {
  dock: RefObject<HTMLAnchorElement | null>;
  done: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(5);
  const closing = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector("h2")?.focus({ preventScroll: true });
    localStorage.setItem("scrawl.firstGamePrompt", "seen");
    const unlock = performance.now() + 5000;
    const id = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((unlock - performance.now()) / 1000),
      );
      setLeft(remaining);
      if (!remaining) clearInterval(id);
    }, 50);
    return () => {
      clearInterval(id);
      el.close();
    };
  }, []);
  async function dismiss() {
    if (left || closing.current) return;
    closing.current = true;
    cue("collapse", 0.32);
    try {
      if (card.current && dock.current)
        await minimize(card.current, dock.current);
    } finally {
      dialog.current?.close();
      done();
      dock.current?.focus({ preventScroll: true });
    }
  }
  return (
    <dialog
      className="firstGame"
      ref={dialog}
      aria-labelledby="firstTitle"
      onCancel={(e) => {
        e.preventDefault();
        void dismiss();
      }}
    >
      <div ref={card} className="paper firstCard">
        <button
          className="dismissGame"
          disabled={left > 0}
          aria-label={left ? "Close in " + left + " seconds" : "Close"}
          onClick={dismiss}
        >
          <X size={18} />
          {left ? "Close in " + left + "s" : "Close"}
        </button>
        <ChaiArt level={3} />
        <h2 tabIndex={-1} id="firstTitle">
          Enjoyed your first game?
        </h2>
        <p>
          I’m Chirantan, the developer behind Scrawl. If a doodle made you
          laugh, you can buy me a chai to help me improve the game and make more
          like it.
        </p>
        <a
          className="payApp yellow"
          href="/support"
          onClick={fromChaiButton}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src={chai} width="25" alt="" />
          Ek chai ho jaye?
        </a>
        <small>Scrawl is free to play. Chai is optional.</small>
      </div>
    </dialog>
  );
}
