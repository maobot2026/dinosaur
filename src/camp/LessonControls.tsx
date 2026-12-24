import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, Lightbulb, Settings, Undo2, Volume2 } from "lucide-react";
import { art } from "../catalog";

// This clock stops with settings, a hidden tab or an unmounted lesson. Callback
// changes (for example a saved preference) don't restart the transition.
export function useStepClock(
  name: string,
  ms: number,
  paused: boolean,
  callback: () => void,
) {
  const fn = useRef(callback);
  useLayoutEffect(() => {
    fn.current = callback;
  });
  const remaining = useRef(ms);
  useEffect(() => {
    remaining.current = ms;
  }, [name, ms]);
  useEffect(() => {
    if (paused || !ms) return;
    const start = performance.now(),
      timer = window.setTimeout(() => fn.current(), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - start),
      );
    };
  }, [name, ms, paused]);
}
// Move the same row into its smaller position when the keypad slides in.
export function useDeckMotion(layout: string) {
  const ref = useRef<HTMLElement>(null);
  const sizes = useRef(
    new Map<Element, { x: number; y: number; width: number; height: number }>(),
  );
  useLayoutEffect(() => {
    const nodes =
      ref.current!.querySelectorAll<HTMLElement>(".rt-sum,.rt-math");
    for (const node of nodes) {
      const before = sizes.current.get(node);
      const now = {
        x: node.offsetLeft + node.offsetWidth / 2,
        y: node.offsetTop + node.offsetHeight / 2,
        width: node.offsetWidth,
        height: node.offsetHeight,
      };
      sizes.current.set(node, now);
      if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches)
        continue;
      const scale = node.classList.contains("rt-sum")
        ? before.width / now.width
        : 1;
      node.animate(
        [
          {
            transform: `translate(${before.x - now.x}px,${before.y - now.y}px) scale(${scale})`,
          },
          { transform: "none" },
        ],
        { duration: 450, easing: "cubic-bezier(.2,.76,.22,1)" },
      );
    }
    const reset = () => sizes.current.clear();
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, [layout]);
  return ref;
}

type HeaderProps = {
  title: string;
  subtitle: ReactNode;
  words: string;
  replay: boolean;
  done: boolean;
  canUndo: boolean;
  frozen: boolean;
  voice: boolean;
  quiet: boolean;
  stopReplay: () => void;
  back: () => void;
  undo: () => void;
  hint: () => void;
  settings: () => void;
  narrate: () => void;
};
export function LessonHeader({
  title,
  subtitle,
  words,
  replay,
  done,
  canUndo,
  frozen,
  voice,
  quiet,
  stopReplay,
  back,
  undo,
  hint,
  settings,
  narrate,
}: HeaderProps) {
  return (
    <>
      <header className="rt-header">
        <button aria-label="回训练营" onClick={back}>
          <ChevronLeft />
        </button>
        <div className="rt-heading">
          <b>{title}</b>
          <small>{subtitle}</small>
        </div>
        <div className="rt-actions">
          {replay ? (
            <button onClick={stopReplay}>结束回放</button>
          ) : (
            !done && (
              <>
                <button
                  aria-label="退一步"
                  disabled={!canUndo || frozen}
                  onClick={undo}
                >
                  <Undo2 />
                </button>
                <button
                  className="rt-help"
                  aria-label="爸爸提示"
                  onClick={hint}
                  disabled={frozen}
                >
                  <Lightbulb />
                  提示
                </button>
              </>
            )
          )}
          <button aria-label="设置" onClick={settings}>
            <Settings />
          </button>
        </div>
      </header>
      <div className="rt-coach">
        <img src={art("dino0")} alt="" />
        <div className="rt-bubble" role="status">
          <span key={words}>{words}</span>
          {voice && (
            <button aria-label="重听训练题" disabled={quiet} onClick={narrate}>
              <Volume2 />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
export function AnswerKeys({
  frozen,
  input,
}: {
  frozen: boolean;
  input: (digit: string) => void;
}) {
  return (
    <div className="rt-keys">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
        <button
          data-key={n}
          key={n}
          disabled={frozen}
          onClick={() => input(String(n))}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
