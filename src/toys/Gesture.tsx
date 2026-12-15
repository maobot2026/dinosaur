import { useLayoutEffect, useRef } from "react";
import { Hand } from "lucide-react";
import type { ToyName } from "./adventure";

// The first encounter shows the gesture, not a sequence of answers. Use
// real element positions so it also works on phones and rotated tablets.
export function Gesture({ game }: { game: ToyName }) {
  const cursor = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const hand = cursor.current!,
      area = hand.parentElement!;
    const first = (selector: string) =>
      area.querySelector<HTMLElement>(selector);
    let animation: Animation | undefined;
    function show() {
      const positions: Record<ToyName, [string, (string | number)?]> = {
        train: [".rr-engine", -0.13],
        dig: [".ct-rig", ".ct-cube.near"],
        jump: [".ct-spring", 0.15],
        bridge: [".ct-spare", ".ct-gap"],
        balance: first(".hb-common")
          ? [".hb-common"]
          : [".hb-pick", ".hb-empty-slot"],
        fruit: [".mz-leaf"],
        crane: [".hb-destination [data-demonstrate]"],
        water: [".hb-tank", ".hb-tank ~ .hb-tank"],
        time: [".mz-gap"],
        light: [".mz-focus"],
      };
      const [from, to] = positions[game];
      const start = first(from);
      if (!start) return;
      const a = area.getBoundingClientRect();
      const center = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return [r.x + r.width / 2 - a.x, r.y + r.height / 2 - a.y];
      };
      const [x, y] = center(start);
      const [tx, ty] =
        typeof to === "number"
          ? [x, y + to * a.height]
          : to
            ? center(first(to) ?? start)
            : [x, y];
      const pose = (px: number, py: number, s: number) =>
        `translate(${px}px,${py}px) scale(${s})`;
      animation?.cancel();
      animation = hand.animate(
        [
          { transform: pose(x + 14, y + 20, 1.05), opacity: 0, offset: 0 },
          { transform: pose(x, y, 1), opacity: 1, offset: 0.15 },
          { transform: pose(x, y, 0.82), opacity: 1, offset: 0.28 },
          {
            transform: pose(tx, ty, to ? 0.94 : 1.08),
            opacity: 1,
            offset: 0.64,
          },
          { transform: pose(tx + 12, ty + 14, 1.04), opacity: 0, offset: 0.79 },
          { transform: pose(tx, ty, 1), opacity: 0, offset: 1 },
        ],
        { delay: 460, duration: 1950, iterations: 2, easing: "ease-in-out" },
      );
    }
    const observer = new ResizeObserver(show);
    observer.observe(area);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, [game]);
  return (
    <span ref={cursor} aria-hidden className="toy-gesture">
      <Hand />
    </span>
  );
}
