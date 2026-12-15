import { useRef, useState, type PointerEvent, type MouseEvent } from "react";

// Drag across neighboring buttons. Commit the same sequence as individual
// taps on release, so canceling or changing direction costs nothing.
export function useTrail(
  prefix: string,
  canVisit: (path: number[], next: number) => boolean,
  act: (move: string, ...more: string[]) => void,
  transfer = false,
) {
  const [marked, mark] = useState<number[]>([]);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    path: number[];
    anchor?: number;
  } | null>(null);
  const moved = useRef(false);
  function clear() {
    pointer.current = null;
    mark([]);
  }
  function visit(e: PointerEvent<HTMLButtonElement>) {
    const stroke = pointer.current;
    if (!stroke || stroke.id !== e.pointerId) return;
    if (
      !moved.current &&
      Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) < 10
    )
      return;
    moved.current = true;
    const tile = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-move]");
    if (
      !tile ||
      !e.currentTarget.parentElement?.contains(tile) ||
      !tile.dataset.move?.startsWith(prefix)
    )
      return;
    const next = Number(tile.dataset.move.slice(prefix.length));
    const path = stroke.path;
    if (path.at(-1) === next) return;
    if (next === stroke.anchor) stroke.path = [];
    else if (transfer && next === path[0]) stroke.path = [next];
    else if (!transfer && path.at(-2) === next) stroke.path = path.slice(0, -1);
    else if (!path.includes(next) && canVisit(path, next))
      stroke.path = transfer ? [path[0], next] : [...path, next];
    mark(stroke.path);
  }
  function bind(i: number, anchor = false) {
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || !e.isPrimary) return;
        moved.current = false;
        if (!anchor && !canVisit([], i)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          anchor: anchor ? i : undefined,
          path: anchor ? [] : [i],
        };
      },
      onPointerMove: visit,
      onPointerCancel: clear,
      onLostPointerCapture: clear,
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        visit(e);
        const stroke = pointer.current;
        if (!stroke || stroke.id !== e.pointerId) return;
        const path = stroke.path;
        clear();
        if (!moved.current) return;
        const end = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>("[data-move]");
        if (
          path.length < (anchor ? 1 : 2) ||
          end?.dataset.move !== prefix + path.at(-1)
        )
          return;
        act(prefix + path[0], ...path.slice(1).map((id) => prefix + id));
      },
      onClick(e: MouseEvent<HTMLButtonElement>) {
        if (!anchor && (!e.detail || !moved.current)) act(prefix + i);
      },
    };
  }
  return { marked, bind };
}
