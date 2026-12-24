import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Pointer } from "lucide-react";
import { art } from "../catalog";
import type { Work } from "./course";
import type { Station } from "./train";
import { sum, type Pair } from "./math";

const colors = ["#037ba7", "#7951ba", "#098366", "#b54072", "#3061bc"];
const tint = (i: number, single = false) =>
  ({
    "--paint": single ? "#c1510d" : colors[i % colors.length],
  }) as CSSProperties;
function Finger() {
  return (
    <span className="rt-finger" aria-hidden>
      <Pointer />
    </span>
  );
}

// Fly the real stones from their numbered tickets into the ten-frame. Positions
// are measured in the current orientation. Empty seats never move during a fill.
function Stone({
  ticket,
  second,
  delay,
  fly,
  returning,
}: {
  ticket: number;
  second: boolean;
  delay: number;
  fly: boolean;
  returning: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !fly || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const src = el
      .closest(".rt")
      ?.querySelector<HTMLElement>(`[data-piece="${ticket}"]`);
    if (!src) return;
    const start = src.getBoundingClientRect(),
      end = el.getBoundingClientRect();
    const x = start.left + start.width / 2 - end.left - end.width / 2;
    const y = start.top + start.height / 2 - end.top - end.height / 2;
    const motion = el.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(.6) rotate(-40deg)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.12 },
        {
          transform: `translate(${x * 0.55}px,${y * 0.22 - 30}px) scale(1.25) rotate(32deg)`,
          offset: 0.52,
        },
        { transform: "translateY(3px) scale(.88)", offset: 0.9 },
        { transform: "translateY(0) scale(1)" },
      ],
      {
        duration: returning ? 310 : 485,
        delay: returning ? delay * 0.45 : delay,
        direction: returning ? "reverse" : "normal",
        easing: "ease-out",
        fill: returning ? "both" : "backwards",
      },
    );
    return () => motion.cancel();
  }, [returning]);
  return <span className={"rt-gem" + (second ? " second" : "")} ref={ref} />;
}

function TenFrame({
  w,
  ids,
  open,
  returning,
}: {
  w: Work;
  ids: number[];
  open: boolean;
  returning: boolean;
}) {
  const [a, b] = ids.map((i) => w.q.nums[i]);
  const aUnits = (a || 0) % 10;
  const packed = Math.floor((a || 0) / 10) + Math.floor((b || 0) / 10);
  const full = aUnits + ((b || 0) % 10);
  const bothAtOnce = useRef(ids.length === 2);
  return (
    <div className="rt-frame" aria-hidden={!open}>
      {open && packed > 0 && (
        <div className="rt-tens">
          {Array.from({ length: packed }, (_, i) => (
            <b key={i}>10</b>
          ))}
          {full === 10 && <b className="rt-new-ten">10</b>}
        </div>
      )}
      {Array.from({ length: 10 }, (_, i) => {
        const second = i >= aUnits;
        return (
          <div className="rt-seat" key={i}>
            {i < full && (
              <Stone
                ticket={ids[Number(second)]}
                second={second}
                fly={open}
                returning={returning}
                key={ids[Number(second)]}
                delay={(second && !bothAtOnce.current ? i - aUnits : i) * 45}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
function Engine() {
  return (
    <div className="rt-engine" aria-hidden>
      <div className="rt-puffs">
        <i />
        <i />
        <i />
      </div>
      <img src={art("train")} alt="" />
      <div className="rt-cab">
        <img src={art("dino0")} alt="" />
      </div>
      <div className="rt-drive">
        <i />
        <i />
        <i />
        <b />
      </div>
    </div>
  );
}
export function TrainScene({
  w,
  b,
  disabled,
  count,
  leaving,
  replay,
  returning,
}: {
  w: Work;
  b: Station;
  disabled: boolean;
  count: (i: number) => void;
  leaving: boolean;
  replay: boolean;
  returning: boolean;
}) {
  const previousCount = useRef(w.pairs.length + (w.train?.loose.length ?? 0));
  const open = ["pick", "fill", "join", "loose", "load"].includes(b.step);
  const groups: number[][] = [...w.pairs, ...b.loose.map((i) => [i])];
  const closed = groups.length;
  const incoming = closed > previousCount.current;
  useLayoutEffect(() => {
    previousCount.current = closed;
  }, [closed]);
  if (open) groups.push(w.selected);
  const calling = b.step === "count" || (b.step === "tens" && w.help > 0);
  const first = b.cars.findIndex((_, i) => !b.counted.includes(i));
  return (
    <>
      <div className="rt-yard" data-ready={!open}>
        <div
          className={"rt-train" + (leaving ? " leaving" : "")}
          style={
            {
              "--cars": Math.max(1, closed),
              "--room": open ? "var(--loader)" : "0px",
            } as CSSProperties
          }
        >
          <Engine />
          {groups.map((ids, i) => {
            const active = open && i === closed,
              loose = i >= w.pairs.length && (!active || !b.pair);
            const full = !active || b.step === "join";
            const loaded = sum(ids.map((n) => w.q.nums[n]));
            const counted = b.counted.includes(i);
            const tappable =
              !loose && calling && !counted && !disabled && !replay;
            return (
              <div
                key={i}
                style={tint(i, loose)}
                className={[
                  "rt-car",
                  active ? "open" : "closed",
                  active && incoming ? "arriving" : "",
                  loose ? "loose" : "",
                  counted ? "counted" : "",
                  full ? "full" : "",
                ].join(" ")}
                data-car={i}
              >
                <div className="rt-coupler" />
                <div className="rt-body">
                  <TenFrame
                    w={w}
                    ids={ids}
                    open={active}
                    returning={active && returning}
                  />
                  <button
                    className="rt-label"
                    aria-label={`第${i + 1}节，${loaded} 颗`}
                    disabled={!tappable}
                    onClick={() => count(i)}
                  >
                    <b>{loaded}</b>
                    {counted && <Check />}
                  </button>
                  {active && b.step === "join" && (
                    <div className="rt-spark">
                      {Array.from({ length: 8 }, (_, j) => (
                        <i
                          key={j}
                          style={{ "--angle": j * 45 + "deg" } as CSSProperties}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <i className="rt-wheel" />
                <i className="rt-wheel" />
                {b.step === "count" && i === first && !replay && <Finger />}
              </div>
            );
          })}
        </div>
      </div>
      <div className="rt-track" aria-hidden>
        <i />
      </div>
    </>
  );
}

// Keep an ink trail on the original sum, like drawing on the printed sheet.
// Each arc connects the actual ticket centers, including across two short rows.
function Lines({ pairs }: { pairs: Pair[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number; h: number }[]>(
    [],
  );
  useLayoutEffect(() => {
    const root = svg.current!.parentElement!;
    function measure() {
      setCoords(
        Array.from(
          root.querySelectorAll<HTMLElement>("[data-piece]"),
          (el) => ({
            x: el.offsetLeft + el.offsetWidth / 2,
            y: el.offsetTop,
            h: el.offsetHeight,
          }),
        ),
      );
    }
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    root.querySelectorAll("[data-piece]").forEach((el) => ro.observe(el));
    measure();
    return () => ro.disconnect();
  }, []);
  return (
    <svg ref={svg} className="rt-lines" aria-hidden>
      {pairs.map(([a, b], i) => {
        const u = coords[a],
          v = coords[b];
        if (!u || !v) return null;
        const rise = Math.max(
          10,
          Math.min(u.h * 0.36, Math.abs(u.x - v.x) * 0.086),
        );
        const lift = Math.min(u.h * 0.45, rise + i * Math.min(2, u.h * 0.025));
        const start = u.y < v.y ? u : v,
          end = u.y < v.y ? v : u;
        const d =
          u.y === v.y
            ? `M ${u.x} ${u.y} Q ${(u.x + v.x) / 2} ${u.y - 2 * lift} ${v.x} ${v.y}`
            : `M ${start.x} ${start.y + start.h} C ${start.x} ${end.y + 2} ${end.x} ${start.y + start.h - 2} ${end.x} ${end.y}`;
        return (
          <path
            key={a + "-" + b}
            d={d}
            fill="none"
            stroke={colors[i % colors.length]}
            pathLength="1"
          />
        );
      })}
    </svg>
  );
}
type TicketProps = {
  w: Work;
  b: Pick<Station, "remaining" | "pair"> & { loose?: number[] };
  glow: number[];
  mistake?: number;
  locked: boolean;
  pick: (i: number, j?: number) => void;
};
export function Tickets({ w, b, glow, mistake, locked, pick }: TicketProps) {
  const [over, mark] = useState(-1);
  const drag = useRef<number | undefined>(undefined);
  const moved = useRef(false);
  const pairs =
    w.selected.length === 2 ? [...w.pairs, w.selected as Pair] : w.pairs;
  const n = w.q.nums.length;
  const factory = w.q.kind === "factory";
  function hit(x: number, y: number) {
    const node = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-piece]");
    return node ? Number(node.dataset.piece) : -1;
  }
  return (
    <div
      className="rt-sum"
      data-long={n > 5}
      style={{ "--n": n, "--cols": Math.ceil(n / 2) } as CSSProperties}
      aria-label="原来的加法算式"
    >
      <Lines pairs={pairs} />
      {w.q.nums.map((v, i) => {
        const group = pairs.findIndex((p) => p.includes(i)),
          picked = w.selected.includes(i);
        const loose = b.loose?.includes(i) ?? false;
        const used = !b.remaining.includes(i);
        const focus = glow.includes(i) && !used;
        const style = tint(
          group >= 0 ? group : w.pairs.length,
          loose || (!b.pair && !used),
        );
        return (
          <button
            type="button"
            key={i}
            style={style}
            disabled={used || locked}
            aria-label={`第${i + 1}个数，${v}${used ? (factory ? "，已拼好" : "，已上车") : ""}`}
            aria-pressed={picked}
            data-piece={i}
            className={[
              "rt-ticket",
              picked ? "picked" : "",
              used ? "used" : "",
              focus ? "focus" : "",
              i === mistake ? "miss" : "",
              over === i ? "over" : "",
            ].join(" ")}
            onPointerDown={(e) => {
              moved.current = false;
              if (!e.isPrimary) return;
              drag.current = i;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current === i) {
                const j = hit(e.clientX, e.clientY);
                mark(j !== i ? j : -1);
              }
            }}
            onPointerCancel={() => {
              mark(-1);
              drag.current = undefined;
            }}
            onPointerUp={(e) => {
              if (drag.current !== i) return;
              drag.current = undefined;
              mark(-1);
              const j = hit(e.clientX, e.clientY);
              if (j !== i) {
                moved.current = true;
                if (j >= 0 && b.remaining.includes(j)) pick(i, j);
              }
            }}
            onClick={(e) => {
              if (!e.detail || !moved.current) pick(i);
            }}
          >
            <span className="rt-number">
              {factory ? (
                <span>
                  <b>{Math.floor(v / 10)}</b>
                  <em>{v % 10}</em>
                </span>
              ) : (
                v
              )}
            </span>
            {used && <Check className="rt-tick" />}
            {focus && glow[0] === i && <Finger />}
          </button>
        );
      })}
    </div>
  );
}
