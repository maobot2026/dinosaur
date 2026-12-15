import {
  ArrowDown,
  ArrowLeftRight,
  ChevronDown,
  Check,
  Droplet,
  Droplets,
  PackageOpen,
  PackageCheck,
  Sparkles,
  LifeBuoy,
  Anchor,
} from "lucide-react";
import { toySound } from "../sound";
import {
  useRef,
  useState,
  useLayoutEffect,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { art } from "../catalog";
import { defineToy, type ToyProps } from "./types";
import {
  balancePlay,
  cranePlay,
  waterPlay,
  total,
  type Load,
} from "./HarborRules";
import { landFrom, animateScene } from "./transfer";
import { useTrail } from "./useTrail";
import "./harbor.css";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const guide = (on: boolean) => (on ? " hb-guide" : "");
type SceneProps<
  F extends typeof balancePlay | typeof cranePlay | typeof waterPlay,
> = ToyProps<ReturnType<F>>;

function Crystal({
  number,
  tone = 0,
  gold = false,
}: {
  number: number;
  tone?: number;
  gold?: boolean;
}) {
  return (
    <span
      className={"hb-crystal" + (gold ? " hb-gold" : "")}
      style={vars({ "--hue": tone + "deg" })}
    >
      <img src={art("diamond")} alt="" />
      <strong>{number}</strong>
    </span>
  );
}

// Drag and tap lead to the same move. A canceled gesture never commits a move.
function GemChoice({
  value,
  id,
  used,
  guideOn,
  act,
  side,
}: {
  value: number;
  id: number;
  used: boolean;
  guideOn: boolean;
  act: (move: string, origin?: DOMRect) => void;
  side: number;
}) {
  const start = useRef<{ x: number; y: number; dragged: boolean } | undefined>(
    undefined,
  );
  function clear(node: HTMLButtonElement) {
    node.style.removeProperty("transform");
    node.style.removeProperty("z-index");
  }
  const move = "gem" + id;
  return (
    <button
      type="button"
      data-move={move}
      aria-label={(used ? "取回" : "放上") + value + "点水晶"}
      aria-pressed={used}
      className={"hb-pick" + (used ? " hb-used" : "") + guide(guideOn)}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, dragged: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const x = e.clientX - s.x,
          y = e.clientY - s.y;
        if (Math.abs(x) + Math.abs(y) > 10) s.dragged = true;
        if (s.dragged) {
          e.currentTarget.style.transform = `translate(${x}px,${y}px)`;
          e.currentTarget.style.zIndex = "5";
        }
      }}
      onPointerCancel={(e) => {
        start.current = undefined;
        clear(e.currentTarget);
      }}
      onPointerUp={(e) => {
        const origin = e.currentTarget.getBoundingClientRect();
        clear(e.currentTarget);
        if (!start.current?.dragged) return;
        const root = e.currentTarget
          .closest(".hb-scale")!
          .getBoundingClientRect();
        if (
          e.clientY > root.top &&
          e.clientY < root.top + root.height * 0.78 &&
          Math.abs(
            e.clientX - root.left - root.width * (side === 0 ? 0.2 : 0.8),
          ) <
            root.width * 0.24
        )
          act(move, origin);
      }}
      onClick={(e) => {
        if (!e.detail || !start.current?.dragged) act(move);
      }}
    >
      <Crystal number={value} tone={[0, 108, -40, 151][id]} />
      {used && (
        <span className="hb-tick">
          <Check />
        </span>
      )}
    </button>
  );
}

function BalanceScene({
  board: b,
  moves,
  act,
  buddy,
  help,
  reduced,
}: SceneProps<typeof balancePlay>) {
  const scale = useRef<HTMLDivElement>(null);
  const transferred = useRef<{ from: DOMRect; to: string } | undefined>(
    undefined,
  );
  function placeGem(op: string, origin?: DOMRect) {
    const n = Number(op.at(-1));
    const rack = '[data-move="' + op + '"]',
      tray = '[data-gem="' + n + '"]';
    const used = b.selected.includes(n);
    const from =
      origin ??
      scale.current?.querySelector(used ? tray : rack)?.getBoundingClientRect();
    if (from && !reduced)
      transferred.current = { from, to: used ? rack : tray };
    act(op);
  }
  useLayoutEffect(() => {
    const flight = transferred.current;
    if (!flight) return;
    transferred.current = undefined;
    const slot = scale.current?.querySelector<HTMLElement>(flight.to);
    if (slot) landFrom(slot, flight.from);
  }, [moves]);
  const tilt = Math.max(-1, Math.min(1, (b.right - b.left) / 6));
  const angle = tilt * 10;
  const pair = !b.removed;
  return (
    <div
      ref={scale}
      className={
        "hb-scene hb-scale" +
        (reduced ? " hb-still" : "") +
        (b.solved ? " hb-success" : "")
      }
      style={vars({ "--slope": angle + "deg", "--tip": tilt })}
    >
      <div className="hb-plinth">
        <div />
        <img src={art("dino" + buddy)} alt="" />
      </div>
      <div className="hb-shaft"></div>
      <div className="hb-post" />
      <div className="hb-dial">
        <i />
        <b>{b.solved ? "=" : b.left < b.right ? "<" : ">"}</b>
      </div>
      {[0, 1].map((i) => {
        const build = i === b.side;
        const count = i === 0 ? b.left : b.right;
        return (
          <div
            key={i}
            className="hb-pan"
            style={vars({
              left: i === 0 ? "20%" : "80%",
              "--dir": i === 0 ? -1 : 1,
            })}
          >
            <span className="hb-bolt" />
            <div className="hb-strings" />
            <div className="hb-tray" />
            <div className="hb-pan-items">
              {build ? (
                <>
                  <Crystal number={b.base} tone={212} />
                  {b.selected.map((j) => (
                    <button
                      key={j}
                      aria-label={"取下" + b.stones[j] + "点水晶"}
                      data-gem={j}
                      onClick={() => placeGem("gem" + j)}
                    >
                      <Crystal
                        number={b.stones[j]}
                        tone={[0, 108, -40, 151][j]}
                      />
                    </button>
                  ))}
                  {!b.selected.length && !pair && (
                    <span className="hb-empty-slot">?</span>
                  )}
                </>
              ) : (
                <span className="hb-egg">
                  <img
                    src={art(
                      b.solved
                        ? "shell2"
                        : Math.abs(b.left - b.right) <= 2
                          ? "shell1"
                          : "shell0",
                    )}
                    alt="恐龙蛋"
                  />
                  {!b.solved && <strong>{pair ? "?" : b.target}</strong>}
                </span>
              )}
              {pair && (
                <button
                  aria-label={"拿走金石" + b.common}
                  onClick={() => act("pair")}
                  className="hb-common"
                >
                  <Crystal number={b.common} gold />
                </button>
              )}
            </div>
            <span className="hb-weight">{count}</span>
          </div>
        );
      })}
      <div className="hb-gem-rack">
        {pair ? (
          <button
            className={"hb-action" + guide(help)}
            data-move="pair"
            onClick={() => act("pair")}
          >
            <Sparkles />
            两边各拿走 {b.common}
          </button>
        ) : (
          b.stones.map((n, i) => (
            <GemChoice
              value={n}
              key={i}
              id={i}
              used={b.selected.includes(i)}
              guideOn={help && b.next === "gem" + i}
              act={placeGem}
              side={b.side}
            />
          ))
        )}
      </div>
    </div>
  );
}

function CargoPic({ value }: { value: number }) {
  return (
    <span className={"hb-item" + (value === 10 ? " hb-crate" : "")}>
      <img alt="" src={art(value === 10 ? "box" : "diamond")} />
      <b>{value}</b>
    </span>
  );
}
function CargoStack({
  load,
  grab,
  projected = false,
}: {
  load: Load;
  projected?: boolean;
  grab: (type: string, index?: number) => void;
}) {
  return (
    <div
      className={"hb-stack" + (projected ? " hb-projection" : "")}
      inert={projected}
      aria-hidden={projected}
    >
      {Array.from({ length: load.boxes }, (_, i) => (
        <button key={i} aria-label="吊起整箱" onClick={() => grab("box", i)}>
          <CargoPic value={10} />
        </button>
      ))}
      {load.loose > 0 && (
        <button
          aria-label="吊起一颗"
          className="hb-loose"
          onClick={() => grab("one")}
        >
          {Array.from({ length: load.loose }, (_, i) => (
            <img key={i} alt="" src={art("diamond")} />
          ))}
        </button>
      )}
    </div>
  );
}
const grabChoices = [
  ["box", 10],
  ["five", 5],
  ["three", 3],
  ["one", 1],
] as const;
// Animate exactly ten real pieces into the new crate, or show them spreading
// out from the old one. Both layouts coexist until the exchange is complete.
function exchangeTen(berth: HTMLElement, packing: boolean, done: () => void) {
  const before = berth.querySelector<HTMLElement>(".hb-stack")!;
  const after = berth.querySelector<HTMLElement>(".hb-projection")!;
  const box = Array.from(
    (packing ? after : before).querySelectorAll<HTMLElement>(".hb-crate"),
  ).at(-1)!;
  const crate = box.getBoundingClientRect();
  const pieces = Array.from(
    (packing ? before : after).querySelectorAll<HTMLElement>(".hb-loose img"),
  )
    .slice(-10)
    .map((piece) => {
      const pos = piece.getBoundingClientRect();
      return {
        piece,
        x: crate.left + crate.width / 2 - pos.left - pos.width / 2,
        y: crate.top + crate.height / 2 - pos.top - pos.height / 2,
      };
    });
  const duration = 940;
  const cancel = animateScene(berth, duration, (elapsed) => {
    const t = packing ? elapsed : duration - elapsed;
    box.style.visibility = "visible";
    box.style.scale = String(Math.min(1, Math.max(0, (t - 220) / 470)));
    pieces.forEach(({ piece, x, y }, i) => {
      const p = Math.min(1, Math.max(0, (t - i * 56) / 415));
      piece.style.visibility = "visible";
      piece.style.translate = `${x * p}px ${y * p - 60 * Math.sin(p * Math.PI)}px`;
      piece.style.scale = String((1 - p) * (1 + 1.4 * p));
    });
    if (elapsed === duration) done();
  });
  return () => {
    cancel();
    for (const node of [box, ...pieces.map((p) => p.piece)]) {
      for (const key of ["visibility", "translate", "scale"])
        node.style.removeProperty(key);
    }
  };
}
type Lift = {
  bundle?: "pack" | "split";
  key: string;
  side: number;
  from: number;
  size: number;
  drop: boolean;
  projected: Load;
  pickupIndex?: number;
};
function CraneScene({
  board: b,
  help,
  act,
  buddy,
  reduced,
  moves,
  round,
  muted,
}: SceneProps<typeof cranePlay>) {
  const label = ["码头", "小船"];
  const yard = useRef<HTMLDivElement>(null);
  const commit = useRef(act);
  useLayoutEffect(() => {
    commit.current = act;
  }, [act]);
  const [lift, begin] = useState<Lift>();
  const [park, move] = useState(b.at ? 0.68 : 0.25);
  const [position, setPose] = useState({
    x: park,
    extension: 0,
    scale: 1,
    phase: "ready",
  });
  const dragging = useRef<{ x: number; home: number } | undefined>(undefined);
  const busy = !!lift;
  function operate(key: string, pickupIndex?: number, from = park) {
    if (busy || b.solved || !b.choices.includes(key)) return;
    const side = Number(key.at(-1));
    if (reduced) {
      act(key);
      move(side ? 0.68 : 0.25);
      return;
    }
    const future = cranePlay(round, [...moves, key]);
    const bundle = key.startsWith("pack")
      ? "pack"
      : key.startsWith("split")
        ? "split"
        : undefined;
    if (!muted && !bundle) toySound("crane", "winch");
    begin({
      key,
      side,
      from,
      bundle,
      size: b.held || future.held,
      drop: !!b.held,
      projected: future.piles[side],
      pickupIndex,
    });
  }
  // Measure the actual pickup pile or the future landing slot. Moving the
  // stock and committing the answer happen together at contact, never on tap.
  useLayoutEffect(() => {
    const root = yard.current;
    if (!lift || !root) return;
    const berth = root.querySelectorAll<HTMLElement>(".hb-berth")[lift.side];
    if (lift.bundle)
      return exchangeTen(berth, lift.bundle === "pack", () => {
        commit.current(lift.key);
        begin(undefined);
      });
    const stack = berth.querySelector<HTMLElement>(
      lift.drop ? ".hb-projection" : ".hb-stack",
    )!;
    const boxes = stack.querySelectorAll<HTMLElement>(".hb-crate");
    const pieces =
      lift.size === 10
        ? [boxes[lift.pickupIndex ?? boxes.length - 1]]
        : Array.from(
            stack.querySelectorAll<HTMLElement>(".hb-loose img"),
          ).slice(-lift.size);
    const rect = root.getBoundingClientRect();
    const bounds = pieces.map((n) => n.getBoundingClientRect());
    const xMin = Math.min(...bounds.map((a) => a.left)),
      xMax = Math.max(...bounds.map((a) => a.right));
    const yMin = Math.min(...bounds.map((a) => a.top)),
      yMax = Math.max(...bounds.map((a) => a.bottom));
    const center = ((xMin + xMax) / 2 - rect.x) / rect.width;
    const to = Math.max(0.1, Math.min(0.9, center));
    const size = Math.min(rect.width * 0.125, rect.height * 0.112);
    const fit = Math.max(0.52, Math.min(1, (yMax - yMin) / size));
    const rest = 0.267;
    const slack = Math.max(
      0,
      ((yMin + yMax) / 2 - rect.top - (size * fit) / 2) / rect.height -
        rest -
        0.042,
    );
    const across = Math.abs(to - lift.from) * 1050,
      contact = across + 505,
      returnAt = contact + 115,
      end = returnAt + 480;
    const ease = (n: number) =>
      0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, n)));
    let attached = false;
    setPose({ x: lift.from, extension: 0, scale: 1, phase: "travel" });
    return animateScene(root, end, (elapsed) => {
      const horizontal = ease(elapsed / Math.max(1, across));
      const down =
        ease((elapsed - across) / 505) - ease((elapsed - returnAt) / 480);
      if (elapsed >= contact && !attached) {
        attached = true;
        commit.current(lift.key);
      }
      if (elapsed >= end) {
        move(to);
        begin(undefined);
        return;
      }
      setPose({
        x: lift.from + (to - lift.from) * horizontal,
        extension: slack * down,
        scale: 1 - (1 - fit) * down,
        phase:
          elapsed < across
            ? "travel"
            : elapsed < contact
              ? "lower"
              : elapsed < returnAt
                ? "contact"
                : "raise",
      });
    });
  }, [lift]);
  function moveCab(e: PointerEvent) {
    if (!dragging.current || !yard.current || busy) return;
    const rect = yard.current.getBoundingClientRect();
    const x = Math.max(
      0.12,
      Math.min(
        0.88,
        dragging.current.home + (e.clientX - dragging.current.x) / rect.width,
      ),
    );
    move(x);
    return x;
  }
  const nextSide = Number(b.next.at(-1));
  const holding = b.held > 0;
  const amount = Math.abs(total(b.piles[1]) - b.target);
  const swap = b.next.startsWith("pack") || b.next.startsWith("split");
  const beforeLift = total(b.piles[1]) + (b.at === 1 ? b.held : 0);
  const needed = b.at === 1 ? beforeLift - b.target : b.target - beforeLift;
  const tip = b.solved
    ? "齐啦！"
    : lift?.bundle
      ? lift.bundle === "pack"
        ? "10 颗装成 1 箱"
        : "1 箱拆成 10 颗"
      : lift
        ? position.phase === "raise"
          ? lift.drop
            ? "收钩"
            : "提起来"
          : position.phase === "travel"
            ? "移动吊钩"
            : lift.drop
              ? "放下"
              : "下钩"
        : holding
          ? b.at === nextSide
            ? needed > 0 && b.held > needed
              ? `多吊了 ${b.held - needed} 颗，放回去`
              : "放回去"
            : nextSide
              ? "放上船"
              : "放到岸上"
          : b.next.startsWith("pack")
            ? "十颗装一箱"
            : b.next.startsWith("split")
              ? "先拆箱"
              : nextSide
                ? "从船上吊起"
                : "从码头吊起";
  return (
    <div
      ref={yard}
      className={
        "hb-scene hb-yard" +
        (reduced ? " hb-still" : "") +
        (b.solved ? " hb-success" : "")
      }
      aria-busy={busy}
      data-phase={lift?.bundle ?? (lift ? position.phase : "ready")}
      style={vars({
        "--pos": (busy && !lift.bundle ? position.x : park) * 100 + "%",
        "--cable": 8.7 + (busy ? position.extension : 0) * 100 + "cqh",
        "--fit": busy ? position.scale : 1,
      })}
    >
      <div className="hb-sea">
        <i />
        <i />
        <i />
      </div>
      <div className="hb-pier">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="hb-mast" />
      <div className="hb-girder" />
      <div className="hb-hut">
        <div className="hb-window">
          <img alt="" src={art("dino" + buddy)} />
        </div>
        <div className="hb-cable">
          <div className="hb-hook">
            <i />
          </div>
          {holding && (
            <span
              className="hb-slung"
              onPointerDown={(e) => {
                if (busy || !e.isPrimary) return;
                dragging.current = { x: e.clientX, home: park };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={moveCab}
              onPointerCancel={() => {
                if (dragging.current) move(dragging.current.home);
                dragging.current = undefined;
              }}
              onPointerUp={(e) => {
                const drag = dragging.current;
                if (!drag) return;
                const x = moveCab(e);
                dragging.current = undefined;
                const key = "drop" + Number((x ?? park) > 0.5);
                if (
                  x !== undefined &&
                  Math.abs(e.clientX - drag.x) > 15 &&
                  b.choices.includes(key)
                )
                  operate(key, undefined, x);
                else move(drag.home);
              }}
            >
              {b.held === 10 ? (
                <CargoPic value={10} />
              ) : (
                <span className="hb-sling">
                  {Array.from({ length: b.held }, (_, j) => (
                    <img key={j} alt="" src={art("diamond")} />
                  ))}
                  <b>{b.held}</b>
                </span>
              )}
            </span>
          )}
        </div>
      </div>
      {b.piles.map((p, i) => {
        const pack = p.loose >= 10 ? "pack" : "split";
        const canDrop = b.choices.includes("drop" + i),
          canSwap = b.choices.includes(pack + i);
        const name = label[i],
          focus = i === nextSide && !busy && !b.solved;
        return (
          <div
            className={"hb-berth" + (focus ? " hb-destination" : "")}
            key={i}
            style={vars({
              left: i === 0 ? "0%" : "50%",
              "--draft": Math.min(4, total(p) / 14) + "cqh",
            })}
          >
            <div className={"hb-cargo-place" + (i ? " hb-vessel" : "")}>
              {i === 1 && (
                <img className="hb-boat" alt="小船" src={art("boat")} />
              )}
              <CargoStack
                load={p}
                grab={(op, index) => {
                  if (!holding) operate(op + i, index);
                }}
              />
              {(lift?.drop || lift?.bundle) && lift.side === i && (
                <CargoStack projected load={lift.projected} grab={() => {}} />
              )}
              {holding && (
                <button
                  disabled={busy || !canDrop}
                  className="hb-clickplace"
                  aria-label={"放到" + name}
                  onClick={() => operate("drop" + i)}
                />
              )}
            </div>
            <div className={"hb-rail" + (i === 1 ? " hb-ship-rail" : "")}>
              <div className="hb-cargo-count">
                {i === 1 ? <Anchor /> : <LifeBuoy />}
                {name}
                <b key={total(p)}>{total(p)}</b>颗
              </div>
              {holding ? (
                <button
                  className={"hb-action hb-place" + guide(focus && canDrop)}
                  disabled={busy || !canDrop}
                  data-move={"drop" + i}
                  onClick={() => operate("drop" + i)}
                >
                  <ArrowDown />
                  {b.at === i ? "放回" : i ? "放上船" : "放到岸上"}
                </button>
              ) : (
                <>
                  <div className="hb-hoists">
                    {grabChoices.map(([key, n]) => {
                      const op = key + i;
                      return (
                        <button
                          key={key}
                          data-move={op}
                          data-demonstrate={op === b.next || undefined}
                          aria-label={name + "吊起" + n + "颗"}
                          disabled={busy || !b.choices.includes(op)}
                          className={guide(help && b.next === op)}
                          onClick={() => operate(op)}
                        >
                          <CargoPic value={n} />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    className={
                      "hb-action hb-press" +
                      guide(focus && canSwap && b.next === pack + i)
                    }
                    disabled={busy || !canSwap}
                    data-move={pack + i}
                    data-demonstrate={pack + i === b.next || undefined}
                    onClick={() => operate(pack + i)}
                  >
                    {pack === "pack" ? <PackageCheck /> : <PackageOpen />}
                    {pack === "pack" ? "打包" : "拆箱"}
                    <span>{pack === "pack" ? "10 → 1箱" : "1箱 → 10"}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
      <div
        className={"hb-crane-tip" + (!busy && !b.solved ? " hb-aim" : "")}
        style={vars({ "--target": nextSide ? "74%" : "26%" })}
      >
        {!busy && !b.solved && <ArrowDown />}
        {tip}
        {!holding && !busy && !swap && !b.solved && (
          <b>
            {nextSide ? "还要卸" : "还要装"} {amount} 颗
          </b>
        )}
      </div>
    </div>
  );
}
function WaterScene({
  board: b,
  help,
  act,
  buddy,
  reduced,
  moves,
  round,
}: SceneProps<typeof waterPlay>) {
  const source = b.source;
  const { marked, bind } = useTrail(
    "tank",
    (path, i) =>
      path.length === 0
        ? source === -1 && b.fill[i] > 0
        : b.fill[i] < b.capacity[i],
    act,
    true,
  );
  const flow = b.last;
  const guideNext = help || (round.step === 0 && moves.length === 0);
  const tanks = b.fill.length;
  const space = tanks === 2 ? 48 : 33;
  return (
    <div
      className={
        "hb-scene hb-water" +
        (reduced ? " hb-still" : "") +
        (b.solved ? " hb-success" : "")
      }
    >
      <div className={"hb-pump" + (source === tanks - 1 ? " hb-hide" : "")}>
        <img alt="" src={art("dino" + buddy)} />
        <span>
          <Droplets />
        </span>
      </div>
      <div
        className="hb-pipe"
        style={{
          width: (tanks - 1) * space + "%",
          left: (100 - (tanks - 1) * space) / 2 + "%",
        }}
      >
        {flow && (
          <span
            key={moves.length}
            className={"hb-stream" + (flow.i > flow.j ? " hb-reverse" : "")}
            style={{
              left: (Math.min(flow.i, flow.j) / (tanks - 1)) * 100 + "%",
              width: (Math.abs(flow.j - flow.i) / (tanks - 1)) * 100 + "%",
            }}
          />
        )}
      </div>
      {b.fill.map((n, i) => {
        const cap = b.capacity[i];
        const target = b.marks[i];
        const tapped = source === i;
        const ok = n === target;
        const disabled = source === -1 ? n === 0 : !tapped && n === cap;
        return (
          <button
            key={i}
            disabled={disabled}
            aria-label={`${i + 1}号水罐，水量${n}，目标${target}`}
            data-move={"tank" + i}
            aria-pressed={tapped}
            className={
              "hb-tank" +
              (tapped ? " hb-open" : "") +
              (ok ? " hb-full" : "") +
              guide(guideNext && b.next === "tank" + i)
            }
            data-trail={marked.includes(i) || undefined}
            {...bind(i)}
            style={vars({
              left: 50 + (i - (tanks - 1) * 0.5) * space + "%",
              "--depth": (n / cap) * 100 + "%",
              "--mark": (target / cap) * 100 + "%",
              "--volume": tanks === 2 ? "min(30cqw,45cqh)" : "min(23cqw,36cqh)",
            })}
          >
            <span className="hb-lid" />
            <span className="hb-glass">
              <span className="hb-fluid">
                {n > 0 && (
                  <>
                    <i />
                    <i />
                    <i />
                    <i />
                  </>
                )}
              </span>
              {Array.from({ length: cap - 1 }, (_, j) => (
                <span
                  key={j}
                  className="hb-scale-line"
                  style={{ bottom: ((j + 1) / cap) * 100 + "%" }}
                />
              ))}
            </span>
            <span className="hb-level" style={{ bottom: "var(--mark)" }}>
              <b>{target}</b>
            </span>
            <span className="hb-actual">
              {n}
              {ok && <Check />}
            </span>
            {flow && (flow.i === i || flow.j === i) && (
              <span
                key={"diff" + moves.length}
                className={"hb-transfer " + (flow.i === i ? "out" : "in")}
              >
                {flow.i === i ? "−" : "+"}
                {flow.amount}
              </span>
            )}
            <span className="hb-tap">
              <LifeBuoy />
            </span>
            {tapped && (
              <span className="hb-sender">
                <ChevronDown />
                出水
              </span>
            )}
          </button>
        );
      })}
      {b.solved && (
        <div className="hb-release">
          <img src={art("boat")} alt="船闸打开，小船出发" />
        </div>
      )}
      {flow && !b.solved && (
        <div key={moves.length} className="hb-flow-tip">
          转移 {flow.amount} 升
        </div>
      )}
      {round.step > 0 && (
        <button
          className={"hb-action hb-flow" + guide(help && b.next === "toggle")}
          aria-pressed={b.single}
          data-move="toggle"
          onClick={() => act("toggle")}
        >
          {b.single ? <Droplet /> : <Droplets />}
          {b.single ? "每次一升" : "倒满为止"}
          <ArrowLeftRight />
        </button>
      )}
    </div>
  );
}

export const balance = defineToy(balancePlay, BalanceScene);
export const crane = defineToy(cranePlay, CraneScene);
export const water = defineToy(waterPlay, WaterScene);
