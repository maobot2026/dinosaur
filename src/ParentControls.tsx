import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  Gamepad2,
  UnlockKeyhole,
  Undo2,
  Trash2,
  BookOpen,
  TriangleAlert,
  Gift,
} from "lucide-react";
import { regions } from "./catalog";
import { collection, completed, type Journal, type ResetKind } from "./journal";
import "./parent.css";

export function Hold({
  go,
  confirm = false,
}: {
  go: () => void;
  confirm?: boolean;
}) {
  const timer = useRef(0);
  const [holding, set] = useState(false);
  function cancel() {
    window.clearTimeout(timer.current);
    set(false);
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, []);
  function start() {
    cancel();
    set(true);
    timer.current = window.setTimeout(
      () => {
        if (!document.hidden) go();
      },
      confirm ? 2000 : 900,
    );
  }
  return (
    <button
      type="button"
      className={
        "hold secondary " +
        (confirm ? "confirm " : "") +
        (holding ? "held" : "")
      }
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) start();
      }}
      onPointerMove={(e) => {
        if (!holding) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={cancel}
    >
      {confirm ? "长按 2 秒确认" : "长按进入爸爸观察站"}
    </button>
  );
}
const options = {
  levels: {
    title: "重置关卡，保留伙伴",
    label:
      "从第一关重新开始。清除星星、水晶和未完成的挑战，保留已收集的伙伴和学习记录。",
    Icon: Undo2,
  },
  records: {
    title: "仅清除学习记录",
    label:
      "清除历次答题记录和旧版成绩。保留关卡进度、星星、水晶和伙伴。新题会重新适应难度。",
    Icon: BookOpen,
  },
  all: {
    title: "重置全部游戏进度",
    label:
      "清除所有关卡、星星、水晶、纪念品和学习记录。图鉴恢复为最初的两位伙伴。",
    Icon: Trash2,
  },
};
export function ProgressManager({
  save,
  reset,
}: {
  save: Journal;
  reset: (kind: ResetKind) => void;
}) {
  const [choice, choose] = useState<ResetKind>();
  const item = choice && options[choice];
  return (
    <div className="parent-menu">
      <p className="parent-caption">
        已过 {completed(save)} 关 · {collection(save).length} 位伙伴 ·{" "}
        {save.gems.length} 颗水晶
      </p>
      {choice && item ? (
        <div className="parent-confirm">
          <h3>
            <TriangleAlert />
            {item.title}
          </h3>
          <p>{item.label}</p>
          <strong>确认后无法撤销。提前松手可取消。</strong>
          <Hold key={choice} confirm go={() => reset(choice)} />
          <button className="secondary" onClick={() => choose(undefined)}>
            取消
          </button>
        </div>
      ) : (
        <>
          {(Object.keys(options) as ResetKind[]).map((kind) => {
            const { title, label, Icon } = options[kind];
            return (
              <button
                className={"reset-choice " + kind}
                key={kind}
                aria-label={title}
                onClick={() => choose(kind)}
              >
                <Icon />
                <span>
                  {title}
                  <small>{label}</small>
                </span>
                <ChevronRight />
              </button>
            );
          })}
          <p className="parent-caption">
            只更改本浏览器的存档，保留语音和音乐设置。
          </p>
        </>
      )}
    </div>
  );
}
export function ParentActions({
  trial,
  manage,
}: {
  trial: () => void;
  manage: () => void;
}) {
  return (
    <div className="parent-actions">
      <button onClick={trial}>
        <UnlockKeyhole />
        爸爸试玩 · 解锁全部关卡
      </button>
      <button onClick={manage}>进度管理</button>
    </div>
  );
}
export function TrialMenu({
  enter,
  exit,
}: {
  enter: (level: number, step: number) => void;
  exit: () => void;
}) {
  const [step, pick] = useState(0);
  return (
    <div className="trial-menu">
      <p className="parent-caption">
        所有关卡已解锁。退出或刷新后回到小宝的存档。
      </p>
      <div className="trial-step">
        {[0, 1, 2].map((i) => (
          <button key={i} aria-pressed={step === i} onClick={() => pick(i)}>
            第 {i + 1} 个挑战
          </button>
        ))}
      </div>
      {regions.map(({ name, levels }, zone) => (
        <section key={name}>
          <h3>{name}</h3>
          <div>
            {levels.map((title, i) => (
              <button key={title} onClick={() => enter(4 * zone + i, step)}>
                <small>{i < 2 ? "基础" : "进阶"}</small>
                {title}
              </button>
            ))}
          </div>
        </section>
      ))}
      <div className="parent-actions">
        <button onClick={() => enter(20, step)}>
          <Gift />
          水晶宝箱
        </button>
        <button onClick={exit}>
          <Gamepad2 />
          退出试玩
        </button>
      </div>
    </div>
  );
}
