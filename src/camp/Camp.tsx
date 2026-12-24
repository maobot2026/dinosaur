import { useState, useEffect } from "react";
import {
  ChevronLeft,
  Settings,
  Trophy,
  TrainFront,
  Container,
  BusFront,
  Mountain,
  CarFront,
  Ship,
  Headphones,
  ArrowRight,
  Check,
  Star,
  Eye,
  Radio,
  HardHat,
  Flashlight,
  Construction,
  Disc3,
} from "lucide-react";
import { art } from "../catalog";
import type { Journal } from "../journal";
import { silence, read, sound } from "../sound";
import { Challenge } from "./Challenge";
import { TrainRide } from "./TrainRide";
import { Factory } from "./FactoryLesson";
import {
  type Channel,
  type Topic,
  topics,
  names,
  skills,
  explain,
  questionText,
  channelOf,
} from "./math";
import {
  emptyCamp,
  previewTrack,
  type CampSave,
  type Track,
  type Task,
  type Run,
  days,
  gear,
  labels,
  route,
  startRun,
  setRun,
  advance,
} from "./course";
import "./camp.css";

const icons = [
  TrainFront,
  Container,
  BusFront,
  Mountain,
  CarFront,
  Ship,
  Headphones,
  Trophy,
];
const prizes = [
  TrainFront,
  Construction,
  Disc3,
  Flashlight,
  HardHat,
  Ship,
  Headphones,
  Trophy,
];
const paint = [
  "#d65524",
  "#097d96",
  "#b84d28",
  "#694ea5",
  "#237664",
  "#2965af",
  "#7b4396",
  "#ac5917",
];
type Props = {
  save: Journal;
  set: (s: Journal) => void;
  home: () => void;
  settings: () => void;
  paused: boolean;
  exitTrial: () => void;
};
function Review({ run }: { run: Run }) {
  const [index, set] = useState(0);
  const c = run.cards[index],
    n = run.cards.length;
  if (!n) return <p>示范完成，回训练营挑一题试试吧。</p>;
  const secs = run.cards.reduce((a, b) => a + b.ms, 0) / 1000;
  return (
    <div className="cc-review">
      <h2>
        {run.list[0].phase === "test" ? "决赛回看" : "练习回看"} ·{" "}
        {run.cards.filter((c) => c.correct).length} / {n}{" "}
        <small>
          用时 {Math.floor(secs / 60)} 分 {Math.floor(secs % 60)} 秒
        </small>
      </h2>
      <div className="cc-row">
        {run.cards.map((a, i) => (
          <button
            key={i}
            aria-label={"回看第" + (i + 1) + "题"}
            aria-pressed={i === index}
            className={a.correct ? "" : "mistake"}
            onClick={() => set(i)}
          >
            {i + 1}
            {a.correct ? " ✓" : " ↺"}
          </button>
        ))}
      </div>
      {c && (
        <section key={index}>
          <b>
            {skills[c.q.kind]} · {questionText(c.q)}
          </b>
          <p>我的答案　{c.response}</p>
          <div className="cc-lines">
            {explain(c.q, c.pairs).map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
export default function Camp({
  save,
  set,
  home,
  settings,
  paused,
  exitTrial,
}: Props) {
  const data = save.camp ?? emptyCamp();
  const [track, select] = useState<Track | undefined>(() =>
    save.trial ? previewTrack() : undefined,
  );
  const [end, finish] = useState<Run>();
  const [menu, pick] = useState<Topic>();
  const [arena, build] = useState(false);
  const [gearOn, toggle] = useState<number[]>([]);
  const change = (camp: CampSave) => set({ ...save, camp });
  const run = track && data.runs[track];
  useEffect(() => {
    if (!save.trial && save.voice && !save.camp) read("cHello");
    return silence;
  }, []);
  function back() {
    silence();
    select(undefined);
    pick(undefined);
    build(false);
    finish(undefined);
  }
  function begin(t: Track, channel?: Channel, custom?: Task[]) {
    silence();
    if (custom || channel || !data.runs[t]) {
      const list = custom ?? route(t, data, channel);
      change(setRun(data, t, startRun(data, list)));
    }
    select(t);
    pick(undefined);
  }
  function next(c: CampSave) {
    if (!track) return;
    silence();
    const old = c.runs[track]!;
    const value = advance(c, track);
    change(value);
    if (!value.runs[track]) {
      finish(old);
      select(undefined);
      if (save.music) sound("finish");
      if (save.voice)
        read(old.list[0].phase === "test" ? "cReview" : "cComplete");
    }
  }
  const page = track && run;
  if (
    page &&
    track &&
    (page.work.q.kind === "train" || page.work.q.kind === "factory") &&
    page.list[page.index].phase !== "test"
  ) {
    const Lesson = page.work.q.kind === "train" ? TrainRide : Factory;
    return (
      <Lesson
        key={page.seed + ":" + page.index}
        run={page}
        track={track}
        data={data}
        paused={paused}
        voice={save.voice}
        music={save.music}
        trial={!!save.trial}
        back={back}
        settings={settings}
        change={change}
        next={next}
      />
    );
  }
  const bg = page ? channelOf(page.work.q.kind) : undefined;
  const scene = bg
    ? {
        train: 0,
        factory: 1,
        bus: 2,
        cave: 4,
        park: 2,
        ship: 3,
        radio: 4,
        cup: 5,
      }[bg]
    : 5;
  return (
    <main
      className="cc"
      style={{
        backgroundImage: `linear-gradient(#00445955,#053c5570),url(${art("scene" + scene)})`,
      }}
    >
      {page && track ? (
        <Challenge
          key={track + ":" + page.seed + ":" + page.index}
          run={page}
          track={track}
          data={data}
          paused={paused}
          voice={save.voice}
          music={save.music}
          trial={!!save.trial}
          back={back}
          settings={settings}
          change={change}
          next={next}
        />
      ) : (
        <div className="cc-home">
          <header>
            <button
              aria-label={arena || menu || end ? "回训练营" : "返回地图"}
              onClick={arena || menu || end ? back : home}
            >
              <ChevronLeft />
            </button>
            <h2>{save.trial ? "爸爸试玩" : "决赛训练营"}</h2>
            <div style={{ flex: 1 }} />
            {save.trial ? (
              <button onClick={exitTrial}>退出试玩</button>
            ) : (
              <button
                onClick={() => {
                  back();
                  build(true);
                }}
              >
                <Trophy />
                {data.earned.length}/8
              </button>
            )}
            <button aria-label="设置" onClick={settings}>
              <Settings />
            </button>
          </header>
          {end ? (
            <section className="cc-panel">
              <h2>这一轮完成啦！</h2>
              <Review run={end} />
              <div className="cc-row">
                <button onClick={back}>回训练营</button>
                <button
                  className="cc-go"
                  onClick={() => {
                    back();
                    build(true);
                  }}
                >
                  <Trophy />
                  运动场
                </button>
              </div>
            </section>
          ) : arena ? (
            <section className="cc-panel">
              <h2>小宝的运动场</h2>
              <p>点亮装备，把它们摆进运动场吧！</p>
              <div className="cc-stadium">
                <img src={art("dino" + save.buddy)} alt="" />
                {gearOn.map((n) => {
                  const Icon = prizes[n];
                  return (
                    <button
                      key={n}
                      onClick={() => toggle(gearOn.filter((v) => v !== n))}
                      style={{
                        left: [5, 20, 65, 82, 42, 10, 72, 49][n] + "%",
                        top: [58, 8, 10, 62, 5, 18, 40, 58][n] + "%",
                        color: paint[n],
                      }}
                      aria-label={"收起" + gear[n]}
                    >
                      <Icon />
                    </button>
                  );
                })}
              </div>
              <div className="cc-row">
                {prizes.map((Icon, i) => (
                  <button
                    key={i}
                    disabled={!data.earned.includes(topics[i])}
                    aria-pressed={gearOn.includes(i)}
                    onClick={() => {
                      if (save.music) sound("tap");
                      toggle(
                        gearOn.includes(i)
                          ? gearOn.filter((v) => v !== i)
                          : [...gearOn, i],
                      );
                    }}
                  >
                    <Icon />
                    {gear[i]}
                  </button>
                ))}
              </div>
              <small>每关独立做对一道方法题就能拿装备，决赛全对拿金杯。</small>
            </section>
          ) : menu ? (
            <section className="cc-panel">
              <h2>{names[menu]}</h2>
              <p>{skills[menu]}</p>
              <div className="cc-row">
                {menu === "radio" &&
                  (["hear", "see", "flash"] as const).map((k, i) => {
                    const Icon = [Headphones, Eye, Radio][i];
                    return (
                      <button key={k} onClick={() => begin("radio", k)}>
                        <Icon />
                        {names[k]}
                      </button>
                    );
                  })}
              </div>
              <div className="cc-row">
                <button className="cc-go" onClick={() => begin(menu)}>
                  {data.runs[menu] ? "接着练" : "从头开始"}
                  <ArrowRight />
                </button>
              </div>
              {save.trial && (
                <>
                  <p>直接跳到想体验的挑战</p>
                  <div className="cc-row">
                    {route(menu, data).map((t, i) => (
                      <button
                        key={i}
                        onClick={() => begin(menu, undefined, [t])}
                      >
                        {i + 1} ·{" "}
                        {menu === "cup" ? skills[t.kind] : labels[t.phase]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
          ) : (
            <>
              <button className="cc-day" onClick={() => begin("daily")}>
                <img alt="" src={art("dino" + save.buddy)} />
                <span>
                  <small>
                    第 {data.day + 1} 次 · {days[data.day]}
                  </small>
                  <b>
                    {data.runs.daily ? "继续今天的挑战" : "今天的挑战"}{" "}
                    <ArrowRight />
                  </b>
                </span>
                <span className="cc-days">
                  {days.map((d, i) => (
                    <i key={i} className={i <= data.day ? "on" : ""}>
                      {i < data.day ? <Check /> : i + 1}
                    </i>
                  ))}
                </span>
              </button>
              <div className="cc-grid">
                {topics.map((k, i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={k}
                      style={{
                        backgroundImage: `linear-gradient(transparent 26%,${paint[i]}cc 84%),url(${art("scene" + [0, 1, 2, 4, 2, 3, 4, 5][i])})`,
                      }}
                      onClick={() =>
                        save.trial || k === "radio" ? pick(k) : begin(k)
                      }
                    >
                      <span style={{ background: paint[i] }}>
                        <Icon />
                      </span>
                      <i>
                        {data.earned.includes(k) ? (
                          <Star fill="#ffe45c" />
                        ) : (
                          i + 1
                        )}
                      </i>
                      <b>{names[k]}</b>
                      <small>
                        {data.runs[k]
                          ? "接着练 · 第 " + (data.runs[k]!.index + 1) + " 步"
                          : skills[k]}
                      </small>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
