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
import { useRef, type CSSProperties, type PointerEvent } from "react";
import { art } from "../catalog";
import { defineToy, type ToyProps } from "./types";
import {
  balancePlay,
  cranePlay,
  waterPlay,
  total,
  type Load,
} from "./HarborRules";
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
  act: (move: string) => void;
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
          act(move);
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
  act,
  buddy,
  help,
  reduced,
}: SceneProps<typeof balancePlay>) {
  const tilt = Math.max(-1, Math.min(1, (b.right - b.left) / 6));
  const angle = tilt * 10;
  const pair = !b.removed;
  return (
    <div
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
                      onClick={() => act("gem" + j)}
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
              act={act}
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
}: {
  load: Load;
  grab: (type: string) => void;
}) {
  return (
    <div className="hb-stack">
      {Array.from({ length: load.boxes }, (_, i) => (
        <button key={i} aria-label="吊起整箱" onClick={() => grab("box")}>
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
function CraneScene({
  board: b,
  help,
  act,
  buddy,
  reduced,
  moves,
}: SceneProps<typeof cranePlay>) {
  const label = ["码头", "小船"];
  const action = moves.at(-1) ?? "";
  const dropping = action.startsWith("drop");
  const dragging = useRef(false);
  const cab = useRef<HTMLDivElement>(null);
  function moveCab(e: PointerEvent) {
    if (!dragging.current || !cab.current) return;
    const rect = cab.current.parentElement!.getBoundingClientRect();
    const x = Math.max(
      22,
      Math.min(78, (100 * (e.clientX - rect.left)) / rect.width),
    );
    cab.current.style.left = x + "%";
    cab.current.style.transition = "none";
    return x;
  }
  function release() {
    dragging.current = false;
    if (cab.current) {
      cab.current.style.removeProperty("left");
      cab.current.style.removeProperty("transition");
    }
  }
  return (
    <div
      className={
        "hb-scene hb-yard" +
        (reduced ? " hb-still" : "") +
        (b.solved ? " hb-success" : "")
      }
      style={vars({ "--pos": b.at ? "75%" : "25%" })}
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
      <div className="hb-hut" ref={cab}>
        <div className="hb-window">
          <img alt="" src={art("dino" + buddy)} />
        </div>
        <div
          key={moves.length}
          className={
            "hb-cable" + (dropping ? " hb-dropping" : b.held ? " hb-hoist" : "")
          }
        >
          <div className="hb-hook">
            <i />
          </div>
          {(b.held > 0 || dropping) && (
            <span
              className={"hb-slung" + (dropping ? " hb-vanish" : "")}
              onPointerDown={(e) => {
                if (!b.held) return;
                dragging.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={moveCab}
              onPointerCancel={release}
              onPointerUp={(e) => {
                const x = moveCab(e);
                release();
                if (x === undefined) return;
                const key = "drop" + (x > 50 ? 1 : 0);
                if (b.choices.includes(key)) act(key);
              }}
            >
              <CargoPic value={b.held || b.prev.held} />
            </span>
          )}
        </div>
      </div>
      {b.piles.map((p, i) => {
        const pack = p.loose >= 10 ? "pack" : "split";
        const canDrop = b.choices.includes("drop" + i);
        const canSwap = b.choices.includes(pack + i);
        const name = label[i];
        const held = b.held > 0;
        return (
          <div
            className="hb-berth"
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
                grab={(op) => {
                  if (!held) act(op + i);
                }}
              />
              {held && (
                <button
                  disabled={!canDrop}
                  className="hb-clickplace"
                  aria-label={"放到" + name}
                  onClick={() => act("drop" + i)}
                />
              )}
            </div>
            <div className={"hb-rail" + (i === 1 ? " hb-ship-rail" : "")}>
              <div className="hb-cargo-count">
                {i === 1 ? <Anchor /> : <LifeBuoy />}
                {name} <b>{total(p)}</b> 颗
              </div>
              {held ? (
                <button
                  className={
                    "hb-action hb-place" +
                    guide(b.next === "drop" + i && canDrop)
                  }
                  disabled={!canDrop}
                  data-move={"drop" + i}
                  onClick={() => act("drop" + i)}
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
                          aria-label={name + "吊起" + n + "颗"}
                          disabled={!b.choices.includes(op)}
                          className={guide(help && b.next === op)}
                          onClick={() => act(op)}
                        >
                          <CargoPic value={n} />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    className={
                      "hb-action hb-press" +
                      guide(canSwap && b.next === pack + i)
                    }
                    disabled={!canSwap}
                    data-move={pack + i}
                    onClick={() => act(pack + i)}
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
      <div className="hb-crane-tip">
        {b.held ? (
          <>
            <ArrowDown /> 选落点
          </>
        ) : b.next.startsWith("pack") ? (
          <>
            <PackageCheck /> 打包
          </>
        ) : b.next.startsWith("split") ? (
          <>
            <PackageOpen /> 拆箱
          </>
        ) : (
          <>
            <ArrowDown /> 选货物
          </>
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
            onClick={() => act("tank" + i)}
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
