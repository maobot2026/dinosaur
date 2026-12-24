import { useEffect, useState } from "react";
import {
  advance,
  collection,
  completed,
  KEY,
  load,
  openLevel,
  resetProgress,
  trialJournal,
  type ResetKind,
  type Journal,
} from "./journal";
import { zoneOf } from "./catalog";
import { Effects, Finish, MapScreen, Panels, type Panel } from "./World";
import { music, silence, sound, wake } from "./sound";
import Play from "./Play";
import { advanceToy, enterToy, startStage } from "./toys/adventure";
import Arcade from "./Arcade";
import Camp from "./camp/Camp";
import {
  emptyCamp,
  startRun,
  route,
  setRun,
  previewTrack,
} from "./camp/course";

function lessonPreview(progress: Journal) {
  const track = previewTrack();
  if (!track) return null;
  const preview = trialJournal(progress);
  const data = preview.camp ?? emptyCamp();
  return {
    ...preview,
    camp: setRun(data, track, startRun(data, route(track, data))),
  };
}

export default function App() {
  const [progress, saveProgress] = useState(() => load());
  const [trial, setTrial] = useState<Journal | null>(() =>
    lessonPreview(progress),
  );
  const save = trial ?? progress;
  const set = trial ? setTrial : saveProgress;
  const [view, show] = useState<"map" | "play" | "finish" | "camp">(
    trial ? "camp" : "map",
  );
  const [panel, open] = useState<Panel>(null);
  const [complete, celebrate] = useState(false);
  const [friend, reveal] = useState<number>();
  const [warning, notify] = useState(false);
  const run = save.runs[save.active];
  const session = save.sessions[save.active];
  const zone = view === "play" ? zoneOf(save.active) : 5;
  useEffect(() => {
    if (trial) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      notify(true);
    }
  }, [progress]);
  useEffect(() => {
    music(view !== "camp" && save.music, zone);
    return () => music(false, zone);
  }, [save.music, zone, view]);
  useEffect(() => {
    const mute = () => {
      if (document.hidden) silence();
    };
    document.addEventListener("visibilitychange", mute);
    return () => {
      silence();
      document.removeEventListener("visibilitychange", mute);
    };
  }, []);
  function home() {
    silence();
    open(null);
    show("map");
  }
  function enterCamp() {
    silence();
    open(null);
    show("camp");
  }
  function toggleTrial() {
    home();
    if (trial) setTrial(null);
    else {
      setTrial(trialJournal(progress));
      open("trial");
    }
  }
  function reset(kind: ResetKind) {
    if (trial) return;
    silence();
    saveProgress(resetProgress(progress, kind));
    show("map");
    open("resetDone");
  }
  function enter(level: number, step?: number) {
    const s =
      level === 20
        ? openLevel(save, level, step)
        : trial && step !== undefined
          ? startStage(save, level, step)
          : enterToy(save, level);
    if (s === save) return;
    silence();
    open(null);
    set(s);
    show("play");
    if (s.music) sound("go");
  }
  function next() {
    silence();
    const s = session ? advanceToy(save) : advance(save);
    set(s);
    if (!s.runs[s.active] && !s.sessions[s.active]) {
      celebrate(completed(s) === 20 && completed(save) === 19);
      reveal(collection(s).find((i) => !collection(save).includes(i)));
      show("finish");
      if (save.music) sound("finish");
    }
  }
  return (
    <div className="game" onClickCapture={wake} onKeyDown={wake}>
      {view === "map" && (
        <MapScreen
          save={save}
          open={open}
          enter={enter}
          camp={enterCamp}
          exitTrial={toggleTrial}
        />
      )}
      {view === "camp" && (
        <Camp
          save={save}
          set={set}
          home={home}
          settings={() => open("settings")}
          paused={panel !== null}
          exitTrial={toggleTrial}
        />
      )}
      {view === "play" && session && (
        <Arcade
          key={save.active + ":" + session.step + ":" + session.seed}
          save={save}
          set={set}
          next={next}
          home={home}
          settings={() => open("settings")}
          chooseTrial={() => open("trial")}
          paused={panel !== null}
        />
      )}
      {view === "play" && run && (
        <Play
          key={save.active + ":" + run.step}
          save={save}
          set={set}
          home={home}
          next={next}
          settings={() => open("settings")}
        />
      )}
      {view === "finish" && (
        <Finish
          save={save}
          complete={complete}
          level={save.active}
          buddy={save.buddy}
          newFriend={friend}
          enter={enter}
          home={home}
          voice={save.voice}
        />
      )}
      {view !== "camp" && (
        <Effects
          where={
            view === "map"
              ? "map"
              : view === "finish" || run?.solved || session?.solved
                ? "win"
                : "playing"
          }
        />
      )}
      <Panels
        camp={enterCamp}
        panel={panel}
        open={open}
        save={save}
        enter={enter}
        reset={reset}
        toggleTrial={toggleTrial}
        change={(patch) => set({ ...save, ...patch })}
      />
      {warning && (
        <span className="warning">
          浏览器无法保存，本次进度仅在当前页面有效。
        </span>
      )}
    </div>
  );
}
