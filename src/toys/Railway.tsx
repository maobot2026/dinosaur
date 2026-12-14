import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  FlagTriangleRight,
  CornerUpLeft,
  Pause,
  Play,
  Route,
  Volume2,
  Check,
} from "lucide-react";
import { art } from "../catalog";
import { toySound } from "../sound";
import { defineToy, type ToyProps } from "./types";
import { playTrain } from "./RailLogic";
import "./railway.css";

type Trip = ReturnType<typeof playTrain>;
const signed = (n: number) => (n > 0 ? "+" + n : "−" + -n);
const coord = (x: number, y: number): CSSProperties => ({
  left: x + "%",
  top: y + "%",
});
const trackY = (x: number, side: number, bend: number) => {
  const t = Math.max(0, Math.min(1, (x - 49) / 33));
  return 52 + (side === 0 ? -1 : 1) * 27 * t * t * (3 - 2 * t) * bend;
};
function Tracks({ active, bend }: { active: number; bend: number }) {
  return (
    <svg
      className="rr-tracks"
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      aria-hidden
    >
      {[1 - active, active].map((i) => {
        const to = 312 + (i === 0 ? -162 : 162) * bend;
        const d = `M-5 312H490C600 312 710 ${to} 820 ${to}H1010`;
        return (
          <g key={i} strokeLinejoin="round" fill="none">
            <path d={String(d)} stroke="#6e381d" strokeWidth="37" />
            <path
              d={String(d)}
              stroke="#c87935"
              strokeWidth="30"
              strokeDasharray="19 5"
            />
            <path d={String(d)} stroke="#482815" strokeWidth="20" />
            <path
              d={String(d)}
              stroke={i === active ? "#ffdb58" : "#97a3ab"}
              strokeWidth="16"
            />
            <path d={String(d)} stroke="#663718" strokeWidth="9" />
            <path
              d={String(d)}
              stroke="#d9a069"
              strokeWidth="8"
              strokeDasharray="17 7"
            />
          </g>
        );
      })}
      <circle
        cx="493"
        cy="312"
        r="20"
        fill="#9e4724"
        stroke="#512715"
        strokeWidth="3"
      />
      <circle cx="493" cy="310" r="10" fill="#ffd33c" />
    </svg>
  );
}
function Car({
  count,
  index,
  x,
  y,
  running,
}: {
  count: number;
  index: number;
  x: number;
  y: number;
  running: boolean;
}) {
  return (
    <div
      className={"rr-car rr-color" + index + (running ? " rr-going" : "")}
      style={coord(x, y)}
    >
      <div className="rr-cabin">
        {Array.from({ length: 10 }, (_, j) => (
          <i className="rr-seat" key={j}>
            {j < count && (
              <img src={art("dino" + ((index * 7 + j) % 12))} alt="" />
            )}
          </i>
        ))}
      </div>
      <b>{count}</b>
      <i className="rr-wheel" />
      <i className="rr-wheel" />
    </div>
  );
}
function Railway({
  board: b,
  round,
  act,
  buddy,
  muted,
  help,
  reduced,
  travel,
}: ToyProps<Trip>) {
  const [side, switchTo] = useState(0);
  const [drive, start] = useState<{
    side: number;
    ratio: number;
    reversing: boolean;
  } | null>(null);
  const [halt, brake] = useState(false);
  const [whistle, blow] = useState(0);
  const last = useRef<number | null>(null);
  const running = drive !== null;
  const recent = drive?.side ?? side;
  const stage = useRef<HTMLDivElement>(null);
  const completed = useRef(false);
  const onArrival = useRef(act);
  useLayoutEffect(() => {
    onArrival.current = act;
  }, [act]);
  const finish = (s: number, back: boolean) => {
    if (completed.current) return;
    completed.current = true;
    travel.current = 0;
    onArrival.current(back ? "back" : s ? "down" : "up");
    start(null);
    switchTo(0);
    brake(false);
  };
  function leave(s: number, back = false) {
    if (running || b.solved || (!back && b.end)) return;
    completed.current = false;
    if (reduced) {
      finish(s, back);
      return;
    }
    last.current = null;
    if (!muted) toySound("train", "start");
    switchTo(s);
    start({ side: s, ratio: 0, reversing: back });
  }
  useEffect(() => {
    if (!drive || halt) return;
    let frame = 0;
    let ratio = drive.ratio;
    function tick(t: number) {
      if (!drive) return;
      const dt = last.current === null ? 0 : Math.min(t - last.current, 50);
      last.current = t;
      if (!document.hidden && !stage.current?.closest(".arcade-paused")) {
        ratio += dt / 1550;
        if (ratio >= 1) {
          finish(drive.side, drive.reversing);
          return;
        }
        travel.current =
          (drive.reversing ? -1 : 1) * (0.5 - 0.5 * Math.cos(Math.PI * ratio));
        start({ ...drive, ratio });
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, halt]);
  const u = drive?.ratio ?? 0;
  const ease = (value: number) =>
    0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, value)));
  const approach = ease(u / 0.64),
    recenter = ease((u - 0.68) / 0.32);
  const bend = 1 - recenter;
  const x = 42 + (drive?.reversing ? -12 : 40) * approach * bend;
  const tunnel = round.advanced ? Math.sin(Math.PI * u) ** 2 : 0;
  const cars = Math.ceil(b.total / 10);
  const spacing = cars >= 3 ? 11.5 : 14;
  const current = b.journey.length;
  return (
    <div className={"rr" + (running && !halt ? " rr-moving" : "")} ref={stage}>
      <div className="rr-railbed">
        <Tracks active={recent} bend={bend} />
        {tunnel > 0 && (
          <div className="rr-tunnel" style={{ opacity: tunnel }} />
        )}
        <div className="rr-load">
          <img src={art("dino" + buddy)} alt="" />
          <b>{b.total}</b>
          <small> / {b.target} 只</small>
        </div>
        {b.routes.map(
          (pair, i) =>
            i > current && (
              <div
                className="rr-route"
                key={i}
                style={{ right: (b.routes.length - i - 1) * 18 + 1 + "%" }}
              >
                <small>第 {i + 1} 站</small>
                <strong>
                  {signed(pair[0])} 或 {signed(pair[1])}
                </strong>
              </div>
            ),
        )}
        {Array.from({ length: cars }, (_, i) => {
          const cx = x - (i + 1) * spacing;
          return (
            <Car
              key={i}
              count={Math.min(10, b.total - i * 10)}
              running={running && !halt}
              index={i}
              x={cx}
              y={trackY(cx, recent, bend)}
            />
          );
        })}
        <div className="rr-engine" style={coord(x, trackY(x, recent, bend))}>
          {tunnel > 0 && (
            <span className="rr-headlight" style={{ opacity: tunnel }} />
          )}
          <img className="rr-loco" src={art("train")} alt="小火车" />
          <img className="rr-driver" src={art("dino" + buddy)} alt="" />
          <div key={whistle} className="rr-smoke">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} style={{ animationDelay: i * 0.33 + "s" }} />
            ))}
          </div>
          {whistle > 0 && (
            <b className="rr-toot" key={"toot" + whistle}>
              嘟嘟！
            </b>
          )}
        </div>
        {!b.end &&
          b.routes[current].map((delta, j) => (
            <button
              key={current + ":" + j}
              className={
                "rr-stop" +
                (j === recent ? " chosen" : "") +
                (help && b.solutionSide === j ? " advised" : "")
              }
              style={{
                ...coord(83, j ? 79 : 25),
                opacity: running ? 1 - ease((u - 0.19) / 0.44) : 1,
              }}
              data-move={j ? "down" : "up"}
              disabled={running}
              aria-label={`${j ? "下" : "上"}路${delta > 0 ? "接" : "送"}${Math.abs(delta)}只`}
              onClick={() => leave(j)}
            >
              <span className="rr-post" />
              <span className="rr-board">
                <small>{delta > 0 ? "上车" : "下车"}</small>
                <strong>{signed(delta)}</strong>
              </span>
              <img
                className="rr-rider"
                src={art("dino" + ((current * 2 + j + 1) % 12))}
                alt=""
              />
            </button>
          ))}
        {b.end && (
          <div
            className={"rr-arrival" + (b.solved ? " rr-good" : "")}
            style={coord(79, 56)}
          >
            <FlagTriangleRight /> {b.solved ? <Check /> : b.total}{" "}
            {b.solved ? "到家啦" : "只"}
            <img alt="" src={art(b.solved ? "shell2" : "egg")} />
          </div>
        )}
      </div>
      <div className="rr-console">
        <button
          className="rr-horn"
          aria-label="鸣笛"
          onClick={() => {
            blow((n) => n + 1);
            if (!muted) toySound("train", "whistle");
          }}
        >
          <Volume2 />
          <small>鸣笛</small>
        </button>
        <button
          className="rr-reverse"
          data-glow={help && b.guide === "back" ? "" : undefined}
          disabled={!current || running || b.solved}
          onClick={() => leave(b.journey.at(-1)!, true)}
          data-move="back"
        >
          <CornerUpLeft />
          倒车
        </button>
        <div className="rr-points">
          <Route />
          <button
            disabled={running || b.end}
            onClick={() => switchTo(1 - side)}
            aria-label="切换道岔"
            className={side ? "rr-right" : ""}
          >
            <i />
            <b>{side ? "下路" : "上路"}</b>
          </button>
        </div>
        <button
          className={"rr-engine-start" + (running && !halt ? " stop" : "")}
          disabled={b.end && !running}
          onClick={() => (running ? brake(!halt) : leave(side))}
        >
          {running && !halt ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
          {running ? (halt ? "继续" : "停车") : "开车"}
        </button>
      </div>
    </div>
  );
}
export const train = defineToy(playTrain, Railway);
