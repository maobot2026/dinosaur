import {
  useState,
  useRef,
  useLayoutEffect,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  Undo2,
  Trash2,
  PenLine,
  Minus,
  Plus,
  Radio,
  PackageOpen,
  Truck,
} from "lucide-react";
import { art } from "../catalog";
import {
  type Pair,
  type Topic,
  type Question,
  type Bounds,
  validBus,
  busText,
  options,
  signed,
  legalPair,
  expr,
  bracket,
  questionText,
  pairExpr,
  pairResult,
  reducedTerms,
  nextPair,
  available,
  answer,
} from "./math";
import type { Work } from "./course";

const lessons: Record<Topic, string[][]> = {
  train: [
    ["找朋友", "哪两节车能拼成整十？"],
    ["先看 9", "9 加几就能凑成 10？"],
    ["可以隔着找", "9 和 1，2 和 8，各拼成 10。"],
    ["别忘了 5", "10 ＋ 10 ＋ 5 ＝ 25"],
  ],
  factory: [
    ["十颗变一根", "10 根长条能拼成一整板。"],
    ["先看个位", "36 有 6 颗，24 有 4 颗。"],
    ["多了一根！", "3 根 ＋ 2 根 ＋ 新的 1 根 ＝ 6 根"],
    ["十根就是一百", "47 ＋ 53 ＝ 100，再加 60 ＝ 160"],
  ],
  bus: [
    ["不多于 8", "最多 8 只，刚好 8 只也可以。"],
    ["试试 7、8、9", "7 只和 8 只可以，9 只超了。"],
    ["不少于 6", "至少 6 只，6 只和 7 只都可以。"],
    ["同时满足", "6、7、8 只都能出发！"],
  ],
  cave: [
    ["谁先算？", "有小括号，先算里面。"],
    ["没有括号", "24 − 8 ＋ 2 ＝ 16 ＋ 2 ＝ 18"],
    ["有了小括号", "先算 8 ＋ 2 ＝ 10"],
    ["再算外面", "24 − 10 ＝ 14，结果变了！"],
  ],
  park: [
    ["一起看车牌", "加号开进来，减号开出去。"],
    ["先找一样的个位", "67 和 27 的个位都是 7。"],
    ["先开走 27", "67 − 27 ＝ 40"],
    ["再加剩下的", "40 ＋ 35 ＝ 75"],
  ],
  ship: [
    ["两张卸货单", "要从 86 颗水晶里卸两次货。"],
    ["两次都是拿走", "卸 37 颗，再卸 23 颗。"],
    ["合起来用加法", "86 − (37 ＋ 23) ＝ 86 − 60"],
    ["一起卸下六箱", "86 − 60 ＝ 26"],
  ],
  radio: [
    ["用耳朵算", "先听一个数，把它记在心里。"],
    ["第一声", "先记住 8。"],
    ["第二声", "8 ＋ 5 ＝ 13，现在记住 13。"],
    ["第三声", "13 − 3 ＝ 10，填上 10。"],
  ],
  cup: [
    ["决赛运动会", "视算、听算、笔算和数感应用"],
    ["先观察", "找一找能凑整的数。"],
    ["用好草稿", "圈数、连线，写下中间结果。"],
    ["准备好啦", "交卷后一起看讲解。"],
  ],
};
export function Blocks({ n }: { n: number }) {
  const parts = [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10];
  return (
    <div className="cc-blocks" role="img" aria-label={n + "块积木"}>
      {parts.map(
        (count, k) =>
          count > 0 && (
            <span key={k} className={["cc-plate", "cc-rods", "cc-ones"][k]}>
              {Array.from({ length: count }, (_, i) => (
                <i key={i} style={{ animationDelay: i * 55 + "ms" }} />
              ))}
            </span>
          ),
      )}
      <b>{n}</b>
    </div>
  );
}
function Track({
  ns,
  focus = [],
  waiting,
}: {
  ns: number[];
  focus?: number[];
  waiting?: boolean;
}) {
  return (
    <div className="cc-rail">
      <img src={art("train")} alt="" />
      {ns.map((n, i) => (
        <span key={i} className={focus.includes(i) ? "beam" : ""}>
          {n}
        </span>
      ))}
      {waiting && <i>?</i>}
    </div>
  );
}
export function Bus({ n, drive = false }: { n: number; drive?: boolean }) {
  return (
    <div className={"cc-bus" + (drive ? " departing" : "")}>
      <span className="cc-windscreen">
        <img src={art("dino0")} alt="" />
      </span>
      <div className="cc-seats">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i}>
            {i < n && <img src={art("dino" + (1 + (i % 11)))} alt="" />}
          </span>
        ))}
      </div>
      <strong>{n}</strong>
      <i />
      <i />
    </div>
  );
}
function Range({ b, help }: { b: Bounds; help: boolean }) {
  return (
    <div className="cc-range">
      {options(b).map((n) => (
        <span key={n} className={!help ? "" : validBus(b, n) ? "yes" : "no"}>
          {n}
          {help && (validBus(b, n) ? "✓" : "×")}
        </span>
      ))}
    </div>
  );
}
function Dock({ n, load }: { n: number; load: number }) {
  const [lifted, setLifted] = useState(false);
  return (
    <div className={"cc-dock" + (lifted ? " lifted" : "")}>
      <img src={art("boat")} alt="" />
      <b>原有 {n} 颗</b>
      <strong>
        {Array.from({ length: Math.floor((n - load) / 10) }, (_, i) => (
          <span key={i}>10</span>
        ))}
        ＋{n % 10}
      </strong>
      <div className="cc-crates">
        <i />
        {Array.from({ length: load / 10 }, (_, i) => (
          <span key={i}>
            <img src={art("box")} alt="" />
            10
          </span>
        ))}
      </div>
      <button className="cc-go" onClick={() => setLifted(!lifted)}>
        <PackageOpen />
        {lifted ? "放回" : "吊走"} {load / 10} 箱
      </button>
    </div>
  );
}
function Ship({ n, load, done }: { n: number; load?: number; done?: boolean }) {
  return (
    <div className={"cc-boat" + (done ? " depart" : "")}>
      <img src={art("boat")} alt="" />
      <b>{n} 颗</b>
      <div>
        {Array.from({ length: Math.floor(n / 10) }, (_, i) => (
          <span key={i}>
            <img src={art("box")} alt="" />
            10
          </span>
        ))}
        {n % 10 !== 0 && <strong>+{n % 10}</strong>}
      </div>
      {!!load && (
        <section>
          <PackageOpen />−{load}
        </section>
      )}
    </div>
  );
}
function Garage({
  nums,
  pick,
}: {
  nums: number[];
  pick?: (i: number) => void;
}) {
  return (
    <div className="cc-cars">
      {nums.map((n, i) =>
        pick ? (
          <button
            key={i}
            className={n < 0 ? "out" : ""}
            onClick={() => pick(i)}
          >
            <Truck />
            {signed(n, i)}
          </button>
        ) : (
          <span key={i} className={n < 0 ? "out" : ""}>
            <Truck />
            {signed(n, i)}
          </span>
        ),
      )}
    </div>
  );
}
function Gate({ children }: { children: ReactNode }) {
  return (
    <div className="cc-gate">
      <span>{children}</span>
    </div>
  );
}
export function Demo({ id, w }: { id: Topic; w: Work }) {
  const k = w.slide,
    ns = w.q.nums,
    [title, line] = lessons[id][k];
  const b: Bounds = {
    start: 0,
    task: "ride",
    object: "恐龙",
    rules:
      k === 3
        ? [
            ["ge", 6],
            ["le", 8],
          ]
        : k === 2
          ? [["ge", 6]]
          : [["le", 8]],
  };
  return (
    <div className="cc-demo" key={k}>
      <h2>{title}</h2>
      <div className="cc-show">
        {id === "train" && (
          <>
            <Track
              ns={k < 2 ? ns : k === 2 ? [10, 10, 5] : [25]}
              focus={k === 1 ? [0, 3] : []}
            />
            <strong>
              {
                [
                  "9＋2＋5＋1＋8",
                  "9 ＋ ? ＝ 10",
                  "(9＋1) ＋ (2＋8) ＋ 5",
                  "20 ＋ 5 ＝ 25",
                ][k]
              }
            </strong>
          </>
        )}
        {id === "factory" && (
          <>
            <div className="cc-parts">
              {(k === 0
                ? [1, 10, 100]
                : k === 1
                  ? [36, 24]
                  : k === 2
                    ? [50, 10]
                    : [60, 100]
              ).map((v) => (
                <Blocks key={v} n={v} />
              ))}
            </div>
            <strong>
              {
                [
                  "1 → 10 → 100",
                  "6 ＋ 4 ＝ 10",
                  "50 ＋ 10 ＝ 60",
                  "60 ＋ 100 ＝ 160",
                ][k]
              }
            </strong>
          </>
        )}
        {id === "bus" && (
          <>
            <Bus n={[8, 9, 6, 7][k]} />
            <Range b={b} help />
          </>
        )}
        {id === "cave" && (
          <Gate>
            {["24 − (8 ＋ 2)", "24 − 8 ＋ 2", "24 − (8 ＋ 2)", "24 − 10"][k]}
          </Gate>
        )}
        {id === "park" && (
          <>
            <Garage nums={k < 2 ? [67, 35, -27] : k === 2 ? [40, 35] : [75]} />
            <strong>{["67 ＋ 35 − 27", "67 − 27", "40 ＋ 35", "75"][k]}</strong>
          </>
        )}
        {id === "ship" && (
          <>
            <Ship n={k === 3 ? 26 : 86} load={k === 3 ? 60 : 0} />
            <strong>
              {
                [
                  "86 − 37 − 23",
                  "37 ＋ 23",
                  "86 − (37 ＋ 23)",
                  "86 − 60 ＝ 26",
                ][k]
              }
            </strong>
          </>
        )}
        {id === "radio" && (
          <>
            <Radio size={54} />
            <strong>{["🎧", "8", "8 ＋ 5 → 13", "13 − 3 → 10"][k]}</strong>
          </>
        )}
      </div>
      <div className="cc-script">
        <img alt="" src={art("dino0")} />
        <span>{line}</span>
      </div>
    </div>
  );
}
export function BusPlay({
  w,
  update,
  hint,
  exam,
  send,
}: {
  w: Work;
  update: (v: Partial<Work>) => void;
  hint: number;
  exam: boolean;
  send: () => void;
}) {
  const b = w.q.bus!,
    n = w.choice ?? b.start,
    select = b.task === "select",
    ride = b.task === "ride";
  return (
    <div className="cc-busplay">
      <h2>{busText(b)}</h2>
      {select ? (
        <div className="cc-choices">
          {options(b).map((x) => (
            <button
              key={x}
              data-num={x}
              aria-pressed={w.selected.includes(x)}
              className={hint >= 3 && validBus(b, x) ? "beam" : ""}
              onClick={() =>
                update({
                  selected: w.selected.includes(x)
                    ? w.selected.filter((v) => v !== x)
                    : [...w.selected, x],
                })
              }
            >
              {!exam &&
                (b.object === "水果" ? "🍎" : <img src={art("egg")} alt="" />)}
              {x}
            </button>
          ))}
        </div>
      ) : (
        !exam && <Bus n={n} />
      )}
      {ride && (
        <>
          <Range b={b} help={hint >= 2} />
          <div className="cc-row">
            <button disabled={n <= 0} onClick={() => update({ choice: n - 1 })}>
              <Minus />
              下车
            </button>
            <strong>{n} 只</strong>
            <button
              disabled={n >= 14}
              onClick={() => update({ choice: n + 1 })}
            >
              <Plus />
              上车
            </button>
          </div>
        </>
      )}
      {b.task !== "more" && (
        <button
          className="cc-go"
          disabled={select && !w.selected.length}
          onClick={send}
        >
          {ride ? "发车" : exam ? "交答案" : "选好啦"}
          <ArrowRight />
        </button>
      )}
    </div>
  );
}

export function Parts({ q, p }: { q: Question; p: Pair }) {
  const [join, setJoin] = useState(false);
  const vals = p.map((i) => Math.abs(q.nums[i]));
  const tens = Math.floor(vals[0] / 10) + Math.floor(vals[1] / 10);
  return (
    <div className="cc-parts">
      {join ? (
        <>
          <Blocks n={tens * 10} />
          <span>＋</span>
          <div className="cc-combine">
            {Array.from({ length: 10 }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    "--source": i < vals[0] % 10 ? -1 : 1,
                    "--order": i,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <Blocks n={vals[0]} />
          <span>＋</span>
          <Blocks n={vals[1]} />
        </>
      )}
      <div>
        <strong>
          {vals[0] % 10} ＋ {vals[1] % 10} ＝ 10
          {join && <small>原有 {tens} 根，再拼 1 根</small>}
        </strong>
        <button className="cc-go" onClick={() => setJoin(!join)}>
          {join ? "再拆开" : "拼成一根"}
        </button>
      </div>
    </div>
  );
}

export function Toy({
  w,
  pick,
  highlight,
  undo,
  direct,
}: {
  w: Work;
  pick: (ids: number[]) => void;
  highlight: number;
  undo: () => void;
  direct: () => void;
}) {
  const q = w.q,
    k = q.kind,
    ns = q.nums;
  const next = nextPair(q, w.pairs),
    active = available(q, w.pairs);
  const selected = w.selected,
    pair = selected.length === 2 ? (selected as Pair) : undefined;
  const open = !w.direct && !!next;
  const nums = reducedTerms(q, w.pairs);
  const tip =
    selected.length === 1
      ? active.find((j) => legalPair(q, selected[0], j))
      : next?.[0];
  const last = w.pairs.at(-1);
  const scene = useRef<HTMLDivElement>(null);
  const previous = useRef(w.pairs.length);
  useLayoutEffect(() => {
    const added = w.pairs.length > previous.current;
    previous.current = w.pairs.length;
    const root = scene.current;
    if (
      !added ||
      !last ||
      !root ||
      k !== "train" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const wagon = root.querySelector<HTMLElement>(
      ".cc-rail span:last-of-type",
    )!;
    const target = wagon.getBoundingClientRect();
    const ghosts = last.map((id, i) => {
      const button = root.querySelector<HTMLElement>(`[data-piece="${id}"]`)!;
      const r = button.getBoundingClientRect(),
        ghost = document.createElement("div");
      ghost.textContent = String(ns[id]);
      ghost.className = "cc-ghost";
      ghost.style.left = r.left + r.width / 2 + "px";
      ghost.style.top = r.top + r.height / 2 + "px";
      document.body.append(ghost);
      const x = target.left + target.width / 2 - r.left - r.width / 2,
        y = target.top + target.height / 2 - r.top - r.height / 2;
      ghost.animate(
        [
          { transform: "translate(-50%,-50%)" },
          {
            transform: `translate(calc(-50% + ${x * 0.6 + (i ? 25 : -25)}px),calc(-50% + ${y - 24}px))`,
            offset: 0.6,
          },
          {
            transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.6)`,
            opacity: 0,
          },
        ],
        { duration: 660, easing: "ease-out", fill: "forwards" },
      ).onfinish = () => ghost.remove();
      return ghost;
    });
    return () => ghosts.forEach((el) => el.remove());
  }, [w.pairs.length]);
  const drag = useRef<number | null>(null);
  const justDragged = useRef(false);
  const [over, setOver] = useState(-1);
  function hoverAt(x: number, y: number) {
    const hit = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-piece]");
    return hit ? Number(hit.dataset.piece) : -1;
  }
  const bracketStart =
    k !== "cave"
      ? -1
      : q.place === undefined
        ? 1
        : pair
          ? Math.min(...pair)
          : -1;
  const tails = k === "factory" || k === "park";
  return (
    <div ref={scene} className={"cc-toy cc-" + k}>
      <div className="cc-visual" key={w.pairs.length}>
        {k === "train" && (
          <Track
            ns={w.pairs.map((p) => pairResult(q, p))}
            waiting={!!next && !w.direct}
          />
        )}
        {k === "factory" && (
          <>
            {pair ? (
              <Parts key={pair.join()} q={q} p={pair} />
            ) : last ? (
              <div className="cc-parts">
                {w.pairs.map((p, i) => (
                  <Blocks key={i} n={pairResult(q, p)} />
                ))}
                {w.pairs.some((p) => pairResult(q, p) >= 100) && (
                  <small>10 根 ＝ 1 板</small>
                )}
              </div>
            ) : (
              <div className="cc-parts">
                {ns.map((n, i) => (
                  <Blocks key={i} n={n} />
                ))}
              </div>
            )}
          </>
        )}
        {k === "ship" &&
          (last ? (
            <Dock n={ns[0]} load={pairResult(q, last)} />
          ) : (
            <Ship n={ns[0]} />
          ))}
        {k === "park" && (
          <Garage
            nums={nums}
            pick={open && !last ? (i) => pick([i]) : undefined}
          />
        )}
        {k === "cave" && (
          <Gate>
            {last
              ? expr(nums)
              : q.place === undefined
                ? bracket(ns, 1)
                : pair
                  ? bracket(ns, Math.min(...pair)) + " → " + q.target
                  : "（ ? ） → " + q.target}
          </Gate>
        )}
      </div>
      <div className={"cc-pieces" + (ns.length >= 7 ? " many" : "")}>
        {ns.map((v, i) => {
          const used = !active.includes(i);
          const match = used ? w.pairs.findIndex((p) => p.includes(i)) : -1;
          const glow =
            open &&
            !pair &&
            ((highlight >= 1 && tip === i) ||
              (highlight >= 2 && !selected.length && next?.includes(i)));
          return (
            <button
              key={i}
              data-piece={i}
              aria-pressed={selected.includes(i) || over === i}
              disabled={used || !open}
              className={
                (glow ? "beam " : "") +
                (v < 0 && k !== "cave" ? "negative " : "") +
                (used ? "used" : "")
              }
              style={{ "--cc-code": String(match * 63) } as CSSProperties}
              onPointerDown={(e) => {
                justDragged.current = false;
                if (e.isPrimary && !pair) {
                  drag.current = i;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }
              }}
              onPointerMove={(e) => {
                if (drag.current === i) {
                  const j = hoverAt(e.clientX, e.clientY);
                  setOver(j === i ? -1 : j);
                }
              }}
              onPointerCancel={() => {
                drag.current = null;
                setOver(-1);
              }}
              onPointerUp={(e) => {
                if (drag.current !== i) return;
                const j = hoverAt(e.clientX, e.clientY);
                drag.current = null;
                setOver(-1);
                if (j !== i && j >= 0 && active.includes(j)) {
                  justDragged.current = true;
                  pick([i, j]);
                }
              }}
              onClick={(e) => {
                if (!e.detail || !justDragged.current) pick([i]);
              }}
            >
              {tails && Math.abs(v) >= 10 ? (
                <>
                  {signed(v, i).slice(0, -1)}
                  <em>{Math.abs(v) % 10}</em>
                </>
              ) : bracketStart === 1 && i === 1 ? (
                <>
                  <b className="cc-outside">{v < 0 ? "−" : "+"}</b>(
                  {Math.abs(v)}
                </>
              ) : (
                <>
                  {bracketStart === i ? "(" : ""}
                  {signed(v, i)}
                  {bracketStart >= 0 && i === bracketStart + 1 ? ")" : ""}
                </>
              )}
              {used && <small>{match + 1}</small>}
            </button>
          );
        })}
      </div>
      {!!w.pairs.length && (
        <div className="cc-fold">
          {w.pairs.map((p, i) => (
            <span key={i}>
              {pairExpr(q, p)}＝{pairResult(q, p)}
            </span>
          ))}
        </div>
      )}
      <div className="cc-row">
        <button
          className="cc-sub"
          onClick={undo}
          disabled={!w.pairs.length && !selected.length && !w.direct}
        >
          <Undo2 />
          退一步
        </button>
        {open && !pair ? (
          <>
            <strong>
              {selected.length
                ? `${bracketStart === 1 && selected[0] === 1 ? Math.abs(ns[1]) : signed(ns[selected[0]], selected[0])} 和谁？`
                : k === "ship"
                  ? "两张卸货单"
                  : q.place !== undefined
                    ? "放入小括号"
                    : "先选两个数"}
            </strong>
            {q.place === undefined && (
              <button className="cc-sub" onClick={direct}>
                直接算
              </button>
            )}
          </>
        ) : (
          <strong>
            {w.direct ? questionText(q) : pair ? pairExpr(q, pair) : expr(nums)}{" "}
            ＝ ?
          </strong>
        )}
      </div>
    </div>
  );
}
export function ResultPicture({ q }: { q: Question }) {
  const a = answer(q);
  if (q.kind === "ship") return <Ship n={a} done />;
  if (q.kind === "factory")
    return (
      <div className="cc-parts">
        <Blocks n={a} />
      </div>
    );
  if (q.kind === "train") return <Track ns={[a]} />;
  if (q.kind === "park") return <Garage nums={[a]} />;
  return null;
}
export function Pad({
  digits,
  change,
  send,
  exam = false,
}: {
  digits: string;
  change: (s: string) => void;
  send: () => void;
  exam?: boolean;
}) {
  return (
    <div className="cc-pad">
      <output>{digits || "?"}</output>
      <div>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
          <button
            key={n}
            data-key={n}
            onClick={() => {
              if (digits.length < 3)
                change(digits === "0" ? String(n) : digits + n);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        aria-label="退格"
        disabled={!digits}
        onClick={() => change(digits.slice(0, -1))}
      >
        ⌫
      </button>
      <button
        className="cc-go"
        aria-label={exam ? "交答案" : "确认"}
        disabled={!digits}
        onClick={send}
      >
        <Check />
      </button>
    </div>
  );
}
export function Paper({ q }: { q: Question }) {
  const [lines, setLines] = useState<string[]>([]);
  const ink = useRef<number | undefined>(undefined);
  return (
    <div className="cc-paper">
      <strong>{questionText(q)} ＝</strong>
      <span>
        <PenLine /> 圈数 · 连线 · 写草稿
      </span>
      <svg
        viewBox="0 0 1000 400"
        preserveAspectRatio="none"
        aria-label="草稿纸"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          const { left, top, width, height } =
            e.currentTarget.getBoundingClientRect();
          e.currentTarget.setPointerCapture(e.pointerId);
          ink.current = e.pointerId;
          setLines((l) => [
            ...l,
            "M" +
              (1000 * (e.clientX - left)) / width +
              " " +
              (400 * (e.clientY - top)) / height,
          ]);
        }}
        onPointerMove={(e) => {
          if (ink.current !== e.pointerId) return;
          const r = e.currentTarget.getBoundingClientRect();
          setLines((l) => [
            ...l.slice(0, -1),
            l.at(-1) +
              " L" +
              Math.round(((e.clientX - r.x) * 1000) / r.width) +
              " " +
              Math.round(((e.clientY - r.y) * 400) / r.height),
          ]);
        }}
        onLostPointerCapture={() => {
          ink.current = undefined;
        }}
      >
        {lines.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="#2963bb"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <button
        aria-label="撤回一笔"
        onClick={() => setLines((l) => l.slice(0, -1))}
      >
        <Undo2 />
      </button>
      <button aria-label="清空草稿" onClick={() => setLines([])}>
        <Trash2 />
      </button>
    </div>
  );
}
