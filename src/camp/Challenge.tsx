import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  Eye,
  Headphones,
  Volume2,
  Lightbulb,
  RotateCcw,
  Check,
  ChevronLeft,
  Settings,
} from "lucide-react";
import { art } from "../catalog";
import { read, silence, sound, playSequence } from "../sound";
import {
  type Pair,
  expr,
  signed,
  questionText,
  nextPair,
  legalPair,
  pairExpr,
  pairResult,
  recap,
  answer,
  validBus,
  busSet,
  explain,
  prompts,
  names,
  channelOf,
  isRadio,
  reducedTerms,
} from "./math";
import {
  type Work,
  type CampSave,
  type Track,
  type Run,
  labels,
  slowPace,
  radioLevel,
  submit,
  setRun,
} from "./course";
import { Bus, Demo, Toy, Pad, BusPlay, Paper, ResultPicture } from "./Scenes";
const instructions = {
  train: "连起两节车厢，凑整十",
  factory: "哪两个个位能凑十？",
  bus: "听条件，让巴士发车",
  cave: "先选括号里的两个数",
  park: "一进一出，找相同的个位",
  ship: "选两张卸货单，合起来算",
  hear: "先听，听完再填",
  flash: "记住每次变化",
  see: "看算式，填答案",
};
const clues = {
  train: "一个数的个位是几，还差几就到 10？",
  factory: "个位凑成 10，别忘了多出的 1 根。",
  bus: "不多于就是最多，不少于就是至少。刚好相等也可以。",
  cave: "先算小括号里的数，再看外面的符号。",
  park: "找要开走的数，再找一个相同的个位。",
  ship: "先把两次拿走的数量加起来，再一起减。",
  hear: "每听一个数，就在心里更新一次。",
  flash: "只记住刚算出来的数。",
  see: "从左往右，先算前面两个数。",
};
type Props = {
  track: Track;
  data: CampSave;
  run: Run;
  paused: boolean;
  voice: boolean;
  music: boolean;
  trial: boolean;
  back: () => void;
  settings: () => void;
  change: (c: CampSave) => void;
  next: (c: CampSave) => void;
};
export function Challenge({
  data,
  track,
  run,
  paused,
  voice,
  music,
  trial,
  back,
  settings,
  change,
  next,
}: Props) {
  const w = run.work,
    q = w.q,
    k = q.kind,
    id = channelOf(k);
  const phase = run.list[run.index].phase,
    exam = phase === "test",
    demo = phase === "demo",
    review = phase === "review";
  const radio = isRadio(k),
    auditory = k === "hear",
    flash = k === "flash",
    timed = (auditory || flash) && !demo;
  const step = nextPair(q, w.pairs),
    pair = w.selected.length === 2 && !q.bus ? (w.selected as Pair) : undefined;
  const [tip, setTip] = useState("");
  const [hint, give] = useState(phase === "guide" ? 1 : 0);
  const [play, playing] = useState<"ready" | "running" | "ended" | "failed">(
    timed ? "ready" : "ended",
  );
  const [pos, show] = useState(-1);
  const [reveal, revealSteps] = useState(false);

  const [replayIndex, replayStep] = useState(-1);
  const timer = useRef(0),
    seq = useRef(0),
    start = useRef(performance.now()),
    passed = useRef(w.elapsed);
  const slow = slowPace(data, k);
  const narration = demo
    ? "camp-" + ["intro", "why", "how", "end"][w.slide] + "-" + id
    : undefined;
  function patch(v: Partial<Work>) {
    change(
      setRun(data, track, { ...run, work: { ...w, ...v, elapsed: elapsed() } }),
    );
  }
  function elapsed() {
    return Math.round(
      passed.current + (start.current ? performance.now() - start.current : 0),
    );
  }
  function update(v: Partial<Work>) {
    setTip("");
    patch(v);
  }
  function tell(...keys: string[]) {
    if (voice) read(...keys);
  }
  function cue() {
    if (narration) return tell(narration);
    if (w.done) {
      if (q.bus) return tell(...prompts(q), "cBusOK");
      return tell(...recap(q, w.pairs));
    }
    if (q.bus) return tell(...prompts(q));
    if (exam) return tell(radio ? "cSee" : "camp-task-cup");
    if (review && !radio) return tell("cMix");
    if (k === "see") return tell("cSee");
    if (w.direct || !step) return tell("cTotal");
    if (pair) return tell(id === "ship" ? "cBox" : "cPair");
    if (q.place !== undefined) return tell(...prompts(q));
    if (k === "park" && q.nums.length === 4) return tell("cCancel");
    tell("camp-task-" + id, ...(q.nums.length <= 5 ? prompts(q) : []));
  }
  function stop() {
    window.clearTimeout(timer.current);
    seq.current++;
    silence();
  }
  function startSignal(repeat = false, slower = false) {
    stop();
    if (repeat) patch({ repeats: w.repeats + 1 });
    setTip("");
    revealSteps(false);
    playing("running");
    show(-1);
    const token = seq.current;
    function end() {
      if (token === seq.current) {
        window.clearTimeout(timer.current);
        playing("ended");
      }
    }
    const pace = slower || slow ? 1.2 : 0.6;
    if (auditory) {
      const failed = () => {
        if (token === seq.current) {
          stop();
          playing("failed");
        }
      };
      timer.current = window.setTimeout(failed, 24000);
      playSequence(prompts(q), pace, end, failed);
    } else {
      let i = 0;
      const frame = () => {
        if (i === q.nums.length) {
          show(-1);
          end();
          return;
        }
        show(i++);
        timer.current = window.setTimeout(frame, pace * 1000 + 480);
      };
      frame();
    }
  }
  useEffect(() => {
    function hide() {
      if (document.hidden || paused) {
        stop();
        if (start.current) {
          passed.current = elapsed();
          start.current = 0;
        }
        if (timed) playing((p) => (p === "running" ? "ready" : p));
      } else if (!start.current) start.current = performance.now();
    }
    hide();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [paused]);
  useEffect(() => {
    if (paused) return;
    if (w.done) return;
    if (timed) {
      if (!auditory || voice) startSignal();
      return;
    }
    cue();
  }, [w.slide]);
  function wrong(message: string, reason: string, key: string) {
    setTip(message);
    patch({ digits: "", errors: w.errors + 1, reason });
    tell(key);
  }
  function ask() {
    const n = Math.min(3, hint + 1);
    give(n);
    patch({ help: Math.max(n, w.help) });
    let message = clues[k],
      clip = "camp-dad-" + id;
    if (radio) {
      clip = "cHear";
      if (n > 1) revealSteps(true);
    } else if (q.bus) {
      if (q.bus.task === "more") {
        clip = "cExtra";
        message = "用至少要有的数量，减掉已经上车的。";
      }
      if (["lt", "gt"].includes(q.bus.rules[0][0])) {
        clip = "cStrict";
        message = "比它多或少，刚好一样不行。";
      }
      if (n === 3) {
        message =
          q.bus.task === "more"
            ? q.bus.rules[0][1] + " − " + q.bus.start + " ＝ ?"
            : "可以选 " + busSet(q.bus).join("、");
        clip = "cBus";
      }
    } else if (q.place !== undefined && n === 1) {
      clip = "cPutHelp";
      message = "试一试先算左边，还是先算右边，能得到目标数？";
    } else if (n > 1) {
      const p = pair ?? step;
      if (p && !w.direct) {
        message = pairExpr(q, p) + " ＝ " + (n === 3 ? pairResult(q, p) : "?");
        clip = "cDemo";
      } else {
        const steps = explain(q, w.pairs);
        message =
          n === 3
            ? steps.at(-1)!
            : w.direct
              ? steps[0]
              : expr(reducedTerms(q, w.pairs)) + " = ?";
        clip = "cDemo";
      }
    }
    setTip(message);
    if (n === 3 && !q.bus) {
      const p = pair ?? step;
      const value = p && !w.direct ? pairResult(q, p) : answer(q);
      tell(clip, "cRight", "campN" + value);
    } else tell(clip);
  }
  function pick(ids: number[]) {
    const sel =
      ids.length === 2
        ? ids
        : w.selected.includes(ids[0])
          ? []
          : !w.selected.length || pair
            ? ids
            : [...w.selected, ...ids];
    if (sel.length === 2) {
      const [i, j] = sel;
      if (!legalPair(q, i, j)) {
        const bad =
          k === "ship"
            ? ["选两张带减号的卸货单", "cShip"]
            : k === "park"
              ? ["先看加减号，再看个位", "cSign"]
              : k === "cave"
                ? [
                    q.place !== undefined
                      ? "换一对相邻的数试试"
                      : "先算括号里面",
                    q.place !== undefined ? "cMove" : "cInside",
                  ]
                : ["这一对没凑整，再看看个位", "cGap"];
        setTip(bad[0]);
        patch({
          selected: [],
          digits: "",
          errors: w.errors + 1,
          reason: "配对与顺序",
        });
        tell(bad[1]);
        return;
      }
      tell(k === "ship" ? "cBox" : k === "factory" ? "cRod" : "cPair");
    }
    update({ selected: sel, digits: "" });
  }
  function finish(value: string, ok = true, pairs = w.pairs) {
    stop();
    const c = submit(
      data,
      track,
      {
        ...w,
        pairs,
        elapsed: elapsed(),
        reason: !ok
          ? radio
            ? "视听计算"
            : q.bus
              ? "范围判断"
              : "笔算结果"
          : w.reason,
      },
      value,
      ok,
    );
    if (exam) {
      next(c);
      return;
    }
    setTip("");
    change(c);
    if (music) sound("win");
    tell(!c.history.at(-1)?.method ? "cAnswer" : w.errors ? "cRetry" : "cGood");
  }
  function busSend() {
    const b = q.bus!,
      n = w.choice ?? b.start;
    if (b.task === "ride") {
      if (validBus(b, n)) return finish(n + " 只");
      const tooMany = n > b.rules[0][1];
      return wrong(
        tooMany ? "太多啦，下来几只" : "还不够，再上几只",
        "范围判断",
        tooMany ? "cLarge" : "cSmall",
      );
    }
    const correct = busSet(b);
    const ok =
      correct.length === w.selected.length &&
      correct.every((v) => w.selected.includes(v));
    if (exam || ok)
      return finish([...w.selected].sort((a, b) => a - b).join("、"), ok);
    const strict = ["gt", "lt"].includes(b.rules[0][0]);
    wrong(
      strict ? "要比它多或少，不能相等" : "两个边上的数也要检查哦",
      "边界是否包含",
      strict ? "cStrict" : "cEqual",
    );
  }
  function send() {
    if (!w.digits) return;
    const n = Number(w.digits);
    if (exam) return finish(w.digits, n === answer(q));
    if (pair) {
      if (n !== pairResult(q, pair)) {
        const ten = k === "factory" && pairResult(q, pair) - n === 10;
        return wrong(
          ten
            ? "别忘了新拼的那一根"
            : k === "ship"
              ? "两张卸货单用加法"
              : "这一步再算一次",
          "中间结果",
          ten ? "cTen" : k === "ship" ? "cShip" : "cWrong",
        );
      }
      const pairs = [...w.pairs, pair];
      if (q.place !== undefined)
        return finish(pairExpr(q, pair) + " = " + n, true, pairs);
      if (music) sound("go");
      update({ pairs, selected: [], digits: "" });
      give(0);
      const after = nextPair(q, pairs)
        ? "cMix"
        : k === "ship"
          ? "cLift"
          : k === "train"
            ? "cTens"
            : "cLeft";
      if (k === "factory" && n === 100) tell("cCarry", after);
      else tell(after);
      return;
    }
    if (n === answer(q)) return finish(w.digits);
    if (radio) revealSteps(true);
    const forgot =
      k === "train" && n === w.pairs.reduce((s, p) => s + pairResult(q, p), 0);
    wrong(
      forgot
        ? "别落下还没用过的数字"
        : radio
          ? "看看刚才是哪一步变了"
          : "再算一次，慢慢来",
      forgot ? "漏算" : radio ? "视听计算" : "最后计算",
      forgot ? "cForgot" : "cWrong",
    );
  }
  function undo() {
    update({
      direct: false,
      selected: [],
      digits: "",
      pairs: w.selected.length || w.direct ? w.pairs : w.pairs.slice(0, -1),
    });
  }
  const heading = exam
    ? radio
      ? names[k]
      : k === "bus"
        ? "数感应用"
        : "笔算"
    : review
      ? "复习挑战"
      : names[id];
  const action = demo
    ? labels[phase]
    : q.place !== undefined
      ? pair
        ? "括号里是多少？"
        : "给相邻两个数加括号"
      : q.bus
        ? q.bus.task === "more"
          ? "最少还要几只？"
          : q.bus.task === "select"
            ? "选出所有符合条件的数量"
            : instructions.bus
        : exam && !radio
          ? "算一算，填答案"
          : review
            ? "想一想，先算哪一步？"
            : pair
              ? "这一步是多少？"
              : !radio && (!step || w.direct)
                ? "最后的结果是多少？"
                : instructions[k];
  const keepFlash = radioLevel(data, "flash") < 2 && !exam;
  const result = w.done && !exam;
  const lines = explain(q, w.pairs);
  const ready = !timed || play === "ended";
  const pad =
    ready &&
    !demo &&
    !result &&
    (!q.bus || q.bus.task === "more") &&
    (!!q.bus || radio || exam || w.direct || !step || pair);
  function replay() {
    stop();
    replayStep(0);
    let i = 0;
    const again = () => {
      if (++i < lines.length) {
        replayStep(i);
        timer.current = window.setTimeout(again, 1200);
      } else replayStep(-1);
    };
    timer.current = window.setTimeout(again, 1200);
    cue();
  }
  return (
    <div
      className={"cc-room" + (exam ? " cc-exam" : "")}
      data-kind={k}
      data-phase={phase}
    >
      <header>
        <button
          aria-label="回训练营"
          onClick={() => {
            if (!w.done) patch({});
            back();
          }}
        >
          <ChevronLeft />
        </button>
        <div className="cc-heading">
          <b>{heading}</b>
          <small>
            {trial ? "试玩 · " : ""}
            {labels[phase]} {run.index + 1} / {run.list.length}
          </small>
        </div>
        <div className="cc-mission">{result ? "完成啦！" : action}</div>
        {voice && !timed && (
          <button aria-label="重听训练题" onClick={cue}>
            <Volume2 />
          </button>
        )}
        {!demo && !exam && !result && (
          <button
            className="cc-hint"
            aria-label="爸爸提示"
            disabled={play === "running"}
            onClick={ask}
          >
            <Lightbulb />
            提示
          </button>
        )}
        <button aria-label="设置" onClick={settings}>
          <Settings />
        </button>
      </header>
      <div className="cc-progress">
        <i
          style={{
            width:
              ((run.index + Number(!!result)) / run.list.length) * 100 + "%",
          }}
        />
      </div>
      <div className="cc-arena">
        {demo ? (
          <>
            <Demo id={id} w={w} />
            <div className="cc-row">
              <button
                disabled={!w.slide}
                onClick={() => patch({ slide: w.slide - 1 })}
              >
                上一步
              </button>
              <button
                className="cc-go"
                onClick={() =>
                  w.slide < 3 ? patch({ slide: w.slide + 1 }) : next(data)
                }
              >
                {w.slide === 3 ? "我来试试" : "接着看"}
                <ArrowRight />
              </button>
            </div>
          </>
        ) : result ? (
          <div className="cc-result">
            {q.bus?.task === "ride" ? (
              <Bus drive n={w.choice ?? q.bus.start} />
            ) : (
              <ResultPicture q={q} />
            )}
            <h2>
              <Check />
              {!data.history.at(-1)?.method
                ? "算对啦，看看巧算方法"
                : w.errors
                  ? "自己改对啦！"
                  : "挑战成功！"}
            </h2>
            <strong>
              {questionText(q)}
              {q.bus || q.place !== undefined ? "" : " ＝ " + answer(q)}
            </strong>
            <div className="cc-lines">
              {lines.map((line, i) => (
                <span key={i} className={replayIndex === i ? "beam" : ""}>
                  {line}
                </span>
              ))}
            </div>
            <div className="cc-row">
              <button onClick={replay}>
                <RotateCcw />
                再看一遍
              </button>
              <button className="cc-go" onClick={() => next(data)}>
                {run.index === run.list.length - 1 ? "完成挑战" : "下一题"}
                <ArrowRight />
              </button>
            </div>
          </div>
        ) : (
          <>
            {radio ? (
              <div className="cc-radio">
                <div className="cc-signal">
                  {auditory ? <Headphones /> : <Eye />}
                  {names[k]} {timed && <small>{slow ? "慢速" : "正常"}</small>}
                </div>
                {auditory ? (
                  <div
                    className={
                      "cc-wave" + (play === "running" ? " playing" : "")
                    }
                  >
                    <img src={art("radio")} alt="" />
                    {Array.from({ length: 14 }, (_, i) => (
                      <i
                        key={i}
                        style={{ animationDelay: (i % 5) * 0.1 + "s" }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="cc-digits" key={pos}>
                    {flash
                      ? pos >= 0
                        ? keepFlash
                          ? expr(q.nums.slice(0, pos + 1))
                          : signed(q.nums[pos], pos)
                        : "？"
                      : questionText(q) + " ＝ ?"}
                  </div>
                )}
                {timed && (
                  <div className="cc-row">
                    {play === "running" ? (
                      <b>{auditory ? "仔细听哦…" : "看清每次变化…"}</b>
                    ) : (
                      <button
                        className="cc-go"
                        onClick={() => startSignal(play === "ended")}
                      >
                        {auditory ? <Volume2 /> : <Eye />}
                        {play === "ready"
                          ? auditory
                            ? "点我听题"
                            : "开始"
                          : play === "failed"
                            ? "声音没加载好，重试"
                            : auditory
                              ? "再听一次"
                              : "再看一次"}
                      </button>
                    )}
                    {play === "ended" && !exam && (
                      <button onClick={() => startSignal(true, true)}>
                        慢一点
                      </button>
                    )}
                    {play === "failed" && (
                      <button
                        onClick={() => {
                          patch({ help: 3 });
                          playing("ended");
                          revealSteps(true);
                        }}
                      >
                        改为看题
                      </button>
                    )}
                  </div>
                )}
                {reveal && (
                  <div className="cc-lines">
                    <b>{expr(q.nums)}</b>
                    {lines
                      .slice(0, exam ? 0 : hint === 3 ? lines.length : -1)
                      .map((s, i) => (
                        <span key={i}>{s}</span>
                      ))}
                  </div>
                )}
              </div>
            ) : q.bus ? (
              <BusPlay
                w={w}
                update={update}
                send={busSend}
                exam={exam}
                hint={hint}
              />
            ) : exam ? (
              <Paper q={q} />
            ) : (
              <Toy
                w={w}
                pick={pick}
                highlight={hint}
                undo={undo}
                direct={() =>
                  update({ direct: true, digits: "", selected: [] })
                }
              />
            )}
            {tip && (
              <div className="cc-tip" role="status">
                {tip}
              </div>
            )}
            {pad && (
              <Pad
                digits={w.digits}
                change={(digits) => update({ digits })}
                send={send}
                exam={exam}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
