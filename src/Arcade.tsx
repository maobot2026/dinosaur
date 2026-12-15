import { useState, useEffect, useRef, useLayoutEffect } from "react";
import {
  ChevronLeft,
  Settings,
  Undo2,
  RotateCcw,
  Volume2,
  ArrowRight,
  Footprints,
  X,
} from "lucide-react";
import { art, titleOf, zoneOf } from "./catalog";
import type { Journal } from "./journal";
import { read, silence, sound, toySound } from "./sound";
import { applyMove, changeSession, toyAt } from "./toys/adventure";
import type { ToyName } from "./toys/adventure";
import type { Toy } from "./toys/types";
import { train } from "./toys/Railway";
import { dig, bridge, jump } from "./toys/Construction";
import { balance, crane, water } from "./toys/Harbor";
import { light, fruit, time } from "./toys/Mystery";
import { animateScene } from "./toys/transfer";
import { Gesture } from "./toys/Gesture";
import "./arcade.css";

const toys: Record<ToyName, Toy> = {
  train,
  dig,
  bridge,
  jump,
  balance,
  fruit,
  crane,
  water,
  light,
  time,
};

type Props = {
  save: Journal;
  set: (s: Journal) => void;
  next: () => void;
  home: () => void;
  settings: () => void;
  chooseTrial: () => void;
  paused: boolean;
};
export default function Arcade({
  save,
  set,
  next,
  home,
  settings,
  chooseTrial,
  paused,
}: Props) {
  const level = save.active,
    name = toyAt(level),
    toy = toys[name];
  const r = save.sessions[level],
    { step, moves, solved } = r;
  const board = toy.play(r, moves);
  const { Scene } = toy;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const travel = useRef(0);
  const arena = useRef<HTMLDivElement>(null);
  const [help, assist] = useState(0);
  const [win, reveal] = useState(solved);
  const [feedback, notify] = useState(false);
  const [restart, stamp] = useState(0);
  const [first, setFirst] = useState(!moves.length);
  const intro = (r.advanced ? "plus-" : "play-") + name;
  const needsUndo = !board.guide && !solved;
  const tutor = help === 2 && !solved;
  const started = useRef(solved);
  const pause = () => {
    silence();
    settings();
  };
  useEffect(() => {
    if (save.voice && !solved) {
      if (step === 0 && !moves.length) read(intro, board.speech);
      else read(board.speech);
    }
    return silence;
  }, []);
  useEffect(() => {
    if (!solved || win || paused) return;
    const duration = reduced
      ? 80
      : name === "time"
        ? 2400
        : name === "light"
          ? 1950
          : 1450;
    return animateScene(arena.current!, duration, (elapsed) => {
      if (elapsed < duration) return;
      reveal(true);
      if (!started.current) {
        if (save.music) sound("win");
        if (save.voice)
          read(r.attempts > 0 && !r.hint ? "selfCorrect" : "yay-" + name);
        started.current = true;
      }
    });
  }, [solved, win, paused, save.voice, save.music]);
  useEffect(() => {
    if (solved || !moves.length || !board.feedback) {
      notify(false);
      return;
    }
    notify(true);
    const id = setTimeout(() => notify(false), 3500);
    return () => clearTimeout(id);
  }, [moves, solved]);
  useLayoutEffect(() => {
    if (!tutor || needsUndo) return;
    const target = board.guide;
    const el = Array.from(
      arena.current!.querySelectorAll<HTMLElement>("[data-move]"),
    ).find((e) => e.dataset.move === target);
    el?.setAttribute("data-glow", "");
    return () => el?.removeAttribute("data-glow");
  }, [tutor, needsUndo, moves, board.guide, restart]);
  function act(move: string, ...more: string[]) {
    if (paused || solved) return;
    const path = [...moves, move, ...more];
    const changed = toy.play(r, path);
    if (save.music) toySound(name, move);
    setFirst(false);
    if (help === 1 || changed.solved) assist(0);
    if (changed.solved) silence();
    set(applyMove(save, path, changed));
  }
  function rewind(all = false) {
    if (solved || !moves.length) return;
    silence();
    if (save.music) sound("again");
    set(
      changeSession(save, {
        moves: all ? [] : moves.slice(0, -1),
        restarts: r.restarts + Number(all),
      }),
    );
    travel.current = 0;
    stamp((n) => n + 1);
    notify(false);
  }
  function ask(stage: number) {
    if (!stage) {
      assist(0);
      silence();
      return;
    }
    assist(stage);
    if (save.voice)
      read(stage === 1 ? "dad-" + name : needsUndo ? "toyUndo" : "toyDemo");
    set(changeSession(save, { hint: Math.max(stage, r.hint) }));
  }
  return (
    <main
      className={"arcade arcade-" + name + (paused ? " arcade-paused" : "")}
      data-game={name}
      data-stage={step}
    >
      <Backdrop
        zone={zoneOf(level)}
        name={name}
        paused={paused}
        reduced={reduced}
        travel={travel}
      />
      <header className="playbar">
        <button className="round" onClick={home} aria-label="返回地图">
          <ChevronLeft />
        </button>
        <div className="toy-brand">
          <strong>{titleOf(level)}</strong>
          {save.trial ? (
            <button
              className="trial-jump"
              aria-label="试玩选关"
              onClick={() => {
                silence();
                chooseTrial();
              }}
            >
              试玩 · 第{step + 1}题
            </button>
          ) : (
            <div
              className="toy-stars"
              aria-label={`第${step + 1}个挑战，共3个`}
            >
              {[0, 1, 2].map((i) => (
                <img
                  key={i}
                  src={art("star")}
                  className={i < step || (i === step && solved) ? "bright" : ""}
                  alt=""
                />
              ))}
            </div>
          )}
        </div>
        <div className="toy-task" aria-live="polite">
          <button
            aria-label="重听题目"
            onClick={() =>
              solved ? read("yay-" + name) : read(intro, board.speech)
            }
          >
            <Volume2 />
          </button>
          <div>
            <strong>{board.goal}</strong>
            {board.math && <span>{board.math}</span>}
          </div>
        </div>
        <div className="toy-tools">
          <button
            disabled={solved}
            aria-label="爸爸对讲机"
            className="toy-radio"
            onClick={() => ask(help ? 0 : 1)}
          >
            <img src={art("radio")} alt="" />
            提示
          </button>
          <button
            disabled={!moves.length || solved}
            className="round"
            data-glow={help > 0 && needsUndo ? "" : undefined}
            onClick={() => rewind()}
            aria-label="后退一步"
          >
            <Undo2 />
          </button>
          <button
            disabled={!moves.length || solved}
            className="round"
            onClick={() => rewind(true)}
            aria-label="重新开始"
          >
            <RotateCcw />
          </button>
          <button className="round" onClick={pause} aria-label="设置">
            <Settings />
          </button>
        </div>
      </header>
      {help > 0 && !solved && (
        <aside className="toy-clue">
          {save.voice && (
            <button aria-label="重听提示" onClick={() => ask(help)}>
              <Volume2 />
            </button>
          )}
          <b>
            {tutor
              ? needsUndo
                ? "先退一步，跟着亮光试试看。"
                : "跟着亮光，自己试试！"
              : board.hint}
          </b>
          {!tutor && (
            <button className="step-guide" onClick={() => ask(2)}>
              <Footprints />
              带我做
            </button>
          )}
          <button aria-label="我来试试" onClick={() => ask(0)}>
            <X />
          </button>
        </aside>
      )}
      {feedback && !help && !solved && (
        <div className="toy-notice" role="status">
          {board.feedback}
        </div>
      )}
      <div
        className={"arena" + (first ? " just-arrived" : "")}
        ref={arena}
        onPointerDownCapture={() => setFirst(false)}
        inert={win || paused}
      >
        <Scene
          travel={travel}
          key={restart}
          board={board}
          moves={moves}
          round={r}
          act={act}
          help={help === 1}
          buddy={save.buddy}
          muted={!save.music}
          reduced={reduced}
        />
        {first && step === 0 && !reduced && !paused && !help && !solved && (
          <Gesture game={name} />
        )}
      </div>
      {win && (
        <aside className="toy-win">
          <img src={art(step === 2 ? "diamond" : "star")} alt="" />
          <strong>
            {step === 2 ? "水晶到手！" : ["成功啦！", "再来一关！"][step]}
          </strong>
          <button onClick={next} className="primary">
            {step === 2 ? "领取奖励" : "下一步"}
            <ArrowRight />
          </button>
        </aside>
      )}
    </main>
  );
}

function Backdrop({
  zone,
  name,
  paused,
  reduced,
  travel,
}: {
  travel: { current: number };
  zone: number;
  name: string;
  paused: boolean;
  reduced: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced) return;
    const controller = new AbortController();
    void import("./scenery")
      .then(({ scenery }) => {
        if (host.current && !controller.signal.aborted)
          return scenery(host.current, name, zone, controller.signal, travel);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [zone, name, reduced]);
  return (
    <div
      className="toy-land"
      style={{ backgroundImage: `url(${art("scene" + zone)})` }}
      aria-hidden
      ref={host}
      data-paused={paused}
    />
  );
}
