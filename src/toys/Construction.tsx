import {
  useState,
  useRef,
  useId,
  useLayoutEffect,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  ArrowRight,
  Bone,
  ChevronDown,
  Minus,
  Plus,
  Scissors,
  X,
  Zap,
} from "lucide-react";
import { art } from "../catalog";
import { defineToy, type ToyProps } from "./types";
import {
  playBridge,
  neighbors,
  playDig,
  playJump,
  type BridgeBoard,
  type DigBoard,
  type JumpBoard,
} from "./ConstructionLogic";
import { landFrom } from "./transfer";
import { useTrail } from "./useTrail";
import "./construction.css";

const style = (s: Record<string, string | number>) => s as CSSProperties;
const pc = (x: number) => x + "%";
function Rock({ bank = false }: { bank?: boolean }) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      viewBox="0 0 160 125"
      preserveAspectRatio="none"
      aria-hidden
      className="ct-rock"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#ffd18b" />
          <stop offset=".45" stopColor="#bf6138" />
          <stop offset="1" stopColor="#73363c" />
        </linearGradient>
        <linearGradient id={id + "g"} x2="0" y2="1">
          <stop stopColor="#f7ff84" />
          <stop offset=".35" stopColor="#aae63f" />
          <stop offset="1" stopColor="#42912a" />
        </linearGradient>
      </defs>
      <path
        d={
          bank
            ? "M-6 12H158L149 77L113 120H-6Z"
            : "M8 15L151 15L142 56L116 69L103 96L80 115L56 102L46 78L18 62Z"
        }
        fill={`url(#${id})`}
        stroke="#743029"
        strokeWidth="4"
      />
      <path
        d="M10 21L42 26L49 64L26 57Z M61 28L109 26L96 58L82 68L67 61Z M61 79L99 70L83 105L64 94Z"
        fill="#ffd792"
        opacity=".5"
      />
      <path
        d="M141 24L127 52L109 62L120 22 M58 35L57 65L70 73L62 60Z"
        fill="#853423"
      />
      <path
        d="M12 3Q22 0 31 3H138Q158 2 158 15Q153 26 142 23Q138 50 126 29Q116 22 101 27Q90 37 82 24Q67 21 62 29Q52 44 45 25Q35 22 32 45Q25 60 19 24Q-3 25 2 12Z"
        fill={`url(#${id}g)`}
        stroke="#53732a"
        strokeWidth="3"
      />
      <path
        d="M12 10L144 10"
        stroke="#edff95"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Truck({ buddy }: { buddy: number }) {
  return (
    <>
      <img className="ct-driver" alt="" src={art("dino" + buddy)} />
      <svg aria-hidden viewBox="0 0 160 75" className="ct-truck">
        <path
          d="M10 9H102L106 28H144L155 54H13Z"
          stroke="#713625"
          fill="#ee5332"
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <path d="M10 15H101 M16 32H93" stroke="#ffcc57" strokeWidth={8} />
        <rect
          x="119"
          y="15"
          width="23"
          height="27"
          rx="6"
          fill="#ffea76"
          stroke="#972c12"
          strokeWidth="4"
        />
        {[41, 119].map((x) => (
          <g key={x}>
            <circle cx={x} cy="52" r="22" fill="#182a40" />
            <circle cx={x} cy="52" r="13" fill="#ffb325" />
            <circle cx={x} cy="52" r="6" fill="#a54c25" />
          </g>
        ))}
      </svg>
    </>
  );
}

function Bridge({
  board: b,
  act,
  buddy,
  help,
  reduced,
  moves,
}: ToyProps<BridgeBoard>) {
  const rect = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const skipClick = useRef(false);
  const [drag, setDrag] = useState<{ i: number; x: number; y: number } | null>(
    null,
  );
  const previous = useRef<DOMRect | undefined>(undefined);
  function place(action: string, element?: Element | null) {
    previous.current = element?.getBoundingClientRect();
    act(action);
  }
  useLayoutEffect(() => {
    const boards = rect.current?.querySelectorAll<HTMLElement>(".ct-laid");
    if (previous.current && boards?.length && b.saw === -1 && !reduced)
      landFrom(boards[boards.length - 1], previous.current);
    previous.current = undefined;
  }, [moves]);
  const [preview, aim] = useState<number>();
  const blade = preview ?? b.blade;
  function moveSaw(e: PointerEvent<HTMLDivElement>) {
    const { x, width } = e.currentTarget.getBoundingClientRect();
    const mark = Math.max(
      1,
      Math.min(b.limit, Math.round(((e.clientX - x) * b.slots[b.saw]) / width)),
    );
    aim(mark);
    return mark;
  }
  const total = b.marks.at(-1)! - b.marks[0];
  const x = (n: number) => 14 + (72 * (n - b.marks[0])) / total;
  const atEnd = b.position === b.next;
  const guide = (action: string) =>
    help && action === b.suggestion ? " ct-help" : "";
  function lift(e: PointerEvent<HTMLButtonElement>, i: number) {
    const source = start.current;
    if (!source) return;
    const dx = e.clientX - source.x,
      dy = e.clientY - source.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) {
      skipClick.current = true;
      setDrag({ i, x: dx, y: dy });
    }
  }
  function drop(e: PointerEvent<HTMLButtonElement>, i: number) {
    const box = rect.current?.getBoundingClientRect();
    if (
      start.current &&
      skipClick.current &&
      box &&
      e.clientY >= box.top &&
      e.clientY <= box.top + box.height * 0.61
    ) {
      place("wood" + i, e.currentTarget);
    }
    setDrag(null);
    start.current = null;
  }
  return (
    <div
      className={"ct-stage ct-bridge" + (b.truck ? " ct-crossing" : "")}
      ref={rect}
    >
      <div className="ct-rapids" />
      <div className="ct-shore ct-left">
        <Rock bank />
      </div>
      <div className="ct-shore ct-right">
        <Rock bank />
      </div>
      <div
        className="ct-gap"
        style={{ left: pc(x(b.position)), width: pc((72 * b.limit) / total) }}
      />
      {b.marks.map((n, i) => (
        <div
          key={n}
          className={"ct-pier" + (n === b.next ? " here" : "")}
          style={{ left: pc(x(n)) }}
        >
          {i > 0 && i < b.marks.length - 1 && <span className="ct-pillar" />}
          <b>{n}</b>
        </div>
      ))}
      <div className="ct-graduations">
        {Array.from({ length: total + 1 }, (_, i) => (
          <i
            key={i}
            style={{
              left: pc((100 * i) / total),
              height: (b.marks[0] + i) % 5 === 0 ? "100%" : "45%",
            }}
          />
        ))}
      </div>
      {b.placed.map((p, i) => (
        <div
          key={i + "-" + p.slot}
          className="ct-board ct-laid"
          style={{ left: pc(x(p.start)), width: pc((72 * p.length) / total) }}
        >
          <b>{p.length}</b>
        </div>
      ))}
      {drag && (
        <div
          className="ct-board ct-shadow"
          style={{
            left: pc(x(b.position)),
            width: pc((72 * b.slots[drag.i]) / total),
          }}
        />
      )}
      <button
        className={
          "ct-vehicle" + (atEnd && !b.truck ? " ready" : "") + guide("drive")
        }
        disabled={!atEnd || b.truck}
        data-move="drive"
        onClick={() => act("drive")}
        aria-label="开车过桥"
        style={{ left: b.truck ? "89%" : "8%" }}
      >
        <Truck buddy={buddy} />
        {atEnd && !b.truck && (
          <span>
            试车
            <ArrowRight />
          </span>
        )}
      </button>
      {!atEnd && b.saw === -1 && (
        <div className="ct-trestle">
          {b.slots.map((n, i) => (
            <div className="ct-slot" key={i}>
              {n > 0 && (
                <button
                  className={
                    "ct-board ct-spare" +
                    guide("wood" + i) +
                    (drag?.i === i ? " moving" : "")
                  }
                  style={style({
                    width: pc((100 * n) / b.scale),
                    "--unit": pc(100 / n),
                    transform:
                      drag?.i === i
                        ? `translate(${drag.x}px,${drag.y}px) scale(1.04)`
                        : "",
                  })}
                  data-move={"wood" + i}
                  aria-label={`木板 ${n} 米`}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    skipClick.current = false;
                    start.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerMove={(e) => lift(e, i)}
                  onPointerUp={(e) => drop(e, i)}
                  onPointerCancel={() => {
                    setDrag(null);
                    start.current = null;
                  }}
                  onClick={(e) => {
                    if (!skipClick.current || !e.detail)
                      place("wood" + i, e.currentTarget);
                  }}
                >
                  <b>{n}</b>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {b.saw !== -1 && (
        <div className="ct-workbench">
          <button
            data-move="back"
            className="ct-control ct-back"
            aria-label="放回木板"
            onClick={() => act("back")}
          >
            <X />
          </button>
          <div className="ct-cut">
            <button
              data-move="less"
              className="ct-control"
              disabled={b.blade === 1}
              onClick={() => act("less")}
              aria-label="锯短一米"
            >
              <Minus />
            </button>
            <div
              className="ct-board ct-timber"
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                moveSaw(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) moveSaw(e);
              }}
              onPointerCancel={() => aim(undefined)}
              onPointerUp={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const mark = moveSaw(e);
                aim(undefined);
                if (mark !== b.blade) act("blade" + mark);
              }}
              style={style({ "--unit": pc(100 / b.slots[b.saw]) })}
            >
              <b style={{ width: pc((blade * 100) / b.slots[b.saw]) }}>
                {blade}
              </b>
              <span>{b.slots[b.saw] - blade}</span>
              <i style={{ left: pc((blade * 100) / b.slots[b.saw]) }}>
                <Scissors />
              </i>
            </div>
            <button
              data-move="more"
              className={"ct-control" + guide("more")}
              disabled={b.blade === b.limit}
              onClick={() => act("more")}
              aria-label="加长一米"
            >
              <Plus />
            </button>
          </div>
          <button
            data-move="cut"
            className={"ct-control ct-positive" + guide("cut")}
            onClick={() =>
              place("cut", rect.current?.querySelector(".ct-timber b"))
            }
          >
            <Scissors />
            锯下 {b.blade} 米
          </button>
        </div>
      )}
    </div>
  );
}

function Excavator({ buddy }: { buddy: number }) {
  return (
    <div className="ct-excavator">
      <img src={art("dino" + buddy)} alt="" />
      <svg viewBox="0 0 160 136" aria-hidden>
        <rect
          x="10"
          y="82"
          width="103"
          height="31"
          rx="13"
          stroke="#7f430e"
          strokeWidth="5"
          fill="#ffb20d"
        />
        <path
          d="M16 89H72"
          stroke="#fff788"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect
          x="7"
          y="102"
          width="110"
          height="31"
          rx="15"
          fill="#132941"
          stroke="#55738a"
          strokeWidth="4"
        />
        {[25, 50, 75, 100].map((x) => (
          <circle key={x} cx={x} cy={117} r="9" fill="#ffb717" />
        ))}
        <g className="ct-boom">
          <path
            d="M90 92L119 33L146 79"
            stroke="#803506"
            fill="none"
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M90 92L119 33L146 79"
            stroke="#ffc705"
            fill="none"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={119} cy={33} r="6" fill="#334359" />
          <path
            d="M143 70Q168 91 133 109L113 91L144 80Z"
            fill="#91a4ae"
            stroke="#1d3743"
            strokeWidth="5"
          />
        </g>
      </svg>
    </div>
  );
}
function Dig({ board: b, act, buddy, help }: ToyProps<DigBoard>) {
  const remaining = (path: number[]) =>
    b.energy - path.reduce((sum, i) => sum + b.cells[i], 0);
  const { marked, bind } = useTrail(
    "dig",
    (path, i) =>
      !b.open.includes(i) &&
      !!b.cells[i] &&
      b.cells[i] <= remaining(path) &&
      (path.length === 0
        ? b.adjacent.includes(i)
        : neighbors(path.at(-1)!, b.cols, b.cells.length).includes(i)) &&
      !b.fossils.every((id) => b.open.includes(id) || path.includes(id)),
    act,
  );
  const charge = remaining(marked);
  const location = marked.at(-1) ?? b.position;
  const recovered = b.fossils.filter((i) => b.open.includes(i));
  return (
    <div className="ct-stage ct-dig">
      <div className="ct-cave" />
      <div className="ct-minetop">
        <div className="ct-charge">
          <Zap fill="currentColor" />
          <div>
            <span
              style={{ width: pc(Math.min(100, (100 * charge) / b.initial)) }}
            />
          </div>
          <strong>{charge}</strong>
        </div>
        <div className="ct-fossils">
          {b.fossils.map((i) => (
            <Bone key={i} className={recovered.includes(i) ? "shining" : ""} />
          ))}
          <b>
            {recovered.length} / {b.fossils.length}
          </b>
        </div>
      </div>
      <div
        className="ct-mine"
        style={style({ "--cols": b.cols, "--rows": b.rows })}
      >
        {b.cells.map((n, i) => {
          const open = b.open.includes(i),
            near = b.adjacent.includes(i),
            bone = b.fossils.includes(i);
          const kind = open
            ? "cleared"
            : bone
              ? "bone"
              : n === 0
                ? "rock"
                : n < 0
                  ? "battery"
                  : "";
          return (
            <button
              type="button"
              key={i}
              aria-label={
                i === b.position
                  ? "拖动挖掘机，挖开亮着的泥块"
                  : open
                    ? "通道"
                    : bone
                      ? `化石，消耗${n}`
                      : n === 0
                        ? "岩石"
                        : n < 0
                          ? "补充五点电"
                          : `挖掘，消耗${n}`
              }
              className={`ct-cube ${kind} ${near ? "near" : ""} ${help && i === b.suggestion ? "ct-help" : ""} ${b.blocked === i ? "ct-shake" : ""}`}
              disabled={
                (!near && i !== b.position) || b.solved || i === b.blocked
              }
              data-move={"dig" + i}
              data-trail={marked.includes(i) || undefined}
              {...bind(i, i === b.position)}
            >
              {open ? (
                <>
                  {i !== b.position && <i className="ct-track" />}
                  {i !== 0 && (
                    <span className="ct-rubble">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </>
              ) : (
                <>
                  {bone && <Bone fill="#fdf7c9" />}
                  {n < 0 && <Zap fill="#ffef30" />}
                  {n !== 0 && <b>{n < 0 ? "+" + -n : n}</b>}
                </>
              )}
            </button>
          );
        })}
        <div
          className="ct-rig"
          style={{
            left: pc((100 * (location % b.cols)) / b.cols),
            top: pc((100 * Math.floor(location / b.cols)) / b.rows),
          }}
        >
          <Excavator buddy={buddy} />
          {!marked.length && b.open.length > 1 && (
            <span
              key={b.open.length}
              className={
                "ct-cost" + (b.cells[b.position] < 0 ? " recharge" : "")
              }
            >
              {b.cells[b.position] < 0 ? "+" : "−"}
              {Math.abs(b.cells[b.position])}
              <Zap fill="currentColor" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Jump({
  board: b,
  act,
  help,
  buddy,
  reduced,
  moves,
}: ToyProps<JumpBoard>) {
  const [pull, setPull] = useState<number | null>(null);
  const down = useRef<{ y: number; h: number } | null>(null);
  const power = pull ?? b.power;
  const span = Math.max(9, b.goalPost - b.start);
  const x = (n: number) => 10 + (80 * (n - b.start)) / span;
  const last = b.last;
  const flying = moves.at(-1) === "jump" && last && !reduced;
  const launch = flying ? last.from : b.pos,
    land = flying ? last.to : b.pos;
  const px = x(launch),
    to = Math.min(95, x(land));
  const miss = flying && !last.landed;
  const peak = (n: number) => 9 + n * 1.9;
  const trajectory = (from: number, n: number) => {
    const dx = Math.min(95 - x(from), (80 * n) / span);
    return `M${x(from)},47 q${dx / 2},${-2 * peak(n)} ${dx},0`;
  };
  const pullMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!down.current) return;
    const { y, h } = down.current;
    setPull(
      Math.min(9, Math.max(1, Math.round(1 + (8 * (e.clientY - y)) / h))),
    );
  };
  const pick = (n: number) => {
    if (n !== b.power) act("power" + n);
  };
  return (
    <div className="ct-stage ct-jump">
      <div className="ct-wind">
        <i />
        <i />
        <i />
      </div>
      <svg
        className="ct-traces"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        {last && !last.landed && (
          <path
            d={trajectory(last.from, last.to - last.from)}
            stroke="#ffb775"
            strokeDasharray="5 10"
            strokeWidth={4}
          />
        )}
        {!b.solved && (
          <path
            d={trajectory(b.pos, power)}
            stroke="#fffce0"
            pathLength={100}
            strokeDasharray="1 7"
            strokeWidth={5}
          />
        )}
      </svg>
      {b.islands.flat().map((n, i) => (
        <div
          key={n}
          className={
            "ct-isle" +
            (b.pos === n ? " occupied" : "") +
            (n === b.goalPost ? " goal" : "") +
            (b.islands[1].length > 1 && b.islands[1].includes(n) ? " twin" : "")
          }
          style={{ left: pc(x(n)) }}
        >
          <Rock />
          <b>{n}</b>
          {n === b.goalPost && !b.solved && (
            <img src={art("egg")} alt="恐龙蛋" />
          )}
          {n !== b.pos && n !== b.goalPost && i > 0 && <i />}
        </div>
      ))}
      {!b.solved && (
        <div
          aria-hidden
          className="ct-aim"
          key={power}
          style={{ left: pc(Math.min(95, x(b.pos + power))) }}
        />
      )}
      {flying && !miss && (
        <div
          className="ct-impact"
          key={moves.length + "land"}
          style={{ left: pc(to) }}
        />
      )}
      {miss && (
        <span
          key={moves.length + "leaf"}
          className="ct-leaf"
          style={{ left: pc(to) }}
        />
      )}
      <div
        className={"ct-passenger" + (flying ? (miss ? " miss" : " fly") : "")}
        key={moves.length + ":" + moves.at(-1)}
        style={style({
          left: pc(b.pos === land ? to : x(b.pos)),
          "--peak": -peak(b.power) + "cqh",
          "--from": pc(px),
          "--landing": pc(to),
          "--squish": String(1 - power * 0.067),
        })}
      >
        <div className="ct-hop">
          <img src={art("dino" + buddy)} alt="" />
        </div>
      </div>
      {!b.solved && (
        <button
          type="button"
          className={"ct-spring" + (pull ? " pulling" : "")}
          aria-label="拉动蹦床选择力度"
          style={style({
            left: pc(x(b.pos)),
            "--squish": String(1 - power * 0.067),
          })}
          onPointerDown={(e) => {
            const el = e.currentTarget;
            el.setPointerCapture(e.pointerId);
            down.current = {
              y: e.clientY,
              h: Math.max(48, el.parentElement!.clientHeight * 0.2),
            };
          }}
          onPointerMove={pullMove}
          onPointerCancel={() => {
            down.current = null;
            setPull(null);
          }}
          onPointerUp={() => {
            if (pull) pick(pull);
            else pick(power === 9 ? 1 : power + 1);
            setPull(null);
            down.current = null;
          }}
          onClick={(e) => {
            if (e.detail === 0) pick(power === 9 ? 1 : power + 1);
          }}
        >
          <span />
          <ChevronDown />
        </button>
      )}
      {!b.solved && (
        <div className="ct-launchpad">
          <div className="ct-notches">
            {Array.from({ length: 9 }, (_, i) => (
              <button
                key={i}
                type="button"
                data-move={"power" + (i + 1)}
                aria-label={`${i + 1} 格力`}
                aria-pressed={power === i + 1}
                onClick={() => pick(i + 1)}
                className={
                  (i < power ? "lit" : "") +
                  (help && b.suggested === i + 1 ? " ct-help" : "")
                }
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            data-move="jump"
            onClick={() => act("jump")}
            className={
              "ct-control ct-positive" +
              (help && power === b.suggested ? " ct-help" : "")
            }
          >
            起跳
            <ArrowRight />
          </button>
        </div>
      )}
    </div>
  );
}

export const bridge = defineToy(playBridge, Bridge);
export const dig = defineToy(playDig, Dig);
export const jump = defineToy(playJump, Jump);
