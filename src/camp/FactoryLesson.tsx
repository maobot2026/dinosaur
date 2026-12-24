import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Delete, RotateCcw, Truck } from "lucide-react";
import { art } from "../catalog";
import { read, silence, sound, toySound } from "../sound";
import type { ChallengeProps } from "./Challenge";
import { setRun, submit, type Work } from "./course";
import { legalPair } from "./math";
import {
  bench,
  factoryCue,
  factoryHint,
  undoFactory,
  workshopReplay,
  wrongTotal,
  tens,
  type Cue,
  type Bench,
} from "./factory";
import {
  AnswerKeys,
  LessonHeader,
  useDeckMotion,
  useStepClock,
} from "./LessonControls";
import { Tickets } from "./TrainScene";
import { BlockPress } from "./BlockPress";
import "./train.css";
import "./factory.css";

const names = ["一起拼", "再试一次", "自己配对", "拼出一百", "巧算挑战"];
export function Factory({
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
  const movie = useMemo(
    () => (saved.done ? workshopReplay(saved) : []),
    [saved],
  );
  const w = replay ? movie[frame].work : saved;
  const b = bench(w, phase);
  const { q, pairs, selected } = w;
  const { step, goal, demo, guided } = b;
  const [hidden, hide] = useState(document.hidden),
    paused = panel || hidden;
  const [tip, tell] = useState<Cue>();
  const [level, guide] = useState(0);
  const [waiting, point] = useState(false);
  const [count, setCount] = useState(0);
  const [delay, lock] = useState(0);
  const [returning, returnToCard] = useState<number>();
  const [leaving, ship] = useState(false);
  const frozen =
    !!delay ||
    !!count ||
    paused ||
    replay ||
    leaving ||
    returning !== undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const key = [
    step,
    pairs.flat().join("."),
    selected.join("."),
    w.factory,
  ].join("/");
  const assembling = !!delay && b.joined && !replay;
  const pad = b.pad && !replay && !assembling;
  const deck = useDeckMotion(pad ? "pad" : w.done ? "done" : "tickets");
  const cue: Cue = replay ? movie[frame] : (tip ?? factoryCue(w, b));
  const words = leaving
    ? "出货啦！"
    : count
      ? "一根是 10，跟着数一数"
      : cue.words;
  const started = useRef(0),
    previous = useRef(saved.elapsed);
  const elapsed = () =>
    Math.round(
      previous.current +
        (started.current ? performance.now() - started.current : 0),
    );
  const tasks = run.list.filter((t) => t.kind === "factory").length;
  const index = run.list
    .slice(0, run.index + 1)
    .filter((t) => t.kind === "factory").length;
  const last = run.index === run.list.length - 1;
  const canUndo = !!(selected.length || pairs.length);
  const glow =
    !frozen && cue.point !== undefined
      ? [cue.point]
      : waiting && b.mate !== undefined && !frozen
        ? [b.mate]
        : [];
  useEffect(() => {
    const visibility = () => hide(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      silence();
    };
  }, []);
  useEffect(() => {
    if (paused || saved.done) {
      if (started.current) {
        previous.current = elapsed();
        started.current = 0;
      }
      if (paused) silence();
    } else if (!started.current) started.current = performance.now();
  }, [paused, saved.done]);
  function narrate() {
    if (
      !voice ||
      paused ||
      leaving ||
      (navigator.userActivation && !navigator.userActivation.hasBeenActive)
    )
      return;
    if (count) read("brickN" + count);
    else if (cue.voice) read(cue.voice);
  }
  useEffect(() => {
    if (paused || leaving || !voice) return;
    const id = window.setTimeout(
      narrate,
      count || tip ? 0 : step === "pick" ? 400 : step === "total" ? 580 : 280,
    );
    return () => window.clearTimeout(id);
  }, [key, frame, count, tip, voice, paused, leaving]);
  useStepClock("motion" + key, delay, paused, () => {
    lock(0);
    if (music && (b.joined || b.packed)) toySound("crane", "land");
  });
  useStepClock(
    "gap" + key,
    guided && step === "fill" && !replay ? 5400 : 0,
    paused,
    () => point(true),
  );
  useStepClock(
    "wrong" + key + w.errors,
    tip?.wrong !== undefined ? 4000 : 0,
    paused,
    () => tell(undefined),
  );
  useStepClock(
    "count" + count,
    count ? (count > 100 ? 1370 : voice ? 1030 : 670) : 0,
    paused,
    () => {
      if (count < goal) {
        setCount(count + 10);
        if (music && !voice) sound("tap");
      } else {
        setCount(0);
        commit({ ...w, factory: b.packed ? "totalCounted" : "counted" });
        if (music) sound("go");
      }
    },
  );
  useStepClock("movie" + frame, replay ? movie[frame].ms : 0, paused, () =>
    watch(frame + 1 === movie.length ? -1 : frame + 1),
  );
  useStepClock("undo", returning !== undefined ? 590 : 0, paused, () => {
    returnToCard(undefined);
    commit(undoFactory(w));
  });
  useStepClock("ship", leaving ? (reduced ? 180 : 1430) : 0, paused, () =>
    next(data),
  );

  function save(work: Work) {
    change(
      setRun(data, track, { ...run, work: { ...work, elapsed: elapsed() } }),
    );
  }
  function commit(work: Work, ms = 0) {
    silence();
    tell(undefined);
    guide(0);
    point(false);
    lock(reduced ? 0 : ms);
    save(work);
  }
  function wrong(message: Cue, reason: string, work = w) {
    if (music) sound("again");
    tell(message);
    save({ ...work, digits: "", errors: w.errors + 1, reason });
  }
  function pick(i: number, j?: number) {
    if (frozen || w.done || !b.remaining.includes(i) || b.active) return;
    if (music) sound("tap");
    const a = selected[0] ?? i,
      other = j ?? (selected.length ? i : undefined);
    if (other === undefined) {
      commit({ ...w, selected: [a] }, 1020);
      return;
    }
    if (a === other) {
      undo();
      return;
    }
    if (!legalPair(q, a, other)) {
      const diff = (q.nums[a] % 10) + (q.nums[other] % 10) - 10;
      const point = w.errors
        ? b.remaining.find((id) => legalPair(q, a, id))
        : undefined;
      wrong(
        {
          words:
            diff > 0
              ? `个位多了 ${diff} 块，换一个`
              : `还差 ${-diff} 块，换一个`,
          voice: diff > 0 ? "brickOver" : "brickShort",
          wrong: other,
          point,
        },
        "个位凑十",
        { ...w, selected: [a] },
      );
      return;
    }
    if (music) sound("go");
    commit({ ...w, selected: [a, other] }, 1020);
  }
  function undo() {
    if (frozen || w.done) return;
    if (music) sound("tap");
    if (!reduced && !w.digits && !w.factory && selected.length) {
      silence();
      returnToCard(selected.at(-1));
    } else commit(undoFactory(w), w.digits ? 0 : w.factory ? 1190 : 280);
  }
  function countAlong() {
    silence();
    tell(undefined);
    setCount(b.packed && goal >= 100 ? 100 : 10);
    if (!demo && !w.help) save({ ...w, help: 1 });
    if (music) sound("tap");
  }
  function act() {
    if (frozen || w.done) return;
    if (step === "join" || step === "pack") {
      if (music) toySound("crane", "winch");
      commit({ ...w, factory: step === "join" ? "joined" : "packed" }, 1250);
    } else if (b.pad || step === "count") countAlong();
  }
  function hint() {
    if (frozen || w.done) return;
    const n = Math.min(3, level + 1);
    guide(n);
    if (n >= 2 && (b.pad || step === "count")) {
      countAlong();
      return;
    }
    tell(factoryHint(b, n));
    save({ ...w, help: Math.max(w.help, n) });
  }
  function input(digit: string) {
    if (!pad || frozen) return;
    if (music) sound("tap");
    if (tip) tell(undefined);
    const digits =
      digit === "back"
        ? w.digits.slice(0, -1)
        : w.digits === "0"
          ? digit
          : (w.digits + digit).slice(0, 3);
    save({ ...w, digits });
  }
  function send() {
    if (frozen || !pad || !w.digits) return;
    const value = Number(w.digits);
    if (value !== goal) {
      wrong(wrongTotal(b, value), b.active ? "中间结果" : "最后计算");
      return;
    }
    if (b.active) {
      if (music) sound("go");
      commit(
        {
          ...w,
          pairs: [...pairs, b.active],
          selected: [],
          factory: undefined,
          digits: "",
        },
        720,
      );
      return;
    }
    silence();
    tell(undefined);
    guide(0);
    const done = { ...w, elapsed: elapsed(), direct: false };
    if (demo) save({ ...done, done: true });
    else change(submit(data, track, done, w.digits, true));
    if (music) sound("win");
  }
  function leave() {
    if (frozen || !saved.done) return;
    silence();
    ship(true);
    if (music) toySound("jump", "launch");
  }
  return (
    <main
      className={[
        "rt bf",
        paused ? "paused" : "",
        leaving ? "leaving" : "",
        delay ? "moving" : "",
      ].join(" ")}
      data-kind="factory"
      data-phase={phase}
      data-step={step}
      aria-label="百位积木工厂"
    >
      <section
        className="rt-hills"
        style={{ backgroundImage: `url(${art("scene1")})` }}
      >
        <LessonHeader
          title="百位积木工厂"
          subtitle={
            <>
              {trial ? "试玩 · " : ""}
              {tasks === 5 ? names[index - 1] : "两位数凑整"} {index}/{tasks}
            </>
          }
          back={() => {
            if (!saved.done) save(saved);
            back();
          }}
          replay={replay}
          stopReplay={() => {
            silence();
            watch(-1);
          }}
          done={w.done}
          canUndo={canUndo}
          frozen={frozen}
          undo={undo}
          hint={hint}
          settings={settings}
          words={words}
          voice={voice}
          quiet={leaving || !!count}
          narrate={narrate}
        />
        <BlockPress
          w={w}
          b={b}
          count={count}
          paused={paused}
          frozen={frozen}
          act={act}
          returning={returning}
          warn={tip?.voice === "cTen"}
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
          mistake={tip?.wrong}
          locked={frozen || w.done || !!b.active}
          pick={pick}
        />
        <div className={"rt-math" + (tip?.wrong !== undefined ? " retry" : "")}>
          <div className="rt-formula" key={assembling ? "joining" : key}>
            <Formula w={w} b={b} replay={replay} assembling={assembling} />
          </div>
          {pad && (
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
                disabled={frozen || !w.digits}
                aria-label="确认"
                onClick={send}
              >
                <Check />
              </button>
            </>
          )}
        </div>
        {pad && <AnswerKeys frozen={frozen} input={input} />}
        {w.done && (
          <div className="rt-finish">
            <button
              disabled={leaving}
              aria-label="再看一遍"
              onClick={() => {
                silence();
                watch(0);
              }}
            >
              <RotateCcw /> 再看一遍
            </button>
            <button className="rt-go" disabled={leaving} onClick={leave}>
              <Truck /> {last ? "出货到终点" : "出货"}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function Formula({
  w,
  b,
  replay,
  assembling,
}: {
  w: Work;
  b: Bench;
  replay: boolean;
  assembling: boolean;
}) {
  const { step, active, goal, totals } = b;
  if (step === "pick" || step === "fill" || step === "join" || assembling) {
    const unit = (i: number) =>
      w.selected[i] === undefined ? (
        <strong className="rt-blank">?</strong>
      ) : (
        <strong>{w.q.nums[w.selected[i]] % 10}</strong>
      );
    return (
      <>
        <small>个位</small>
        {unit(0)} ＋ {unit(1)} ＝ <b>10</b>
      </>
    );
  }
  if (step === "count" || (replay && b.joined))
    return (
      <>
        {active!.map((id) => tens(w.q.nums[id]) * 10).join(" ＋ ")}{" "}
        <em>＋ 10</em> ＝{" "}
        {replay ? <b>{goal}</b> : <strong className="rt-blank">?</strong>}
      </>
    );
  const terms = active ? active.map((id) => w.q.nums[id]) : totals;
  return (
    <>
      {terms.join(" ＋ ")} ＝{" "}
      {w.done || (replay && b.packed) ? (
        <b>{goal}</b>
      ) : b.pad && !replay ? (
        <output>{w.digits || "?"}</output>
      ) : (
        <strong className="rt-blank">?</strong>
      )}
    </>
  );
}
