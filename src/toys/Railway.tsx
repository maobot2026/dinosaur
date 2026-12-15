import {
  useLayoutEffect,
  useMemo,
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
import { layoutRail, routeFrame, type Rail } from "./track";
import "./railway.css";

type Trip = ReturnType<typeof playTrain>;
const signed = (n: number) => (n > 0 ? "+" + n : "−" + -n);

type Frame = ReturnType<typeof routeFrame>;
function Track({
  d,
  active,
  thickness: t,
}: {
  d: string;
  active: boolean;
  thickness: number;
}) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke="#613017" strokeWidth={t * 1.65} />
      <path
        d={d}
        stroke="#df8b3c"
        strokeWidth={t * 1.42}
        strokeDasharray={`${t * 0.79} ${t * 0.22}`}
      />
      <path d={d} stroke="#482815" strokeWidth={t * 0.96} />
      <path
        d={d}
        stroke={active ? "#ffda58" : "#b3c6c9"}
        strokeWidth={t * 0.77}
      />
      <path d={d} stroke="#693a22" strokeWidth={t * 0.36} />
      <path
        d={d}
        stroke="#dd9c55"
        strokeWidth={t * 0.34}
        strokeDasharray={`${t * 0.64} ${t * 0.37}`}
      />
    </g>
  );
}
function Tracks({
  rail,
  frame,
  route,
  count,
  links,
}: {
  rail: Rail;
  frame: Frame;
  route: number[];
  count: number;
  links: string;
}) {
  const t = Math.min(rail.width * 0.025, rail.height * 0.064),
    radius = t * 0.87;
  return (
    <svg className="rr-tracks" aria-hidden>
      <g transform={`translate(${frame.left} ${frame.top})`}>
        <Track d={`M${-rail.width} 0H${rail.fork}`} active thickness={t} />
        {route.map((active, i) => (
          <g
            key={i}
            transform={`translate(${i * rail.pitch} ${frame.heights[i]})`}
          >
            {[1 - active, active].map((side) => (
              <Track
                key={side}
                d={rail.branch(side, rail.fork)}
                active={side === active}
                thickness={t}
              />
            ))}
            {[0, 1].map(
              (side) =>
                (side !== active || i === count - 1) && (
                  <g
                    key={"end" + side}
                    transform={`translate(${rail.pitch + rail.fork - 0.35 * t} ${(side ? 1 : -1) * rail.rise}) scale(${t / 18})`}
                  >
                    <path
                      d="M-10 0L2 -14V0"
                      fill="#8b451b"
                      stroke="#56280f"
                      strokeWidth="4"
                    />
                    <rect
                      x="-10"
                      y="-20"
                      width="20"
                      height="9"
                      rx="2"
                      fill="#ffebbd"
                      stroke="#723025"
                      strokeWidth="2"
                    />
                    <path
                      d="M-6 -15h5m4 0h4"
                      stroke="#d74920"
                      strokeWidth="7"
                    />
                  </g>
                ),
            )}
            <circle
              cx={rail.fork}
              r={radius}
              fill="#9e4724"
              stroke="#512715"
              strokeWidth="3"
            />
            <path
              d={`M${rail.fork - radius * 0.57} 0h${radius * 0.62}l${radius * 0.5} ${(active ? 1 : -1) * radius * 0.33}`}
              stroke="#ffe680"
              strokeWidth={radius * 0.36}
              strokeLinecap="round"
            />
          </g>
        ))}
        <path d={links} stroke="#462419" fill="none" strokeWidth={t * 0.35} />
        <path d={links} stroke="#c2823a" fill="none" strokeWidth={t * 0.15} />
      </g>
    </svg>
  );
}
function mount(
  frame: Frame,
  offset: number,
  width: number,
  wheelbase: number,
): CSSProperties {
  const p = frame.vehicle(frame.distance - offset, width * wheelbase);
  return {
    left: p.x + frame.left,
    top: p.y + frame.top,
    width,
    transform: `rotate(${p.angle}rad) scaleX(${p.scale})`,
  };
}
function Car({
  count,
  index,
  frame,
  width,
  offset,
}: {
  count: number;
  index: number;
  frame: Frame;
  width: number;
  offset: number;
}) {
  const spin = `${(frame.distance - offset) / (width * 0.1)}rad`;
  return (
    <div className="rr-vehicle" style={mount(frame, offset, width, 0.6)}>
      <div className={"rr-car rr-color" + index}>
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
      </div>
      <i className="rr-wheel" style={{ rotate: spin }} />
      <i className="rr-wheel" style={{ rotate: spin }} />
    </div>
  );
}
function DriveWheels({ angle }: { angle: number }) {
  const dx = Math.cos(angle) * 18,
    dy = Math.sin(angle) * 18;
  return (
    <svg className="rr-drive-wheels" aria-hidden viewBox="0 0 408 328">
      {[94, 197, 287].map((x, i) => {
        const r = i === 0 ? 43 : 36,
          y = i === 0 ? 260 : 266;
        return (
          <g
            key={x}
            transform={`translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`}
          >
            <circle r={r} fill="#ae1017" stroke="#fbd356" strokeWidth="3" />
            {Array.from({ length: 10 }, (_, n) => (
              <path
                key={n}
                d={`M0 0V${r - 2}`}
                transform={`rotate(${n * 36})`}
                stroke="#fa443d"
                strokeWidth="6"
              />
            ))}
            <circle r="11" fill="#ffbd3b" stroke="#8a3d19" strokeWidth="3" />
          </g>
        );
      })}
      <g transform={`translate(${dx} ${dy})`}>
        <path
          d="M94 260L197 266H287"
          fill="none"
          stroke="#873b14"
          strokeWidth="17"
        />
        <path
          d="M94 259L197 265H287"
          fill="none"
          stroke="#ffbe45"
          strokeWidth="11"
        />
        {[94, 197, 287].map((x) => (
          <circle
            key={x}
            cx={x}
            cy={x === 94 ? 260 : 266}
            r="8"
            fill="#ffec90"
            stroke="#af511d"
            strokeWidth="2"
          />
        ))}
      </g>
    </svg>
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

  const stage = useRef<HTMLDivElement>(null);
  const bed = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 800, height: 400 });
  useLayoutEffect(() => {
    const node = bed.current!;
    function measure() {
      resize({
        width: node.clientWidth || 800,
        height: node.clientHeight || 400,
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const rail = useMemo(() => layoutRail(size.width, size.height), [size]);
  const grab = useRef<{ x: number; y: number; id: number } | undefined>(
    undefined,
  );
  const [steering, steer] = useState(false);
  function toot() {
    blow((n) => n + 1);
    if (!muted) toySound("train", "whistle");
  }
  const completed = useRef(false);
  const onArrival = useRef(act);
  useLayoutEffect(() => {
    onArrival.current = act;
  }, [act]);
  const finish = (s: number, back: boolean) => {
    if (completed.current) return;
    completed.current = true;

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
        ratio += dt / 2020;
        if (ratio >= 1) {
          finish(drive.side, drive.reversing);
          return;
        }
        start({ ...drive, ratio });
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, halt]);

  const current = b.journey.length;
  const route = [...b.journey];
  if (!b.end) route.push(side);
  if (drive && !drive.reversing && route.length < b.routes.length)
    route.push(0);
  const leg = drive?.reversing || b.end ? current - 1 : current;
  const u = drive?.ratio ?? 0;
  const t = 0.5 - 0.5 * Math.cos(Math.PI * u);
  const p = drive?.reversing ? 1 - t : b.end ? 1 : t;
  const final = leg === b.routes.length - 1;
  const frame = routeFrame(rail, route, leg, p, final);
  useLayoutEffect(() => {
    travel.current = 0.415 - frame.left / rail.width;
  }, [travel, frame.left, rail.width]);
  const tunnel = round.advanced ? Math.sin(Math.PI * u) ** 2 : 0;
  const cars = Math.ceil(b.total / 10);
  const engineWidth = Math.min(rail.width * 0.15, rail.height * 0.39);
  const long =
    b.routes.reduce((n, pair) => n + Math.max(0, ...pair), b.start) > 20;
  const carWidth = Math.min(
    rail.width * (long ? 0.105 : 0.131),
    rail.height * 0.318,
  );
  const space = carWidth * 1.077;
  const trailer = engineWidth * 0.505 + carWidth * 0.56;
  const links = Array.from({ length: cars }, (_, i) => {
    const a = frame.point(
      frame.distance -
        (i === 0
          ? engineWidth * 0.36
          : trailer + (i - 1) * space + carWidth * 0.32),
    );
    const z = frame.point(
      frame.distance - trailer - i * space + carWidth * 0.32,
    );
    return `M${a.x} ${a.y - carWidth * 0.175} L${z.x} ${z.y - carWidth * 0.175}`;
  }).join(" ");
  const delta = b.changes.at(-1);
  const { left, top, heights } = frame;
  return (
    <div className={"rr" + (running && !halt ? " rr-moving" : "")} ref={stage}>
      <div className="rr-railbed" ref={bed}>
        <Tracks
          links={links}
          rail={rail}
          route={route}
          frame={frame}
          count={b.routes.length}
        />
        {tunnel > 0 && (
          <div className="rr-tunnel" style={{ opacity: tunnel }} />
        )}
        <div className="rr-load">
          <img src={art("dino" + buddy)} alt="" />
          <b>{b.total}</b>
          <small> / {b.target} 只</small>
          {delta !== undefined && !running && (
            <span className="rr-count" key={current}>
              {signed(delta)}
            </span>
          )}
        </div>
        {b.routes.map(
          (pair, i) =>
            i > current && (
              <div
                key={i}
                className="rr-route"
                style={{ right: (b.routes.length - i - 1) * 18 + 1 + "%" }}
              >
                <small>第 {i + 1} 站</small>
                <strong>
                  {signed(pair[0])} 或 {signed(pair[1])}
                </strong>
              </div>
            ),
        )}
        {Array.from({ length: cars }, (_, i) => (
          <Car
            key={i}
            frame={frame}
            offset={trailer + i * space}
            width={carWidth}
            count={Math.min(10, b.total - i * 10)}
            index={i}
          />
        ))}
        <div
          className="rr-vehicle"
          style={mount(frame, 0, engineWidth, 193 / 408)}
        >
          <button
            className={"rr-engine" + (steering ? " steering" : "")}
            aria-label="点车头鸣笛，向上或向下拖动发车"
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0 || running || b.end) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (grab.current?.id !== e.pointerId) return;
              const dy = e.clientY - grab.current.y;
              steer(Math.abs(dy) > 12);
              if (Math.abs(dy) > 12) switchTo(dy > 0 ? 1 : 0);
            }}
            onPointerUp={(e) => {
              const g = grab.current;
              if (!g || g.id !== e.pointerId) return;
              grab.current = undefined;
              steer(false);
              const dy = e.clientY - g.y;
              if (Math.abs(dy) > 22) leave(dy > 0 ? 1 : 0);
              else if (Math.abs(e.clientX - g.x) < 14) toot();
            }}
            onLostPointerCapture={() => {
              grab.current = undefined;
              steer(false);
            }}
            onClick={(e) => {
              if (!e.detail || b.end) toot();
            }}
          >
            {tunnel > 0 && (
              <span className="rr-headlight" style={{ opacity: tunnel }} />
            )}
            <img
              draggable="false"
              className="rr-loco"
              src={art("train")}
              alt="小火车"
            />
            <DriveWheels angle={frame.distance / (engineWidth * 0.12)} />
            <img
              draggable="false"
              className="rr-driver"
              src={art("dino" + buddy)}
              alt=""
            />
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
          </button>
        </div>
        {!b.end &&
          !drive?.reversing &&
          b.routes[current].map((delta, j) => (
            <button
              key={current + ":" + j}
              className={
                "rr-stop" +
                (j === side ? " chosen" : "") +
                (help && b.solutionSide === j ? " advised" : "")
              }
              style={{
                left: left + (current + 1) * rail.pitch - 0.023 * rail.width,
                top: top + heights[current] + (j ? rail.rise : -rail.rise),
                opacity: Math.max(0, 1 - Math.max(0, p - 0.3) * 4),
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
        {b.end && !running && (
          <div
            className={"rr-arrival" + (b.solved ? " rr-good" : "")}
            style={{ left: "89%", top: top + heights[current] }}
          >
            {b.solved ? (
              <Check />
            ) : (
              <>
                <FlagTriangleRight />
                {b.total}
              </>
            )}{" "}
            {b.solved ? "到家啦" : "只"}
            <img alt="" src={art(b.solved ? "shell2" : "egg")} />
          </div>
        )}
      </div>
      <div className="rr-console">
        <button className="rr-horn" aria-label="鸣笛" onClick={toot}>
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
