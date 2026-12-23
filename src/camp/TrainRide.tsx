import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Delete,
  Lightbulb,
  RotateCcw,
  Settings,
  Undo2,
  Volume2,
} from "lucide-react";
import { read, silence, sound, toySound } from "../sound";
import { art } from "../catalog";
import type { ChallengeProps } from "./Challenge";
import { answer, legalPair, sum } from "./math";
import { setRun, submit, type Work } from "./course";
import {
  station,
  directions,
  trainHint,
  rideReplay,
  storeLoad,
  undoTrain,
  type Direction,
  type Station,
} from "./train";
import { TrainScene, Tickets } from "./TrainScene";
import "./train.css";

// This clock stops with settings, a hidden tab or an unmounted ride. Callback
// changes (for example a saved preference) don't restart the transition.
function useRideClock(
  name: string,
  ms: number,
  paused: boolean,
  callback: () => void,
) {
  const fn = useRef(callback);
  useLayoutEffect(() => {
    fn.current = callback;
  });
  const remaining = useRef(ms);
  useEffect(() => {
    remaining.current = ms;
  }, [name, ms]);
  useEffect(() => {
    if (paused || !ms) return;
    const start = performance.now(),
      timer = window.setTimeout(() => fn.current(), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - start),
      );
    };
  }, [name, ms, paused]);
}
// Move the same row into its smaller position when the keypad slides in.
function useDeckMotion(layout: string) {
  const ref = useRef<HTMLElement>(null);
  const sizes = useRef(
    new Map<Element, { x: number; y: number; width: number; height: number }>(),
  );
  useLayoutEffect(() => {
    const nodes =
      ref.current!.querySelectorAll<HTMLElement>(".rt-sum,.rt-math");
    for (const node of nodes) {
      const before = sizes.current.get(node);
      const now = {
        x: node.offsetLeft + node.offsetWidth / 2,
        y: node.offsetTop + node.offsetHeight / 2,
        width: node.offsetWidth,
        height: node.offsetHeight,
      };
      sizes.current.set(node, now);
      if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches)
        continue;
      const scale = node.classList.contains("rt-sum")
        ? before.width / now.width
        : 1;
      node.animate(
        [
          {
            transform: `translate(${before.x - now.x}px,${before.y - now.y}px) scale(${scale})`,
          },
          { transform: "none" },
        ],
        { duration: 450, easing: "cubic-bezier(.2,.76,.22,1)" },
      );
    }
    const reset = () => sizes.current.clear();
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, [layout]);
  return ref;
}
type Feedback = Direction & { wrong?: number };
export function TrainRide({
  run,
  data,
  track,
  voice,
  music,
  trial,
  change,
  paused: panel,
  settings,
  next,
  back,
}: ChallengeProps) {
  const saved = run.work,
    phase = run.list[run.index].phase;
  const [frame, watch] = useState(-1),
    replay = frame >= 0;
  const movie = useMemo(() => (saved.done ? rideReplay(saved) : []), [saved]);
  const w = replay ? movie[frame].work : saved;
  const { q, pairs, selected } = w;
  const b = station(w, replay ? "demo" : phase);
  const [tip, tell] = useState<Feedback>();
  const [level, guide] = useState(0);
  const [leaving, depart] = useState(false);
  const [coupling, roll] = useState(false);
  const [returning, reverse] = useState(false);
  const [hidden, hide] = useState(document.hidden);
  const paused = hidden || panel;
  const started = useRef(0),
    previous = useRef(saved.elapsed);
  const duration = () =>
    Math.round(
      previous.current +
        (started.current ? performance.now() - started.current : 0),
    );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const entering = useRef(true);
  const { step } = b;
  const loading = step === "join" || step === "load";
  const busy = loading || coupling || b.running || returning;
  const frozen = busy || leaving || replay || paused;
  const key = [
    step,
    ...pairs.flat(),
    "s",
    ...selected,
    "l",
    ...b.loose,
    "c",
    ...b.counted,
  ].join("-");
  const current = directions(w, b, phase);
  const cue = tip ?? current;
  const [waiting, point] = useState(false);
  const countMode = step === "count" || step === "tens";
  const pad = step === "total" || step === "tens";
  const deck = useDeckMotion(
    w.done ? "done" : pad && !replay ? "pad" : "tickets",
  );
  const carry = useRef<DOMRect | undefined>(undefined);
  useLayoutEffect(() => {
    const start = carry.current;
    const el = deck.current?.querySelector<HTMLElement>(".rt-addend");
    if (step === "total" && start && el && !reduced) {
      const end = el.getBoundingClientRect();
      const dx = start.left + start.width / 2 - end.left - end.width / 2,
        dy = start.top + start.height / 2 - end.top - end.height / 2;
      el.animate(
        [
          { transform: `translate(${dx}px,${dy}px)`, background: "#ffcf56" },
          {
            transform: `translate(${dx / 2}px,${dy / 2 - 18}px)`,
            background: "#ffed94",
          },
          { transform: "none", background: "transparent" },
        ],
        { duration: 680, easing: "ease-in-out" },
      );
    }
    carry.current = undefined;
  }, [step]);
  function addRemainder() {
    carry.current = deck.current
      ?.querySelector(".rt-subtotal")
      ?.getBoundingClientRect();
    commit({
      ...w,
      digits: "",
      train: {
        loose: b.loose,
        counted: b.cars.map((_, i) => i),
        tensDone: true,
      },
    });
  }
  const index = run.list
    .slice(0, run.index + 1)
    .filter((t) => t.kind === "train").length;
  const tasks = run.list.filter((t) => t.kind === "train").length;
  const last = run.index === run.list.length - 1;
  const stationNames = [
    "一起装车",
    "再试一次",
    "自己找朋友",
    "挑战 20",
    "长串挑战",
  ];
  const hintPair = b.pair && level >= 2 && step === "pick";
  let glow: number[] = [];
  if (!frozen) {
    if (hintPair) glow = b.pair!;
    else if (cue.point !== undefined) glow = [cue.point];
    else if (waiting && b.guided && step === "fill")
      glow = b.partners.slice(0, 1);
  }
  useEffect(() => {
    const onChange = () => hide(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      silence();
    };
  }, []);
  useEffect(() => {
    if (paused || saved.done) {
      if (started.current) {
        previous.current = duration();
        started.current = 0;
      }
      if (paused) silence();
    } else if (!started.current) started.current = performance.now();
  }, [paused, saved.done]);
  function narrate() {
    if (!voice || paused || leaving) return;
    // A direct trial link may open before the browser permits audio. Don't queue
    // the first instruction to play over the child's first tap.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive)
      return;
    if (replay) {
      if (step === "join" || step === "count" || frame === 0)
        read(frame === 0 ? "railAgain" : current.voice);
      else if (step === "load" || step === "fill") read("campN" + b.amount);
      return;
    }
    if (cue.voice === "railDadShow") read(cue.voice, "campN" + b.goal);
    else if (cue.voice) read(cue.voice);
  }
  useEffect(() => {
    if (paused || leaving || coupling) return;
    // Delay the explanation until the crystals have started moving.
    const ms = tip
      ? 0
      : entering.current
        ? 420
        : loading
          ? 370
          : step === "fill"
            ? 330
            : 55;
    entering.current = false;
    const id = window.setTimeout(narrate, ms);
    return () => window.clearTimeout(id);
  }, [key, frame, paused, coupling, tip, leaving, voice]);
  useRideClock(
    "hint" + key,
    step === "fill" && b.guided ? 4300 : 0,
    paused || replay,
    () => point(true),
  );
  useRideClock(
    "wrong" + key + ":" + w.errors,
    tip?.wrong !== undefined ? (tip.voice === "railLater" ? 4600 : 3300) : 0,
    paused,
    () => tell(undefined),
  );
  useRideClock("movie" + frame, replay ? movie[frame].ms : 0, paused, () =>
    watch(frame + 1 === movie.length ? -1 : frame + 1),
  );
  useRideClock(
    "couple" + key,
    coupling ? (reduced ? 120 : 590) : 0,
    paused,
    () => roll(false),
  );
  useRideClock(
    "join" + key,
    !replay && loading ? (step === "join" ? 2350 : 1100) : 0,
    paused,
    () => {
      if (music) toySound("train", "couple");
      roll(true);
      commit(storeLoad(w));
    },
  );
  useRideClock("count" + key, !replay && b.running ? 1200 : 0, paused, () =>
    addRemainder(),
  );
  useRideClock("undo", returning ? 490 : 0, paused, () => {
    reverse(false);
    commit(undoTrain(w));
  });
  useRideClock("leave", leaving ? (reduced ? 240 : 1520) : 0, paused, () =>
    next(data),
  );
  function save(work: Work) {
    change(
      setRun(data, track, { ...run, work: { ...work, elapsed: duration() } }),
    );
  }
  function commit(work: Work) {
    tell(undefined);
    guide(0);
    point(false);
    save(work);
  }
  function wrong(feedback: Feedback, reason: string, base = w) {
    tell(feedback);
    save({ ...base, digits: "", errors: w.errors + 1, reason });
  }
  function pick(i: number, j?: number) {
    if (frozen || w.done || !b.remaining.includes(i)) return;
    if (music) sound("tap");
    if (!b.pair) {
      commit({ ...w, selected: [i] });
      return;
    }
    if (j === undefined && b.first === i) {
      undo();
      return;
    }
    const first = j === undefined ? b.first : i,
      second = j ?? i;
    if (first === undefined) {
      if (!b.remaining.some((t) => legalPair(q, i, t))) {
        tell({
          words: `${q.nums[i]} 暂时没搭档，先留着`,
          voice: "railLater",
          wrong: i,
        });
        return;
      }
      commit({ ...w, selected: [i] });
      return;
    }
    if (!legalPair(q, first, second)) {
      const missing = 10 - (q.nums[first] % 10),
        units = q.nums[second] % 10;
      const mate = b.remaining.find((t) => legalPair(q, first, t));
      if (mate === undefined) {
        wrong(
          {
            words: "先换一个数试试",
            voice: "railLater",
            wrong: first,
            point: b.pair[0],
          },
          "暂留未配对的数",
          { ...w, selected: [] },
        );
        return;
      }
      const extra = units > missing;
      const which = q.nums[second] > 9 ? "个位" : "";
      const guided = w.errors >= 1;
      wrong(
        {
          words: extra
            ? `${which}多了 ${units - missing} 颗，换一个数`
            : `${which}还差 ${missing - units} 颗，换一个数`,
          voice: extra ? "railOver" : "railShort",
          wrong: second,
          point: guided ? mate : undefined,
        },
        "凑十配对",
        { ...w, selected: [first] },
      );
      return;
    }
    if (music) sound("go");
    commit({ ...w, selected: [first, second] });
  }
  function count(i: number) {
    if (frozen || !countMode || b.counted.includes(i)) return;
    const counted = [...b.counted, i];
    if (music) sound("tap");
    if (step === "tens" && voice)
      read("campN" + sum(counted.map((k) => b.cars[k])));
    commit({
      ...w,
      train: { loose: b.loose, counted },
      help: step === "tens" ? Math.max(1, w.help) : w.help,
    });
  }
  function hint() {
    if (frozen || w.done) return;
    const n = Math.min(3, level + 1);
    guide(n);
    const h = trainHint(w, b, n);
    if (n === 3 && pad) {
      tell({
        words: `${equationTerms(b).join(" ＋ ")} ＝ ${b.goal}`,
        voice: "railDadShow",
      });
    } else tell(h);
    save({ ...w, help: Math.max(n, w.help) });
  }
  function input(digit: string) {
    if (frozen || !pad) return;
    if (music) sound("tap");
    if (tip?.wrong !== undefined) tell(undefined);
    const digits =
      digit === "back"
        ? w.digits.slice(0, -1)
        : w.digits === "0"
          ? digit
          : (w.digits + digit).slice(0, String(b.goal).length);
    save({ ...w, digits });
  }
  function send() {
    if (frozen || !pad || !w.digits) return;
    if (Number(w.digits) !== b.goal) {
      const forgot = step === "total" && Number(w.digits) === b.tens;
      wrong(
        {
          words: forgot ? "整十对啦，还要加橙色车厢" : "再看看车厢，试一次",
          voice: forgot ? "cForgot" : "railCheck",
          wrong: -1,
        },
        forgot ? "漏算" : step === "tens" ? "整十相加" : "最后计算",
      );
      return;
    }
    if (step === "tens" && b.loose.length) {
      if (music) sound("go");
      addRemainder();
      return;
    }
    tell(undefined);
    guide(0);
    const done = { ...w, elapsed: duration(), direct: false };
    if (phase === "demo") save({ ...done, done: true });
    else change(submit(data, track, done, w.digits, true));
    if (music) sound("win");
  }
  function leave() {
    if (leaving || !saved.done || replay) return;
    silence();
    depart(true);
    if (music) toySound("train", "whistle");
  }
  function undo() {
    if (frozen || saved.done) return;
    if (music) sound("tap");
    silence();
    if (!reduced && (step === "fill" || step === "pick" || step === "loose"))
      reverse(true);
    else commit(undoTrain(w));
  }
  const canUndo = !!(selected.length || w.pairs.length || b.loose.length);
  return (
    <main
      className={`rt ${returning ? "reversing" : ""} ${paused ? "paused" : ""} ${leaving ? "leaving" : ""}`}
      data-kind="train"
      data-phase={phase}
      data-step={step}
      aria-label="数字小火车"
    >
      <section
        className="rt-hills"
        style={{ backgroundImage: `url(${art("scene0")})` }}
      >
        <header className="rt-header">
          <button
            aria-label="回训练营"
            onClick={() => {
              if (!saved.done) save(saved);
              back();
            }}
          >
            <ChevronLeft />
          </button>
          <div className="rt-heading">
            <b>数字小火车</b>
            <small>
              {trial ? "试玩 · " : ""}
              {tasks === 5
                ? stationNames[index - 1]
                : phase === "review"
                  ? "长串挑战"
                  : "凑整练习"}{" "}
              {index}/{tasks}
            </small>
          </div>
          <div className="rt-actions">
            {replay ? (
              <button onClick={() => watch(-1)}>结束回放</button>
            ) : (
              !w.done && (
                <>
                  <button
                    aria-label="退一步"
                    disabled={!canUndo || frozen}
                    onClick={undo}
                  >
                    <Undo2 />
                  </button>
                  <button
                    className="rt-help"
                    aria-label="爸爸提示"
                    onClick={hint}
                    disabled={frozen}
                  >
                    <Lightbulb />
                    提示
                  </button>
                </>
              )
            )}
            <button aria-label="设置" onClick={settings}>
              <Settings />
            </button>
          </div>
        </header>
        <div className="rt-coach">
          <img src={art("dino0")} alt="" />
          <div className="rt-bubble" role="status">
            <span key={cue.words}>
              {leaving ? "出发啦！" : replay ? replayWords(w, b) : cue.words}
            </span>
            {voice && (
              <button
                aria-label="重听训练题"
                disabled={leaving}
                onClick={narrate}
              >
                <Volume2 />
              </button>
            )}
          </div>
        </div>
        <TrainScene
          returning={returning}
          w={w}
          b={b}
          disabled={frozen}
          count={count}
          leaving={leaving}
          replay={replay}
        />
      </section>
      <section
        ref={deck}
        className={`rt-deck ${pad ? "answering" : ""} ${w.done ? "solved" : ""}`}
      >
        <Tickets
          w={w}
          b={b}
          glow={glow}
          locked={frozen || w.done}
          mistake={tip?.wrong}
          pick={pick}
        />
        <div className={"rt-math" + (tip?.wrong !== undefined ? " retry" : "")}>
          <div key={key} className="rt-formula">
            <Equation w={w} b={b} pad={pad} replay={replay} />
          </div>
          {pad && !replay && (
            <>
              <button
                disabled={frozen || !w.digits}
                aria-label="退格"
                onClick={() => input("back")}
              >
                <Delete />
              </button>
              <button
                className="rt-ok"
                aria-label="确认"
                disabled={frozen || !w.digits}
                onClick={send}
              >
                <Check />
              </button>
            </>
          )}
        </div>
        {pad && !replay && (
          <div className="rt-keys">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
              <button
                data-key={n}
                key={n}
                disabled={frozen}
                onClick={() => input(String(n))}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        {w.done && (
          <div className="rt-finish">
            <button
              aria-label="再看一遍"
              disabled={leaving}
              onClick={() => watch(0)}
            >
              <RotateCcw />
              再看一遍
            </button>
            <button className="rt-go" disabled={leaving} onClick={leave}>
              {last ? "发车到终点" : "发车"}
              <ArrowRight />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
function replayWords(w: Work, b: Station) {
  if (b.step === "fill") return `先装 ${b.amount} 颗`;
  if (b.step === "join")
    return `${b.amount} ＋ ${w.q.nums[w.selected[1]]} ＝ ${sum(w.selected.map((i) => w.q.nums[i]))}`;
  if (b.step === "count") return `数到 ${b.countedSum}`;
  if (b.step === "total") return "最后加上剩下的数";
  return b.pair ? "先找能凑整十的两个数" : "剩下的数也要算";
}
function equationTerms(b: Station) {
  return b.step === "tens" ? b.cars : [b.tens, ...b.rest];
}
function Equation({
  w,
  b,
  pad,
  replay,
}: {
  w: Work;
  b: Station;
  pad: boolean;
  replay: boolean;
}) {
  const { step, split, amount } = b;
  const n = w.q.nums;
  const block = (v?: ReactNode) => (
    <strong className={v === undefined ? "rt-blank" : ""}>{v ?? "?"}</strong>
  );
  if (step === "pick")
    return (
      <>
        {split && <small>个位</small>}
        {block()} ＋ {block()} ＝ <b>10</b>
      </>
    );
  if (step === "fill") {
    const ones = b.targets.length !== 1;
    return (
      <>
        {ones && <small>个位</small>}
        {block(ones ? amount % 10 : amount)} ＋ {block()} ＝{" "}
        <b>{ones ? 10 : b.targets[0]}</b>
      </>
    );
  }
  if (step === "join")
    return (
      <>
        {block(amount)} ＋ {block(n[w.selected[1]])} ＝{" "}
        <b className="rt-reveal">{sum(w.selected.map((i) => n[i]))}</b>
      </>
    );
  if (step === "loose" || step === "load")
    return (
      <>
        {[...b.cars, ...b.rest].join(" ＋ ")} ＋ <em>{amount || "?"}</em>
      </>
    );
  if (step === "count") {
    return (
      <>
        {b.cars.map((v, i) => (
          <span key={i}>
            {i > 0 && " ＋ "}
            <b style={{ color: b.counted.includes(i) ? "#007359" : "#645446" }}>
              {v}
            </b>
          </span>
        ))}{" "}
        ＝ {b.running ? <b className="rt-subtotal">{b.countedSum}</b> : block()}
      </>
    );
  }
  const terms = step === "done" ? [...b.cars, ...b.rest] : equationTerms(b);
  return (
    <>
      <span className={terms.length >= 4 ? "rt-long" : ""}>
        {terms.map((v, i) => {
          const loose =
            i >= (step === "done" ? b.cars.length : 1) && step !== "tens";
          return (
            <span key={i}>
              {!!i && " ＋ "}
              {loose ? (
                <em>{v}</em>
              ) : (
                <span className={i === 0 ? "rt-addend" : ""}>{v}</span>
              )}
            </span>
          );
        })}
      </span>{" "}
      ＝{" "}
      {pad && !replay ? (
        <output className="rt-subtotal">{w.digits || "?"}</output>
      ) : (
        <b>{answer(w.q)}</b>
      )}
    </>
  );
}
