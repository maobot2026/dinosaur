import { useLayoutEffect, useState, useRef, type CSSProperties } from "react";
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Hand,
  RotateCw,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { art, dinos } from "../catalog";
import { defineToy, type ToyProps } from "./types";
import {
  fruitGame,
  lightGame,
  timeGame,
  type FruitBoard,
  type LightBoard,
  type TimeBoard,
} from "./MysteryLogic";
import { animateScene } from "./transfer";
import { useTrail } from "./useTrail";
import "./mystery.css";

const sign = (n: number) => (n >= 0 ? "+" + n : "−" + -n);
const box = (x: number, y: number) => ({
  left: ((x + 0.5) / 7) * 100 + "%",
  top: ((y + 0.5) / 5) * 100 + "%",
});
// A tap on the sun runs the same pulse again, without turning a mirror or
// adding an attempt. Only update the score when the pulse crosses a crystal.
function Pulse({ board: b, reduced }: { board: LightBoard; reduced: boolean }) {
  const { path, energy, reached } = b.ray;
  const last = path.length - 1;
  const [step, setStep] = useState(reduced ? last : 0);
  const ball = useRef<HTMLDivElement>(null);
  // A move or a new replay remounts Pulse. Track elapsed time only while
  // the scene is visible, and turn the corner at each grid point.
  useLayoutEffect(() => {
    const node = ball.current;
    if (!node || reduced) return;
    const duration = Math.min(175, 1450 / last);
    let index = 0;
    return animateScene(node, duration * last, (elapsed) => {
      const t = elapsed === duration * last ? last : elapsed / duration,
        cell = Math.floor(t);
      if (cell !== index) {
        index = cell;
        setStep(cell);
      }
      if (cell === last) return;
      const [x, y] = path[cell],
        [nx, ny] = path[cell + 1];
      Object.assign(
        node.style,
        box(x + (nx - x) * (t - cell), y + (ny - y) * (t - cell)),
      );
    });
  }, [last, reduced]);
  const arrived = reduced || step >= last;
  const lit = b.crystals.filter((c) =>
    path.slice(0, step + 1).some(([x, y]) => c.x === x && c.y === y),
  );
  const current = arrived ? energy : lit.reduce((n, c) => n + c.power, b.start);
  const gap = b.target - current;
  return (
    <>
      {!reduced && !arrived && (
        <div ref={ball} className="mz-pulse" style={box(0, 2)} />
      )}
      {b.crystals.map((v, i) => (
        <div
          key={i}
          className={
            "mz-prism" +
            (lit.includes(v) ? " mz-on" : "") +
            (v.power < 0 ? " mz-neg" : "")
          }
          style={box(v.x, v.y)}
        >
          <img src={art("diamond")} alt="" />
          <b>{sign(v.power)}</b>
        </div>
      ))}
      <div
        className={"mz-portal" + (arrived && reached ? " mz-on" : "")}
        style={box(6, 2)}
      >
        <img src={art(arrived && b.solved ? "open" : "gate")} alt="石门" />
        <b>{b.target}</b>
        <small>石门</small>
      </div>
      <div className="mz-meter">
        <span>
          光球 <b>{current}</b>
        </span>
        <b aria-hidden>{gap === 0 ? "=" : gap > 0 ? "<" : ">"}</b>
        <span>
          目标 <b>{b.target}</b>
        </span>
      </div>
      <div className="mz-direction" role="status">
        <strong>
          {!arrived
            ? "跟着光球看一看"
            : !reached
              ? "光还没到门口"
              : gap === 0
                ? "刚刚好！"
                : (gap > 0 ? "还差 " : "多了 ") + Math.abs(gap) + " 点"}
        </strong>
        {!b.solved && (
          <small>{reached ? "点圆镜换条路" : "点发光的圆镜转弯"}</small>
        )}
      </div>
    </>
  );
}
function LightMaze({
  board: b,
  act,
  help,
  reduced,
  moves,
}: ToyProps<LightBoard>) {
  const [pulse, replay] = useState(0);
  const focus = b.ray.reached
    ? 0
    : b.ray.hits.filter((i) => !b.mirrors[i].fixed).at(-1);
  const points = b.ray.path
    .map(([x, y]) => [x * 100 + 50, y * 100 + 50].join(","))
    .join(" ");

  return (
    <div className={"mz-optics" + (b.solved ? " mz-lit" : "")}>
      <div className="mz-chamber">
        <div className="mz-carvings" aria-hidden>
          {Array.from({ length: 35 }, (_, i) => (
            <div key={i}>
              {(i === 0 || i === 6 || i === 28 || i === 34 || i === 17) && (
                <i />
              )}
            </div>
          ))}
        </div>
        <svg
          viewBox="0 0 700 500"
          preserveAspectRatio="none"
          aria-hidden
          className="mz-ray"
        >
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path
              d="M50 250H150V50H550V450H150V250 M550 250H650"
              stroke="#a3bcf6"
              strokeOpacity=".38"
              strokeWidth="8"
              strokeDasharray="9 14"
            />
            <polyline
              points={points}
              stroke="#ff8400"
              strokeWidth="23"
              opacity=".33"
            />
            <polyline points={points} stroke="#ffb821" strokeWidth="12" />
            <polyline points={points} stroke="#fff592" strokeWidth="6" />
            <polyline
              points={points}
              stroke="white"
              strokeWidth="5"
              strokeDasharray="19 65"
              className="mz-raymotion"
            />
            {b.ray.path.slice(1).map(([x, y], i) => {
              const [px, py] = b.ray.path[i];
              return (
                <path
                  key={i}
                  d="M-7 -9L4 0L-7 9"
                  transform={`translate(${(x + px + 1) * 50} ${(y + py + 1) * 50}) rotate(${(Math.atan2(y - py, x - px) * 180) / Math.PI})`}
                  stroke="#dc620a"
                  strokeWidth="5"
                />
              );
            })}
          </g>
        </svg>
        <Pulse key={moves.length + "-" + pulse} board={b} reduced={reduced} />
        <button
          type="button"
          style={box(0, 2)}
          className="mz-source"
          aria-label="点太阳，跟着光球走"
          onClick={() => replay((p) => p + 1)}
        >
          <small>起点</small>
          <Sun fill="#ffbe28" />
          <b>{b.start}</b>
          <ChevronRight />
        </button>
        {b.mirrors.map((m, i) => {
          const active = b.ray.hits.includes(i);
          if (m.collector)
            return (
              <div key={i} className="mz-outlet" style={box(m.x, m.y)}>
                <ChevronRight />
              </div>
            );
          const mirror = (
            <i
              style={{
                transform: `rotate(${(m.tilt ? 45 : -45) + Math.trunc(m.turns / 2) * 180 + (m.turns % 2 && !m.tilt ? 180 : 0)}deg)`,
              }}
            />
          );
          const cls = "mz-mirror" + (active ? " mz-on" : "");
          return m.fixed ? (
            <div key={i} style={box(m.x, m.y)} className={cls + " mz-fixed"}>
              {mirror}
            </div>
          ) : (
            <button
              key={i}
              style={box(m.x, m.y)}
              className={
                cls +
                (help && i === b.next
                  ? " mz-point"
                  : !b.solved && !help && i === focus
                    ? " mz-focus"
                    : "")
              }
              data-move={"mirror" + i}
              onClick={() => act("mirror" + i)}
              aria-label={`旋转圆镜 ${i + 1}`}
            >
              {mirror}
              <RotateCw />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Reuse original hand-drawn vector fruit at every scale, from countable
// fruit in a basket to a single clue on a film frame.
const colors = [
  ["#ffab57", "#fc5031", "#c41522"],
  ["#fcff96", "#aada36", "#57900c"],
  ["#bcb1ff", "#8066e2", "#42368b"],
  ["#fff18b", "#ffb51d", "#e97313"],
];
function OrchardPaint() {
  return (
    <svg aria-hidden className="mz-paint" width="0" height="0">
      <defs>
        {colors.map(([light, mid, dark], k) => (
          <radialGradient key={k} id={"mz-color" + k} cx=".34" cy=".24" r=".78">
            <stop stopColor={light} />
            <stop offset=".62" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
        <linearGradient id="mz-sprout" x2="1" y2="1">
          <stop stopColor="#dfff3a" />
          <stop offset=".75" stopColor="#68b419" />
          <stop offset="1" stopColor="#308025" />
        </linearGradient>
      </defs>
    </svg>
  );
}
function Fruit({ kind = 0 }: { kind?: number }) {
  const fill = `url(#mz-color${kind})`;
  return (
    <svg aria-hidden className="mz-berry" viewBox="0 0 64 66">
      {kind === 1 ? (
        <path
          fill={fill}
          d="M33 11C18 9 20 26 10 36C-2 53 15 63 31 63S63 52 53 37C44 22 45 12 33 11Z"
        />
      ) : kind === 0 ? (
        <path
          fill={fill}
          d="M32 16C14 6 0 24 6 44Q14 67 31 61Q50 68 58 41C63 21 50 9 32 16Z"
        />
      ) : (
        <circle fill={fill} cx="32" cy="37" r="26" />
      )}
      <path
        d="M32 17 Q33 10 28 4"
        fill="none"
        stroke="#76401f"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M32 14 Q35 -2 53 4 Q50 17 32 14Z"
        fill="url(#mz-sprout)"
        stroke="#447b14"
        strokeWidth="1"
      />
      <ellipse
        cx={kind === 1 ? "20" : "18"}
        cy={kind === 1 ? "35" : "28"}
        rx="4.5"
        ry="8"
        fill="#fff"
        opacity=".68"
        transform="rotate(29 18 28)"
      />
      {kind === 2 && (
        <path d="M38 42l5 3 6-4-1 6 5 5-7-1-5 5-1-6-6-3z" fill="#382777" />
      )}
    </svg>
  );
}
function Pile({ n, kind = 0 }: { n: number; kind?: number }) {
  return (
    <span className="mz-pile">
      <span className="mz-tens">
        {Array.from({ length: Math.floor(n / 10) }, (_, i) => (
          <i key={i}>10</i>
        ))}
      </span>
      <span className="mz-ones">
        {Array.from({ length: n % 10 }, (_, i) => (
          <Fruit key={i} kind={kind} />
        ))}
      </span>
    </span>
  );
}

function Orchard({
  board: b,
  act,
  buddy,
  help,
  reduced,
}: ToyProps<FruitBoard>) {
  const { marked, bind } = useTrail(
    "leaf",
    (path, i) =>
      !b.eaten.includes(i) &&
      (b.miss || !b.selected.includes(i)) &&
      path.length + (b.miss ? 0 : b.selected.length) < b.needed,
    act,
  );
  const cols = b.cards.length === 4 ? 2 : b.cards.length === 6 ? 3 : 4;
  const snack = b.lastMeal.length > 0;
  const orchard = useRef<HTMLDivElement>(null);
  const meal = b.lastMeal.join(",");
  useLayoutEffect(() => {
    if (!meal || !orchard.current || reduced) return;
    const target = orchard.current
      .querySelector(".mz-snack > img")!
      .getBoundingClientRect();
    const fruits = orchard.current.querySelectorAll<HTMLElement>(".mz-flight");
    fruits.forEach((fruit, i) => {
      const pos = fruit.getBoundingClientRect();
      const x = target.left + target.width * 0.64 - pos.left - pos.width * 0.5;
      const y = target.top + target.height * 0.37 - pos.top - pos.height * 0.5;
      fruit.animate(
        [
          { opacity: 0, translate: "0 0", scale: 0.45 },
          { opacity: 1, translate: "0 -15px", scale: 1.22, offset: 0.18 },
          {
            opacity: 1,
            translate: `${x * 0.62}px ${y * 0.65 - 46}px`,
            scale: 1,
            offset: 0.64,
          },
          { opacity: 0, translate: `${x}px ${y}px`, scale: 0.4 },
        ],
        { duration: 780, delay: i * 95, easing: "ease-in-out" },
      );
    });
  }, [meal, reduced]);
  return (
    <div ref={orchard} className={"mz-orchard mz-cols" + cols}>
      <OrchardPaint />
      <div className="mz-snack">
        <div className="mz-wish">
          <strong>凑 {b.target} 个</strong>
        </div>
        <img
          key={b.eaten.length}
          className={snack ? "mz-chomp" : ""}
          src={art("dino" + buddy)}
          alt={dinos[buddy][0]}
        />
        <div
          className="mz-servings"
          aria-label={`已喂 ${b.eaten.length / b.needed} 组`}
        >
          {Array.from({ length: b.cards.length / b.needed }, (_, i) => (
            <i
              className={i * b.needed < b.eaten.length ? "mz-done" : ""}
              key={i}
            >
              {i * b.needed < b.eaten.length && <Check />}
            </i>
          ))}
        </div>
        {b.hidden && (
          <button
            type="button"
            aria-label="看看翻过的叶子"
            aria-pressed={b.reveal}
            onClick={() => act("look")}
            data-move="look"
          >
            {b.reveal ? <EyeOff /> : <Eye />}看一看
          </button>
        )}
      </div>
      <div className="mz-trellis" style={{ "--mzcols": cols } as CSSProperties}>
        {b.cards.map((card, i) => {
          const eaten = b.eaten.includes(i),
            selected = b.selected.includes(i),
            last = b.lastMeal.includes(i);
          const showing =
            marked.includes(i) ||
            !b.hidden ||
            eaten ||
            selected ||
            (b.reveal && b.seen.has(i));
          const cls =
            "mz-leaf" +
            (showing ? " mz-show" : "") +
            (eaten ? " mz-eaten" : "") +
            (selected ? " mz-picked" : "") +
            (selected && b.miss ? " mz-mismatch" : "") +
            (help && i === b.next ? " mz-point" : "");
          return (
            <button
              key={i}
              data-move={"leaf" + i}
              className={cls}
              disabled={eaten}
              data-trail={marked.includes(i) || undefined}
              {...bind(i)}
              aria-pressed={selected}
              aria-label={`第${i + 1}片叶子，${eaten ? "已吃掉" : showing ? card.value + "个水果" : "翻一翻"}`}
            >
              <span className="mz-turn" key={showing ? "face" : "back"}>
                {showing ? (
                  <span className="mz-revealed">
                    {eaten ? (
                      <Check />
                    ) : (
                      <>
                        <Pile n={card.value} kind={card.kind} />
                        <b>{card.value}</b>
                      </>
                    )}
                  </span>
                ) : (
                  <span className="mz-sealed">
                    <i />
                    <strong>?</strong>
                  </span>
                )}
              </span>
              {last && (
                <span aria-hidden className="mz-flight">
                  <Fruit kind={card.kind} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const hourNames = [
  ["清晨", "午后", "傍晚"],
  ["清晨", "中午", "午后", "傍晚"],
];
function Detective({
  board: b,
  act,
  buddy,
  help,
  reduced,
  moves,
}: ToyProps<TimeBoard>) {
  const [playhead, setPlayhead] = useState<number>();
  const [dragged, setDragged] = useState<number>();
  const active = dragged ?? playhead ?? b.frame;
  const bar = useRef<HTMLDivElement>(null);
  const frames = b.known.length;
  const last = active === frames;
  const missing = active === b.missing;
  const change = b.known[active];
  const stock = b.known
    .slice(0, active + 1)
    .reduce<number | undefined>(
      (a, n) => (a === undefined || n === undefined ? undefined : a + n),
      0,
    );
  const label = last
    ? b.replay
      ? "回放"
      : "最后"
    : active === 0
      ? "原有"
      : change === undefined
        ? "线索"
        : change < 0
          ? "送出"
          : "收到";
  const value = last
    ? b.replay
      ? b.outcome
      : b.end
    : active === 0
      ? stock
      : change;
  const isVisiting = playhead !== undefined || dragged !== undefined;
  const canReplace = (missing || b.replay) && dragged === undefined;
  useLayoutEffect(() => {
    if (!b.replay || reduced || !moves.at(-1)?.startsWith("event")) {
      setPlayhead(undefined);
      return;
    }
    setPlayhead(0);
    let head = 0;
    return animateScene(bar.current!, frames * 560, (elapsed) => {
      const index = Math.floor(elapsed / 560);
      if (head === index) return;
      head = index;
      setPlayhead(index === frames ? undefined : index);
    });
  }, [b.replay, moves.length, frames, reduced]);
  function fromX(clientX: number) {
    const rect = bar.current!.getBoundingClientRect();
    return Math.min(
      frames,
      Math.max(0, Math.floor(((clientX - rect.x) / rect.width) * (frames + 1))),
    );
  }
  const title = hourNames[frames === 2 ? 0 : 1][active];
  return (
    <div className="mz-detective">
      <OrchardPaint />
      <div className={"mz-photo mz-hour" + (last ? 3 : active)}>
        <div className="mz-sun" />
        <img className="mz-scenery" src={art("scene2")} alt="" />
        <div className="mz-still" />
        <span className="mz-date">{title}</span>
        {active > 0 && !last && stock !== undefined && (
          <span className="mz-stock">现在有 {stock} 个</span>
        )}
        <div className="mz-detect" key={active}>
          <img src={art("dino" + buddy)} alt={dinos[buddy][0]} />
          <Search />
        </div>
        <div className="mz-crop" key={title}>
          {value !== undefined ? (
            <>
              <Pile n={Math.abs(value)} kind={0} />
              <b>
                {label} {Math.abs(value)} 个
              </b>
            </>
          ) : (
            <strong>?</strong>
          )}
        </div>
        <div
          className="mz-guest"
          data-direction={
            change === undefined ? "unknown" : change < 0 ? "out" : "in"
          }
          key={title + "agent"}
        >
          {!last && active !== 0 && (
            <>
              <img src={art("dino" + ((buddy + 2) % 12))} alt="来访的伙伴" />
              {change !== undefined && <ChevronRight />}
            </>
          )}
          {last && <img src={art(b.solved ? "chest" : "box")} alt="收藏箱" />}
        </div>
      </div>
      <div className="mz-storyline">
        <div
          className="mz-reel"
          ref={bar}
          onPointerDown={(e) => {
            if (!e.isPrimary || playhead !== undefined) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragged(fromX(e.clientX));
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              setDragged(fromX(e.clientX));
          }}
          onPointerCancel={() => setDragged(undefined)}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              setDragged(undefined);
              act("frame" + fromX(e.clientX));
            }
          }}
        >
          {[...b.known, b.end].map((v, i) => {
            const gap = i === b.missing;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${hourNames[frames === 2 ? 0 : 1][i]}${gap ? "缺少的线索" : ""}`}
                disabled={playhead !== undefined}
                data-move={"frame" + i}
                onClick={(e) => {
                  if (!e.detail) act("frame" + i);
                }}
                className={
                  (active === i ? "mz-scan " : "") +
                  (gap ? "mz-gap " : "") +
                  (gap && !missing && help ? "mz-point" : "")
                }
              >
                <span>{hourNames[frames === 2 ? 0 : 1][i]}</span>
                <strong>
                  {v === undefined
                    ? "?"
                    : i === 0 || i === frames
                      ? v
                      : sign(v)}
                  {gap && v !== undefined && <i>?</i>}
                </strong>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mz-clues">
        {canReplace ? (
          b.candidates.map((n, i) => (
            <button
              data-move={"event" + i}
              disabled={isVisiting}
              onClick={() => act("event" + i)}
              key={i}
              aria-pressed={b.pick === i}
            >
              <Fruit />
              {b.missing === 0 ? "原有" : n > 0 ? "收到" : "送出"}{" "}
              <b>{Math.abs(n)}</b>
            </button>
          ))
        ) : (
          <div className="mz-instruct">
            {isVisiting ? (
              <>
                <Sparkles /> {title}
              </>
            ) : (
              <>
                <Hand /> 点问号，或拖动时光轴
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const light = defineToy(lightGame, LightMaze);
export const time = defineToy(timeGame, Detective);
export const fruit = defineToy(fruitGame, Orchard);
