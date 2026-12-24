import { useLayoutEffect, useRef, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FoldHorizontal,
  Hand,
  PackageCheck,
  Cog,
} from "lucide-react";
import type { Work } from "./course";
import { layout, type Bench, tens } from "./factory";

type Props = {
  w: Work;
  b: Bench;
  count: number;
  paused: boolean;
  frozen: boolean;
  returning?: number;
  warn: boolean;
  act: () => void;
};
type Box = { x: number; y: number; width: number; height: number };
// Keep one DOM object per physical piece. Measurements are local to the press,
// so rotating a tablet doesn't send blocks back to their starting tickets.
function useBlocks(paused: boolean, returning?: number) {
  const machine = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<HTMLElement, Box>());
  const first = useRef(true);
  const prevScale = useRef(0);
  useLayoutEffect(() => {
    const root = machine.current!;
    const animations = root.getAnimations({ subtree: true });
    for (const animation of animations) {
      if (animation.id !== "brick") continue;
      if (paused) animation.pause();
      else if (animation.playState === "paused") animation.play();
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const before = previous.current;
    const boxes = new Map<HTMLElement, Box>();
    const bounds = root.getBoundingClientRect();
    const scale = bounds.width / 72;
    for (const el of root.querySelectorAll<HTMLElement>("[data-brick]")) {
      const now = {
        x: el.offsetLeft,
        y: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      };
      boxes.set(el, now);
      if (first.current || reduced || prevScale.current !== scale) continue;
      const reverse = returning === Number(el.dataset.brick);
      if (reverse && el.getAnimations().some((a) => a.id === "brick")) continue;
      const old = reverse ? undefined : before.get(el);
      if (
        old &&
        old.x === now.x &&
        old.y === now.y &&
        old.width === now.width &&
        old.height === now.height
      )
        continue;
      const ticket = root
        .closest(".bf")!
        .querySelector<HTMLElement>(
          `[data-piece="${el.dataset.brick}"] ${el.dataset.unit ? "em" : "b"}`,
        )!;
      const start = ticket.getBoundingClientRect();
      const dx = old
        ? old.x - now.x + (old.width - now.width) / 2
        : start.left + start.width / 2 - bounds.left - now.x - now.width / 2;
      const dy = old
        ? old.y - now.y + (old.height - now.height) / 2
        : start.top + start.height / 2 - bounds.top - now.y - now.height / 2;
      const unit = Number(el.dataset.unit);
      const delay = !old
        ? Number(el.dataset.delay)
        : el.dataset.merge
          ? unit * 46
          : Number(el.dataset.row) * 39;
      const sx = old ? old.width / now.width : el.dataset.unit ? 0.46 : 0.14;
      const sy = old ? old.height / now.height : 0.55;
      el.animate(
        [
          {
            transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`,
            opacity: old ? 1 : 0,
          },
          { opacity: 1, offset: 0.13 },
          {
            transform: `translate(${dx * 0.54}px,${dy * 0.45 - scale * (old ? 5 : 3)}px) scale(${(1 + sx) / 2},${(1 + sy) / 2})`,
            offset: 0.48,
          },
          { transform: "translateY(1.5px) scale(1.03,.94)", offset: 0.91 },
          { transform: "none" },
        ],
        {
          id: "brick",
          delay: reverse ? delay * 0.32 : delay,
          duration: reverse ? 420 : old ? 710 : 520,
          direction: reverse ? "reverse" : "normal",
          fill: reverse ? "both" : "backwards",
          easing: "cubic-bezier(.28,.65,.28,1)",
        },
      );
    }
    first.current = false;
    prevScale.current = scale;
    previous.current = boxes;
  });
  return machine;
}
const slots = Array.from({ length: 10 }, (_, i) => i);
const center = (i: number) => ({
  left: 25.72 + (i % 5) * 4.2,
  top: 5.95 + Math.floor(i / 5) * 4.32,
});
const box = (
  left: number,
  top: number,
  width: number,
  height: number,
): CSSProperties => ({
  left: left + "em",
  top: top + "em",
  width: width + "em",
  height: height + "em",
});

export function BlockPress({
  w,
  b,
  count,
  paused,
  frozen,
  act,
  warn,
  returning,
}: Props) {
  const { q, pairs, selected } = w;
  const { rods, rows, targets } = layout(w, b);
  const root = useBlocks(paused, returning);
  const { step, joined, packed, active, goal, counted } = b;
  const left = !pairs.length;
  const joining = step === "join",
    packing = step === "pack";
  const ready = joining || packing || joined || step === "total";
  const showCount = count > 0 || counted;
  const counter = count || goal;
  const prefix = b.packed && b.goal >= 100;
  const labels = [0, 1].map((side) => {
    if (packed)
      return targets[side]
        ? targets[side] === 10
          ? "1 板 ＝ 100"
          : prefix
            ? targets[side] + " 根 ＝ " + targets[side] * 10
            : targets[side] + " 根"
        : "拼好啦";
    if (pairs[side]) return pairs[side].map((id) => q.nums[id]).join(" ＋ ");
    if (side !== pairs.length || !selected.length)
      return side === 0 ? "第一组" : "第二组";
    if (joined) return `${rows[side]} 根`;
    return selected.map((i) => tens(q.nums[i])).join(" ＋ ") + " 根";
  });
  const action = joining ? "拼成一根" : packing ? "合起来" : "数一数";
  return (
    <div className="bf-floor">
      <div className="bf-belt">
        <div />
      </div>
      <div className="bf-machine" ref={root} aria-label="积木拼装机">
        <div className="bf-light">
          <i />
        </div>
        <div className="bf-metal">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} />
          ))}
        </div>
        {[0, 1].map((side) => {
          const activeSide = !packed && side === pairs.length;
          const stamp = b.totals[side];
          const full =
            targets[side] === 10 && (packed || pairs[side] || counted);
          return (
            <div
              key={side}
              className={
                "bf-bin " +
                (side ? "right " : "left ") +
                (activeSide ? "current " : "") +
                (full ? "board" : "")
              }
              data-bin={side}
            >
              <strong key={labels[side]}>{labels[side]}</strong>
              <div className="bf-well">{!rows[side] && !packed && <Cog />}</div>
              {stamp && !packed && <b className="bf-stamp">{stamp}</b>}
              {packed && !!targets[side] && (
                <div
                  className={"bf-wrap" + (targets[side] === 10 ? " plate" : "")}
                  style={{ height: targets[side] * 1.8 + "em" }}
                  aria-hidden
                />
              )}
            </div>
          );
        })}
        <div className="bf-middle">
          <strong key={packed ? "total" : joined ? "joined" : "ones"}>
            {packed
              ? "合起来"
              : packing
                ? "两组拼好"
                : joined
                  ? "整十"
                  : "个位凑十"}
          </strong>
          <div className="bf-window" />
          {slots.map((i) => {
            const { left, top } = center(i);
            return (
              <i
                key={i}
                className="bf-slot"
                style={box(left, top, 3.76, 3.87)}
              />
            );
          })}
          {(joined || packing || packed) && (
            <div
              className={"bf-display " + (joined ? "slide" : "")}
              key={step === "pack" ? "pack" : packed ? "total" : "rods"}
            >
              {w.done ? (
                <b>{goal}</b>
              ) : showCount ? (
                <b key={counter}>{counter}</b>
              ) : packed ? (
                <span>
                  {prefix ? (
                    <>1 板{goal > 100 && <>＋{goal / 10 - 10} 根</>}</>
                  ) : (
                    <>{goal / 10} 根</>
                  )}
                </span>
              ) : packing ? (
                <span>{b.totals.join("＋")}</span>
              ) : (
                <span>
                  {tens(q.nums[active![0]])}＋{tens(q.nums[active![1]])}
                  <em>＋1</em>
                  <small>根</small>
                </span>
              )}
            </div>
          )}
          {ready && !count ? (
            <button
              className={"bf-action " + (b.pad ? "secondary" : "")}
              disabled={frozen}
              onClick={act}
              aria-label={action}
              key={action}
            >
              {joining ? (
                left ? (
                  <ArrowLeft />
                ) : (
                  <ArrowRight />
                )
              ) : packing ? (
                <FoldHorizontal />
              ) : (
                <Hand />
              )}
              {action}
            </button>
          ) : (
            <div className="bf-legend">
              {w.done ? (
                <>
                  <PackageCheck /> 出货就绪
                </>
              ) : count ? (
                "十个十个数"
              ) : step === "fill" ? (
                <>
                  还差 <b>{b.guided ? b.gap : "?"}</b> 块
                </>
              ) : (
                <>1 根 ＝ 10 块</>
              )}
            </div>
          )}
        </div>
        {rods.map(({ key, side, group, row, ticket, delay, unit, order }) => {
          const cube = unit !== undefined,
            loose = cube && group === pairs.length && !joined;
          const h = 18 / Math.max(10, targets[side] || 0);
          const cell = loose ? center(unit) : null;
          const style = cell
            ? box(cell.left + 0.08, cell.top + 0.08, 3.61, 3.71)
            : box(
                (side ? 50.95 : 3.05) + (unit ?? 0) * 1.8,
                24.23 - (row + 1) * h,
                cube ? 1.8 : 18,
                h,
              );
          const index = packed ? order : row;
          const lit =
            count > 0 &&
            (packed || group === pairs.length) &&
            (packed && count === 100 ? index < 10 : index === count / 10 - 1);
          return (
            <div
              key={key}
              style={style}
              data-brick={ticket}
              data-unit={unit}
              data-row={row}
              data-merge={cube && !loose && !packed ? "yes" : undefined}
              data-delay={delay}
              aria-hidden
              className={[
                "bf-piece",
                cube ? "gold" : "teal",
                loose ? "loose" : "",
                lit ? "lit" : "",
                warn && cube && group === pairs.length ? "warn" : "",
                cube && ticket === (pairs[group] ?? selected)[1] ? "amber" : "",
              ].join(" ")}
            >
              {(cube ? [0] : slots).map((i) => (
                <i key={i} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
