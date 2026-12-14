import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Delete,
  Hand,
  RotateCcw,
  Settings,
  Volume2,
} from "lucide-react";
import { art, regions, titleOf, zoneOf } from "./catalog";
import {
  blank,
  check,
  inRange,
  pathOf,
  routeKey,
  sign,
  solutions,
  type Pick,
  type Puzzle,
} from "./gameLogic";
import {
  currentPuzzle,
  submit,
  update,
  type Journal,
  type Run,
} from "./journal";
import { read, silence, sound } from "./sound";
import { Buddy, Pop } from "./World";

function Rail({ r, travel }: { r: Run; travel: number }) {
  const { q, pick } = r;
  const path = pathOf(q, pick.ids);
  const pos = path[travel] ?? q.start;
  const lo = Math.max(
    0,
    Math.floor((Math.min(q.start, q.target) - 9) / 10) * 10,
  );
  const hi = Math.min(
    100,
    Math.ceil((Math.max(q.start, q.target) + 9) / 10) * 10,
  );
  const x = (n: number) =>
    Math.max(0, Math.min(100, ((n - lo) / (hi - lo)) * 100)) + "%";
  const back = q.start > q.target;
  return (
    <div className="rail">
      <div className="sleepers" />
      <div className="ruler">
        {Array.from({ length: hi - lo + 1 }, (_, i) => (
          <i
            key={i}
            style={{ left: x(i + lo) }}
            className={i % 10 === 0 ? "tens" : i % 5 === 0 ? "five" : ""}
          >
            {i % 10 === 0 && <b>{i + lo}</b>}
          </i>
        ))}
      </div>
      <div
        className={"station " + (pos === q.target ? "arrived" : "")}
        style={{ left: x(q.target) }}
      >
        <img src={art("egg")} alt="蛋站" />
        <b>{q.target}</b>
      </div>
      <div
        className={"locomotive " + (back ? "back" : "")}
        style={{ left: x(pos) }}
      >
        <img src={art("train")} alt="矿车" />
        <b>{pos}</b>
      </div>
    </div>
  );
}

function Bridge({
  r,
  travel,
  buddy,
}: {
  r: Run;
  travel: number;
  buddy: number;
}) {
  const { q, pick } = r;
  return (
    <div className="bridge">
      <div className="log" style={{ width: (q.start / q.target) * 100 + "%" }}>
        {q.start}
      </div>
      {pick.ids.map((id, i) =>
        i < travel ? (
          <div
            className="log added"
            key={id}
            style={{ width: (q.cards[id] / q.target) * 100 + "%" }}
          >
            {q.cards[id]}
          </div>
        ) : null,
      )}
      <div className={r.solved ? "end arrived" : "end"}>
        <b>{q.target} 米</b>
      </div>
      <div
        className="crossing"
        style={{
          left:
            r.solved && travel === 2
              ? "95%"
              : Math.max((q.start / q.target) * 100 - 8, 0) + "%",
        }}
      >
        {r.solved && buddy === 0 ? (
          <span className="runner">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <img
                key={i}
                src={art("run" + i)}
                alt=""
                style={{ animationDelay: i * 0.12 + "s" }}
              />
            ))}
          </span>
        ) : (
          <Buddy id={buddy} joy={r.solved} />
        )}
      </div>
    </div>
  );
}

function Mechanism({
  r,
  zone,
  buddy,
  adjust,
  split,
}: {
  r: Run;
  zone: number;
  buddy: number;
  adjust: (n: number) => void;
  split: () => void;
}) {
  const { q } = r;
  if (q.skill === "share")
    return (
      <div className="chests">
        {Array.from({ length: q.target }, (_, i) => (
          <button
            key={i}
            disabled={r.solved}
            aria-label="每箱再放一颗"
            onClick={() => adjust(1)}
          >
            <img src={art(r.solved ? "chest" : "box")} alt="宝箱" />
            {r.pick.digits && <b>{r.pick.digits}</b>}
          </button>
        ))}
      </div>
    );
  const stage = r.solved ? (r.step === 2 ? 2 : 1) : r.step > 0 ? 1 : 0;
  const piece =
    zone === 4
      ? r.solved
        ? "open"
        : "gate"
      : zone === 3
        ? "boat"
        : zone === 2
          ? "shell" + stage
          : zone === 0
            ? "train"
            : "bag";
  const value = Number(r.pick.digits);
  const canSplit = ["chain", "reverse"].includes(r.q.skill) && !r.split;
  return (
    <div className={`mechanism mech${zone} ${r.solved ? "activated" : ""}`}>
      <Buddy id={buddy} joy={r.solved} />
      <img className="object" src={art(piece)} alt="" />
      {zone === 2 && (
        <div className="charge">
          <i style={{ height: value + "%" }} />
        </div>
      )}
      {zone === 3 && value > 0 && (
        <div className="cargo">
          {Array.from({ length: Math.floor(value / 10) }, (_, i) => (
            <span key={"t" + i}>10</span>
          ))}
          {Array.from({ length: value % 10 }, (_, i) => (
            <img key={"o" + i} src={art("diamond")} alt="" />
          ))}
        </div>
      )}
      {!r.solved && canSplit && (
        <button className="split secondary" onClick={split}>
          分步算
        </button>
      )}
      {!r.solved && !canSplit && (zone === 2 || zone === 3) && (
        <div className="adjust">
          {[10, 1, -10, -1].map((n) => (
            <button
              key={n}
              disabled={!inRange(value + n)}
              onClick={() => adjust(n)}
            >
              {sign(n)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Hint({
  r,
  close,
  more,
  voice,
}: {
  r: Run;
  close: () => void;
  more: () => void;
  voice: boolean;
}) {
  const { q, hint } = r;
  const share = q.skill === "share";
  const text = q.hints[hint - 1];
  const reverse =
    !r.split &&
    (q.skill === "reverse" ||
      (q.skill === "missing" && !q.equation.startsWith("□")));
  const from = reverse ? q.target : q.start;
  const parts = q.skill === "missing" && reverse ? [-q.start] : q.parts;
  const first = from + parts[0];
  const showMid = hint >= 2 && parts.length > 1 && !!parts[1];
  return (
    <Pop title="爸爸对讲机" close={close} className="hint">
      <div className="dad">
        <img src={art("radio")} alt="" />
        <p key={hint}>{text}</p>
      </div>
      {share ? (
        <div className="groups">
          {Array.from({ length: q.target }, (_, i) => (
            <div key={i}>
              {Array.from({ length: hint === 4 ? q.answer : 1 }, (_, n) => (
                <img key={n} src={art("diamond")} alt="" />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="jump" key={hint}>
          <b>{from}</b>
          <i>{hint > 1 ? sign(parts[0]) : "?"}</i>
          {showMid && (
            <>
              <b>{hint >= 3 ? first : " ? "}</b>
              <i>{hint >= 3 ? sign(parts[1]) : "?"}</i>
            </>
          )}
          <b>{q.cards.length ? q.target : hint === 4 ? q.answer : "?"}</b>
        </div>
      )}
      <div className="actions">
        {voice && (
          <button
            className="round"
            aria-label="重听提示"
            onClick={() => read(text)}
          >
            <Volume2 />
          </button>
        )}
        {hint < 4 && (
          <button className="secondary" onClick={more}>
            {hint === 3 ? "看演示" : "再提示"}
          </button>
        )}
        <button className="primary" onClick={close}>
          我来试试
        </button>
      </div>
    </Pop>
  );
}

function Tile({
  n,
  i,
  q,
  used,
  choose,
  locked,
  guide,
}: {
  n: number;
  i: number;
  q: Puzzle;
  used: boolean;
  choose: (i: number) => void;
  locked: boolean;
  guide: boolean;
}) {
  const start = useRef<[number, number] | null>(null);
  const dragged = useRef(false);
  const [shift, move] = useState<[number, number]>([0, 0]);
  const rail = q.skill === "rail";
  const label = rail ? sign(n) : String(n);
  return (
    <button
      className={`tile ${rail ? "ticket" : "plank"} ${used ? "used" : ""} ${n < 0 ? "minus" : ""}`}
      disabled={locked || used}
      aria-label={`${rail ? "车票" : "木板"} ${label}`}
      style={
        {
          "--length": n / Math.max(...q.cards),
          transform:
            shift[0] || shift[1]
              ? `translate(${shift[0]}px,${shift[1]}px)`
              : undefined,
          zIndex: shift[0] || shift[1] ? 8 : 1,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragged.current = false;
        start.current = [e.clientX, e.clientY];
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const dx = e.clientX - start.current[0],
          dy = e.clientY - start.current[1];
        if (Math.abs(dx) + Math.abs(dy) > 9) dragged.current = true;
        if (dragged.current) move([dx, dy]);
      }}
      onPointerCancel={() => {
        start.current = null;
        move([0, 0]);
      }}
      onPointerUp={(e) => {
        if (
          dragged.current &&
          start.current &&
          e.clientY < start.current[1] - 26
        )
          choose(i);
        start.current = null;
        move([0, 0]);
      }}
      onClick={(e) => {
        if (!dragged.current || !e.detail) choose(i);
      }}
    >
      {label}
      {guide && <Hand className="hand" fill="#ffecc1" />}
    </button>
  );
}

function feedback(r: Run) {
  const q = currentPuzzle(r);
  const { pick } = r;
  if (!q.cards.length) {
    const guess = Number(pick.digits);
    if (q.skill === "share")
      return guess * q.target > q.start
        ? "水晶不够啦，每箱少放一点。"
        : "还有水晶没分完，再分一轮试试。";
    if (Math.abs(guess - q.answer) === 10) return "个位对啦！检查一下十位。";
    if (q.skill === "reverse" || q.skill === "missing")
      return "把你填的数放回算式，两边一样多吗？";
    if (q.skill === "chain") return "可以点「分步算」，把任务分成两步。";
    if (q.skill === "sub" && guess > q.start)
      return "拿走了一些，剩下的应该更少。";
    if (q.skill === "add" && guess < q.start)
      return "又添了一些，合起来应该更多。";
    return "再想一想，也可以呼叫爸爸。";
  }
  const path = pathOf(q, pick.ids);
  if (!path.every(inRange)) return "开出轨道啦，换个顺序试试。";
  if (path[2] === q.target) return "这两张用过啦，试试另外一对！";
  if (q.skill === "bridge")
    return path[2] > q.target
      ? "桥太长啦，换块短木板。"
      : "桥还差一点，试试长木板。";
  return `到了 ${path[2]} 站，${path[2] > q.target ? "走到目标右边啦" : "还在目标左边"}。`;
}

type Props = {
  save: Journal;
  set: (s: Journal) => void;
  home: () => void;
  settings: () => void;
  next: () => void;
};
export default function Play({ save, set, home, settings, next }: Props) {
  const { active: level, voice, music, buddy } = save;
  const zone = zoneOf(level);
  const r = save.runs[level],
    { pick, solved, seeking } = r;
  const q = currentPuzzle(r);
  const card = !!q.cards.length;
  const rail = q.skill === "rail";
  const [busy, lock] = useState(false);
  const [wrong, warn] = useState(
    () =>
      !solved &&
      !!r.attempts &&
      (card ? pick.ids.length === 2 : !!pick.digits) &&
      !check(q, pick),
  );
  const [hint, showHint] = useState(false);
  const [travel, setTravel] = useState(solved || wrong ? 2 : 0);
  const timers = useRef<number[]>([]);
  const once = useRef(false);
  const follow = seeking ? "换个组合，找出第二种办法！" : q.story;
  const ready = card ? pick.ids.length === 2 : !!pick.digits;
  useEffect(() => {
    if (voice && !solved) {
      const intro = save.history.some((e) => e.skill === q.skill)
        ? ""
        : rail
          ? "小宝，帮我开火车去接恐龙蛋吧。"
          : q.skill === "bridge"
            ? "恐龙宝宝想过河。"
            : zone === 2
              ? "我们来孵一颗恐龙蛋。"
              : zone === 3
                ? "小船要出发啦。"
                : zone === 4
                  ? "打开石门，找找藏起来的恐龙。"
                  : "";
      read(intro + follow);
    }
    return () => {
      silence();
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const change = (p: Partial<Run>) => set(update(save, p));
  const select = (p: Pick) => {
    if (busy || solved) return;
    if (music) sound();
    setTravel(0);
    warn(false);
    change({ pick: p });
  };
  function choose(id: number) {
    if (pick.ids.includes(id)) return;
    select({
      ...blank(),
      ids: wrong || pick.ids.length === 2 ? [id] : [...pick.ids, id],
    });
  }
  const digit = (n: string) => {
    const digits = wrong || pick.digits === "0" ? n : pick.digits + n;
    if (digits.length <= 3 && Number(digits) <= 100)
      select({ ...blank(), digits });
  };
  const undo = () =>
    select(
      card
        ? { ...blank(), ids: pick.ids.slice(0, -1) }
        : { ...blank(), digits: pick.digits.slice(0, -1) },
    );
  function split() {
    const state = update(save, {
      split: 1,
      pick: blank(),
      hint: 0,
      demo: r.hint === 4,
    });
    set(state);
    warn(false);
    if (voice) read(currentPuzzle(state.runs[level]).story);
  }
  const ask = () => {
    const n = Math.min(4, r.hint + 1);
    change({ hint: n });
    showHint(true);
    if (voice) read(q.hints[n - 1]);
  };
  function go() {
    if (!ready || solved || busy || once.current) return;
    once.current = true;
    silence();
    lock(true);
    warn(false);
    const ms =
      card && !matchMedia("(prefers-reduced-motion:reduce)").matches ? 650 : 0;
    const valid =
      check(q, pick) &&
      (!seeking || routeKey(q, pick.ids) !== routeKey(q, r.first));
    if (card) {
      if (music) sound("go");
      setTravel(1);
      timers.current.push(window.setTimeout(() => setTravel(2), ms));
    }
    timers.current.push(
      window.setTimeout(() => {
        const result = submit(save);
        set(result);
        lock(false);
        once.current = false;
        if (music) sound(valid ? "win" : "again");
        if (valid) {
          if (voice) {
            if (r.split === 1)
              read("第一步成功！" + currentPuzzle(result.runs[level]).story);
            else
              read(
                "答对啦，小宝！",
                r.step === 0 ? "03" : r.step === 1 ? "07" : "04",
              );
          }
        } else {
          warn(true);
          if (voice) read(feedback(r));
          if (r.attempts >= 1 && !r.hint && !seeking) {
            set(update(result, { hint: 1 }));
            showHint(true);
            if (voice) read(q.hints[0]);
          }
        }
      }, 2 * ms),
    );
  }
  const pause = () => {
    silence();
    settings();
  };
  const skip = () => {
    silence();
    next();
  };
  const attr = { disabled: busy || solved };
  const title = level === 20 ? "水晶宝箱" : titleOf(level);
  return (
    <main
      className={`play zone${zone} ${card ? "cards" : "numeric"} ${solved ? "success" : ""}`}
    >
      <section
        className="land"
        style={{ backgroundImage: `url(${art("scene" + zone)})` }}
      >
        <div className="nav">
          <button className="round" onClick={home} aria-label="返回地图">
            <ChevronLeft />
          </button>
          <strong>
            {level < 20 && (
              <small>
                {zone + 1}-{(level % 4) + 1}
              </small>
            )}
            {title}
          </strong>
          <div className="progress" aria-label={`第${r.step + 1}题，共3题`}>
            {[0, 1, 2].map((i) => (
              <img
                key={i}
                className={
                  r.step > i || (r.step === i && (solved || seeking))
                    ? "won"
                    : ""
                }
                src={art("star")}
                alt=""
              />
            ))}
          </div>
          <button
            className="round"
            onClick={pause}
            disabled={busy}
            aria-label="设置"
          >
            <Settings />
          </button>
        </div>
        <div className="mission">
          <button
            aria-label="重听题目"
            onClick={() => read(solved ? "挑战成功！" : follow)}
          >
            <Volume2 />
          </button>
          <div aria-live="polite">
            {solved
              ? r.extra
                ? "第二种办法也成功了！"
                : card
                  ? "到达终点！"
                  : "答对啦！"
              : wrong
                ? feedback(r)
                : follow}
          </div>
        </div>
        {rail ? (
          <Rail r={r} travel={travel} />
        ) : card ? (
          <Bridge r={r} travel={travel} buddy={buddy} />
        ) : (
          <Mechanism
            r={r}
            zone={zone}
            buddy={buddy}
            split={split}
            adjust={(n) => {
              const val = Number(pick.digits) + n;
              if (inRange(val)) select({ ...blank(), digits: String(val) });
            }}
          />
        )}
      </section>
      <section className="console">
        <div className="formula">
          {!solved && (
            <button
              className="walkie"
              onClick={ask}
              disabled={busy}
              aria-label="爸爸对讲机"
            >
              <img src={art("radio")} alt="" />
              <span>提示</span>
            </button>
          )}
          {card ? (
            <div className="math">
              <b>{q.start}</b>
              {[0, 1].map((i) => {
                const n = q.cards[pick.ids[i]];
                return (
                  <button
                    key={i}
                    {...attr}
                    aria-label={`位置 ${i + 1}`}
                    className={n ? "filled" : "slot"}
                    onClick={() =>
                      select({
                        ...blank(),
                        ids: pick.ids.filter((_, k) => k !== i),
                      })
                    }
                  >
                    {n ? sign(n) : "?"}
                  </button>
                );
              })}
              <span>
                {wrong && pathOf(q, pick.ids)[2] !== q.target ? "≠" : "="}
              </span>
              <b>{q.target}</b>
            </div>
          ) : (
            <div
              className={
                "math " + (q.equation.split(" ").length > 5 ? "long" : "")
              }
            >
              {q.equation.split(" ").map((v, i) =>
                v === "□" ? (
                  <button
                    key={i}
                    className={pick.digits ? "filled" : "slot"}
                    aria-label="输入的数字"
                    {...attr}
                    onClick={() => select(blank())}
                  >
                    {pick.digits || "?"}
                  </button>
                ) : (
                  <b key={i}>{wrong && v === "=" ? "≠" : v}</b>
                ),
              )}
            </div>
          )}
          {!solved && (
            <button
              className="round reset"
              {...attr}
              aria-label="清空"
              onClick={() => select(blank())}
            >
              <RotateCcw />
            </button>
          )}
        </div>
        {solved ? (
          <div className="actions results">
            {card && !r.extra && solutions(q).length > 1 && (
              <button
                className="secondary"
                onClick={() => {
                  silence();
                  change({
                    pick: blank(),
                    solved: false,
                    seeking: true,
                    hint: 0,
                  });
                  setTravel(0);
                  if (voice) read("再找一种走法，收集水晶！");
                }}
              >
                <img src={art("diamond")} alt="" />
                再找一种
              </button>
            )}
            {r.extra && (
              <strong>
                <img src={art("diamond")} alt="" /> 水晶到手
              </strong>
            )}
            <button className="primary" onClick={skip}>
              {r.step === 2 ? "领取奖励" : "下一题"}
              <ArrowRight />
            </button>
          </div>
        ) : (
          <div className="inputs">
            {card ? (
              <div className="deck">
                {q.cards.map((n, i) => (
                  <Tile
                    key={i}
                    q={q}
                    n={n}
                    i={i}
                    used={pick.ids.includes(i)}
                    locked={busy}
                    choose={choose}
                    guide={
                      !save.history.length &&
                      !pick.ids.length &&
                      !r.attempts &&
                      i === 0
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="keys">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((n) => (
                  <button key={n} {...attr} onClick={() => digit(n)}>
                    {n}
                  </button>
                ))}
                <button aria-label="退格" {...attr} onClick={undo}>
                  <Delete />
                </button>
              </div>
            )}
            <div className="commit">
              <button
                className="primary"
                onClick={go}
                disabled={!ready || busy}
              >
                {busy
                  ? "出发啦"
                  : card
                    ? rail
                      ? "发车"
                      : "搭桥"
                    : r.split === 1
                      ? "第一步"
                      : (regions[zone]?.verb ?? "开箱")}
                <ArrowRight />
              </button>
              {seeking && (
                <button className="skip" disabled={busy} onClick={skip}>
                  先跳过
                </button>
              )}
            </div>
          </div>
        )}
      </section>
      {hint && (
        <Hint
          r={{ ...r, q }}
          close={() => {
            silence();
            showHint(false);
          }}
          more={ask}
          voice={voice}
        />
      )}
    </main>
  );
}
