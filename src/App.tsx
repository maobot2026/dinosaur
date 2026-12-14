import { useEffect, useState } from "react";
import {
  advance,
  collection,
  completed,
  KEY,
  load,
  openLevel,
  type Journal,
} from "./journal";
import { zoneOf } from "./catalog";
import { Effects, Finish, MapScreen, Panels, type Panel } from "./World";
import { music, silence, sound, wake } from "./sound";
import Play from "./Play";
import { advanceToy, enterToy } from "./toys/adventure";
import Arcade from "./Arcade";

export default function App() {
  const [save, set] = useState(() => load());
  const [view, show] = useState<"map" | "play" | "finish">("map");
  const [panel, open] = useState<Panel>(null);
  const [complete, celebrate] = useState(false);
  const [friend, reveal] = useState<number>();
  const [warning, notify] = useState(false);
  const run = save.runs[save.active];
  const session = save.sessions[save.active];
  const zone = view === "play" ? zoneOf(save.active) : 5;
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      notify(true);
    }
  }, [save]);
  useEffect(() => {
    music(save.music, zone);
    return () => music(false, zone);
  }, [save.music, zone]);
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
  function enter(level: number) {
    const s = level === 20 ? openLevel(save, level) : enterToy(save, level);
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
      {view === "map" && <MapScreen save={save} open={open} enter={enter} />}
      {view === "play" && session && (
        <Arcade
          key={save.active + ":" + session.step}
          save={save}
          set={set}
          next={next}
          home={home}
          settings={() => open("settings")}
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
      <Effects
        where={
          view === "map"
            ? "map"
            : view === "finish" || run?.solved || session?.solved
              ? "win"
              : "playing"
        }
      />
      <Panels
        panel={panel}
        open={open}
        save={save}
        enter={enter}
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
