import { site } from "../site";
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
  const [left, setLeft] = useState(site.firstGame.closeDelaySeconds);
  const closing = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector("h2")?.focus({ preventScroll: true });
    localStorage.setItem("scrawl.firstGamePrompt", "seen");
    const unlock = performance.now() + 1000 * site.firstGame.closeDelaySeconds;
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
          aria-label={
            left
              ? site.firstGame.closeIn + " " + left + " seconds"
              : site.common.close
          }
          onClick={dismiss}
        >
          <X size={18} />
          {left ? site.firstGame.closeIn + " " + left + "s" : site.common.close}
        </button>
        <ChaiArt level={3} />
        <h2 tabIndex={-1} id="firstTitle">
          {site.firstGame.title}
        </h2>
        <p>{site.firstGame.message}</p>
        <a
          className="payApp yellow"
          href={site.routes.support}
          onClick={fromChaiButton}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src={chai} width="25" alt="" />
          {site.support.button}
        </a>
        <small>{site.firstGame.footer}</small>
      </div>
    </dialog>
  );
}
