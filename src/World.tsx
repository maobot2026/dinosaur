import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ChevronRight,
  Check,
  LockKeyhole,
  Settings,
  Star,
  X,
  Repeat2,
  Play,
  Volume2,
} from "lucide-react";
import { art, dinos, regions, relics, titleOf, zoneOf } from "./catalog";
import {
  bonusOpen,
  collection,
  completed,
  nextChallenge,
  nextLevel,
  stats,
  type Journal,
  type ResetKind,
} from "./journal";
import { toyAt, unlocked, toyReport } from "./toys/adventure";
import {
  TrainFront,
  Pickaxe,
  Construction,
  Footprints,
  Scale,
  Cherry,
  Container,
  Waves,
  Sun,
  History,
} from "lucide-react";
import {
  Hold,
  ParentActions,
  ProgressManager,
  TrialMenu,
} from "./ParentControls";
import { CampReport } from "./camp/Report";
import { Trophy } from "lucide-react";
import { read, silence, sound } from "./sound";

export function Effects({ where }: { where: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controller = new AbortController();
    void import("./effects")
      .then((mod) => {
        if (host.current && !controller.signal.aborted)
          return mod.createEffects(host.current, controller.signal);
      })
      .catch(() => {
        /* Scenes and touch controls are independent of GPU effects. */
      });
    return () => controller.abort();
  }, []);
  return <div className="effects" data-where={where} aria-hidden ref={host} />;
}
export function Buddy({ id, joy = false }: { id: number; joy?: boolean }) {
  if (id !== 0)
    return (
      <img
        data-dino={id}
        className={joy ? "dino happy" : "dino"}
        src={art("dino" + id)}
        alt={dinos[id][0]}
      />
    );
  return (
    <span
      className={"poses " + (joy ? "happy" : "")}
      role="img"
      aria-label="小橙"
    >
      {[0, 1, 2, 3].map((i) => (
        <img key={i} src={art("pose" + i)} alt="" />
      ))}
    </span>
  );
}
export function Pop({
  close,
  children,
  title,
  className = "",
}: {
  close: () => void;
  children: ReactNode;
  title: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={className}
    >
      <div className="paper">
        <button className="round close" aria-label="关闭" onClick={close}>
          <X />
        </button>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
export type Panel =
  | number
  | "dex"
  | "settings"
  | "report"
  | "prizes"
  | "campReport"
  | "progress"
  | "resetDone"
  | "trial"
  | null;
type Props = {
  save: Journal;
  open: (p: Panel) => void;
  enter: (level: number, step?: number) => void;
};
export function MapScreen({
  save,
  open,
  enter,
  exitTrial,
  camp,
}: Props & { exitTrial: () => void; camp: () => void }) {
  const level = nextLevel(save);
  const current = zoneOf(level);
  const stars =
    completed(save) * 3 +
    Object.entries({ ...save.runs, ...save.sessions }).reduce(
      (n, [l, r]) =>
        n +
        (Number(l) < 20 && !save.done.includes(+l)
          ? r.step + Number(r.solved || ("seeking" in r && r.seeking))
          : 0),
      0,
    );
  return (
    <main className="world">
      <picture>
        <source media="(orientation:portrait)" srcSet={art("portrait")} />
        <img className="island" src={art("island")} alt="恐龙岛探险地图" />
      </picture>
      <div className="map-life" aria-hidden>
        <span className="map-flow" />
        <span className="map-flight">
          <img src={art("dino6")} alt="" />
        </span>
        {save.done.some((n) => n < 4) && (
          <img className="map-engine" src={art("train")} alt="" />
        )}
        {save.done.some((n) => zoneOf(n) === 1) && (
          <span className="map-crossing">
            <img alt="" src={art("dino1")} />
          </span>
        )}
        {save.done.some((n) => zoneOf(n) === 2) && (
          <img className="map-hatch" src={art("shell2")} alt="" />
        )}
        {save.done.some((n) => zoneOf(n) === 3) && (
          <>
            <i className="map-beacon" />
            <img className="map-sailing" src={art("boat")} alt="" />
          </>
        )}
        {save.done.some((n) => zoneOf(n) === 4) && <i className="map-glow" />}
      </div>
      <h1>
        <img src={art("title")} alt="小宝的恐龙岛" />
      </h1>
      <div className="balance">
        {save.trial ? (
          <>
            <button
              className="counter trial-badge"
              onClick={() => open("trial")}
            >
              试玩选关
            </button>
            <button className="counter trial-badge" onClick={exitTrial}>
              退出试玩
            </button>
          </>
        ) : (
          <>
            <button
              className="counter"
              aria-label={`已收集 ${stars} 颗星星`}
              onClick={() => open("prizes")}
            >
              <img src={art("star")} alt="" />
              {stars}
              <small>/60</small>
            </button>
            <button
              className="counter"
              aria-label="我的水晶"
              onClick={() => open("prizes")}
            >
              <img src={art("diamond")} alt="" />
              {save.gems.length}
            </button>
          </>
        )}
        <button
          className="round"
          aria-label="设置"
          onClick={() => open("settings")}
        >
          <Settings />
        </button>
      </div>
      {regions.map(({ name, x, y, px, py }, i) => {
        const n = save.done.filter((l) => zoneOf(l) === i).length;
        return (
          <button
            style={
              {
                "--x": x + "%",
                "--y": y + "%",
                "--px": px + "%",
                "--py": py + "%",
              } as CSSProperties
            }
            className={`pin pin${i} ${current === i ? "current" : ""}`}
            key={name}
            aria-label={name}
            onClick={() => open(i)}
          >
            {n > 0 && (
              <span aria-hidden className="village">
                <img
                  src={art(["dino4", "dino2", "shell2", "boat", "dino6"][i])}
                  alt=""
                />
                {n >= 2 && (
                  <img className="little" src={art("diamond")} alt="" />
                )}
                {n >= 3 && (
                  <img className="little" src={art("diamond")} alt="" />
                )}
              </span>
            )}
            <span className="pin-label">
              <b>{n === 4 ? <Check /> : i + 1}</b>
              {name}
            </span>
            <span className="jewels">
              {[0, 1, 2, 3].map((j) => (
                <i key={j} className={j < n ? "lit" : ""} />
              ))}
            </span>
            {n === 4 && <span className="flag">★</span>}
          </button>
        );
      })}
      <button
        className="companion"
        onClick={() => open("dex")}
        aria-label="更换伙伴"
      >
        <Buddy id={save.buddy} />
        <span>
          {dinos[save.buddy][0]} <Repeat2 size={18} />
        </span>
      </button>
      <button className="camp-entry" onClick={camp}>
        <Trophy />
        决赛训练营
      </button>
      <button className="primary begin" onClick={() => enter(level)}>
        <Play fill="currentColor" />
        {save.runs[level] || save.sessions[level]
          ? "继续冒险"
          : level === 20
            ? "隐藏挑战"
            : completed(save)
              ? "继续探险"
              : "开始冒险"}
      </button>
      <div className="inventory">
        <button onClick={() => open("dex")}>
          <img src={art("book")} alt="" />
          <b>恐龙图鉴</b>
        </button>
        <button onClick={() => open("prizes")}>
          <img src={art("chest")} alt="" />
          <b>宝藏</b>
          {bonusOpen(save) && !save.done.includes(20) && <i />}
        </button>
      </div>
    </main>
  );
}
const emblems = {
  train: TrainFront,
  dig: Pickaxe,
  bridge: Construction,
  jump: Footprints,
  balance: Scale,
  fruit: Cherry,
  crane: Container,
  water: Waves,
  light: Sun,
  time: History,
};
function Area({
  id,
  save,
  enter,
}: {
  id: number;
  save: Journal;
  enter: Props["enter"];
}) {
  return (
    <>
      <div
        className="area-pic"
        style={{ backgroundImage: `url(${art("scene" + id)})` }}
      >
        <img src={art(regions[id].icon)} alt="" />
      </div>
      <div className="stops">
        {regions[id].levels.map((title, i) => {
          const l = id * 4 + i,
            done = save.done.includes(l),
            locked = !unlocked(save, l);
          const Icon = emblems[toyAt(l)];
          return (
            <button key={i} disabled={locked} onClick={() => enter(l)}>
              <b className={"emblem" + (i > 1 ? " hard" : "")}>
                <Icon />
              </b>
              <div className="stop-title">
                {title}
                <small>
                  {i < 2 ? "基础" : "进阶"} ·{" "}
                  {locked ? "先过第" + (i - 1) + "关" : i + 1 + " 关"}
                </small>
              </div>
              <span>
                {locked ? (
                  <LockKeyhole />
                ) : done ? (
                  <>
                    <Star fill="#ffd02f" />
                    重玩
                  </>
                ) : save.runs[l] || save.sessions[l] ? (
                  "继续"
                ) : (
                  "出发"
                )}
              </span>
              {!locked && <ChevronRight />}
            </button>
          );
        })}
      </div>
    </>
  );
}
function Dex({ save, pick }: { save: Journal; pick: (i: number) => void }) {
  const [focus, set] = useState(save.buddy);
  const ids = collection(save);
  const [name, species, trait, info] = dinos[focus];
  return (
    <>
      <div className="profile">
        <Buddy id={focus} joy />
        <div>
          <h3>
            {name} · {species}
          </h3>
          <strong>{trait}</strong>
          <p>{info}</p>
        </div>
      </div>
      <div className="shelf">
        {dinos.map(([name], i) => (
          <button
            key={i}
            disabled={!ids.includes(i)}
            aria-pressed={i === focus}
            onClick={() => {
              silence();
              set(i);
              if (save.voice) read(name + "，" + dinos[i][3]);
            }}
          >
            <img data-dino={i} src={art("dino" + i)} alt="" />
            {ids.includes(i) ? name : <LockKeyhole size={17} />}
          </button>
        ))}
      </div>
      <button className="primary" onClick={() => pick(focus)}>
        和{name}一起冒险 <ArrowRight />
      </button>
    </>
  );
}
function Report({ save }: { save: Journal }) {
  const rows = stats(save);
  const recent = toyReport(save);
  const weak = rows
    .filter((r) => r.total > r.solo)
    .sort((a, b) => a.solo / a.total - b.solo / b.total)[0];
  return (
    <div className="report">
      <h3>近 7 天 · {rows.reduce((a, r) => a + r.total, 0)} 个挑战</h3>
      {rows.length > 0 ? (
        <>
          <table>
            <thead>
              <tr>
                {["能力", "独立", "重试", "提示", "演示"].map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>
                    {row.solo}/{row.total}
                  </td>
                  <td>{row.retry}</td>
                  <td>{row.hint}</td>
                  <td>{row.demo}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {recent.length > 0 && (
            <p>
              玩过 {recent.length} 种玩具 · 自己完成{" "}
              {recent.reduce((n, r) => n + r.independent, 0)} 次（含重试）
            </p>
          )}
          {recent
            .filter((r) => r.improved)
            .map((r) => (
              <p key={r.name}>「{titleOf(r.level)}」从需要帮忙到自己完成了！</p>
            ))}
          <p>
            {weak
              ? `下次可以一起试试「${weak.label}」，让小宝讲讲自己的方法。`
              : "这些挑战都是小宝自己一次完成的！"}
          </p>
        </>
      ) : (
        <p>完成第一个挑战后，这里就有记录啦。</p>
      )}
      <p className="fine">
        主动试摆、撤销和重听不影响独立记录。只有数学判断出错才计重试。数据只保存在当前浏览器。
      </p>
      {!!save.old.rounds && (
        <p>
          旧版已玩 {save.old.rounds} 局，最佳 {save.old.best}/5
        </p>
      )}
    </div>
  );
}
export function Panels({
  panel,
  save,
  open,
  enter,
  change,
  reset,
  toggleTrial,
  camp,
}: {
  camp: () => void;
  reset: (kind: ResetKind) => void;
  toggleTrial: () => void;
  panel: Panel;
  change: (s: Partial<Journal>) => void;
} & Props) {
  const close = () => {
    silence();
    open(null);
  };
  if (panel === null) return null;
  if (typeof panel === "number")
    return (
      <Pop title={regions[panel].name} close={close}>
        <Area id={panel} save={save} enter={enter} />
      </Pop>
    );
  if (panel === "trial" && save.trial)
    return (
      <Pop key="trial" title="爸爸试玩" className="trial-panel" close={close}>
        <button className="cc-parentlink" onClick={camp}>
          <Trophy />
          试玩决赛训练营
        </button>
        <TrialMenu enter={enter} exit={toggleTrial} />
      </Pop>
    );
  if (panel === "campReport" && !save.trial)
    return (
      <Pop title="决赛训练报告" className="cc-report" close={close}>
        <CampReport save={save} change={change} />
      </Pop>
    );
  if (panel === "progress" && !save.trial)
    return (
      <Pop key="progress" title="进度管理" close={close}>
        <ProgressManager save={save} reset={reset} />
      </Pop>
    );
  if (panel === "resetDone")
    return (
      <Pop key="done" title="进度已更新" close={close}>
        <button className="primary" onClick={close}>
          回到岛上
        </button>
      </Pop>
    );
  if (panel === "report" && !save.trial)
    return (
      <Pop title="爸爸观察站" close={close}>
        <ParentActions trial={toggleTrial} manage={() => open("progress")} />
        <button className="cc-parentlink" onClick={() => open("campReport")}>
          <Trophy />
          决赛训练报告与设置
        </button>
        <Report save={save} />
      </Pop>
    );
  if (panel === "dex")
    return (
      <Pop
        title={`恐龙图鉴  ${collection(save).length}/12`}
        close={close}
        className="dex"
      >
        <Dex
          save={save}
          pick={(i) => {
            change({ buddy: i });
            close();
          }}
        />
      </Pop>
    );
  if (panel === "prizes")
    return (
      <Pop title="我的宝藏" close={close}>
        <img className="prize" src={art("chest")} alt="" />
        <h3>
          已过 {completed(save)} 关 · 发现 {save.gems.length} 颗水晶
        </h3>
        <p>
          每个小游戏关卡首次集齐三颗星，就能拿一颗水晶。集到第一颗就能玩宝箱啦！
        </p>
        {save.old.buildings.length > 0 && (
          <p>
            老朋友的纪念品 ·{" "}
            {save.old.buildings.map((id) => relics[id]).join("、")}
          </p>
        )}
        <button
          className="primary"
          disabled={!bonusOpen(save)}
          onClick={() => enter(20)}
        >
          {bonusOpen(save) ? "挑战水晶宝箱" : "找 1 颗水晶或过 4 关解锁"}
        </button>
      </Pop>
    );
  return (
    <Pop title="探险设置" close={close}>
      {(["voice", "music"] as const).map((key) => (
        <button
          className="switch"
          role="switch"
          key={key}
          aria-checked={save[key]}
          onClick={() => {
            if (key === "voice") {
              silence();
              if (!save.voice) read("我们出发吧！");
            }
            change({ [key]: !save[key] });
          }}
        >
          {key === "voice" ? "语音陪伴" : "音乐和音效"}
          <span>{save[key] ? "开" : "关"}</span>
        </button>
      ))}
      {save.trial ? (
        <div className="parent-actions">
          <button onClick={() => open("trial")}>试玩选关</button>
          <button onClick={toggleTrial}>退出试玩</button>
        </div>
      ) : (
        <Hold
          go={() => {
            open("report");
            if (save.music) sound();
          }}
        />
      )}
    </Pop>
  );
}
export function Finish({
  save,
  level,
  buddy,
  newFriend,
  enter,
  home,
  voice,
  complete,
}: {
  save: Journal;
  level: number;
  buddy: number;
  newFriend?: number;
  complete: boolean;
  enter: Props["enter"];
  home: () => void;
  voice: boolean;
}) {
  const name = level === 20 ? "水晶宝箱" : titleOf(level);
  const next = !complete && level < 20 ? nextChallenge(save) : undefined;
  const msg = complete
    ? "恐龙岛大团圆！"
    : newFriend !== undefined
      ? `新朋友${dinos[newFriend][0]}来啦！`
      : level === 20
        ? "宝箱打开啦！"
        : `${name}，挑战成功！`;
  return (
    <main
      className="finish"
      style={{ backgroundImage: `url(${art("scene5")})` }}
    >
      <div className="victory">
        <div className="trio">
          {[0, 1, 2].map((i) => (
            <img key={i} src={art("star")} alt="" />
          ))}
        </div>
        {complete ? (
          <div className="family">
            {dinos.map(([label], i) => (
              <img key={i} data-dino={i} src={art("dino" + i)} alt={label} />
            ))}
          </div>
        ) : (
          <Buddy id={newFriend ?? buddy} joy />
        )}
        <h2>
          {msg}
          {voice && (
            <button aria-label="听一听" onClick={() => read(msg)}>
              <Volume2 />
            </button>
          )}
        </h2>
        {complete && <p>20 关全部完成，12 位伙伴到齐啦！</p>}
        <div className="actions">
          <button className="secondary" onClick={home}>
            回到岛上
          </button>
          {next !== undefined && (
            <button className="primary" onClick={() => enter(next)}>
              下一关 <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
