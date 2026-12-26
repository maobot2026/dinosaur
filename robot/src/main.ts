import "./style.css";
import { T, clamp } from "./parts";
import { paintDesk, imprint } from "./paper";
import { Bench } from "./bench";
import { order, tools } from "./robot";
import { freshMark, Playfield } from "./world";
import { WorldView } from "./view";
import {
  ui,
  paper,
  dialog,
  modal,
  deskPage,
  map,
  controls,
  icon,
  action,
  button,
} from "./ui";
import { load, store } from "./state";
import { wake, fx, audio } from "./sound";

const canvas = document.querySelector<HTMLCanvasElement>("#toys")!;
paintDesk();
function start() {
  const save = load();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const bench = new Bench(save.look);
  let mode = "home",
    list = false,
    paused = false,
    time = 0,
    view: WorldView | undefined,
    editFromGame = false;
  let snap = 0,
    drag: { x: number; y: number } | null = null,
    movePointer = -1,
    turnPointer = -1,
    startX = 0;
  let success = 0,
    wait = 0,
    doneTime = 0,
    lastCue = "";
  let looseX = 0,
    looseY = 0;
  const held = new Map<number, string>(),
    keys = new Set<string>();
  let jump = false,
    arm = false;
  const clear = () => {
    held.clear();
    keys.clear();
    jump = arm = false;
    turnPointer = movePointer = -1;
    if (!snap) {
      drag = null;
      ui.classList.remove("dragging");
    }
    document
      .querySelectorAll(".held")
      .forEach((el) => el.classList.remove("held"));
  };
  function size() {
    renderer.setPixelRatio(
      Math.min(
        1.75,
        devicePixelRatio,
        Math.sqrt(2350000 / (innerHeight * innerWidth)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    const dock = paper.querySelector(".dock")?.getBoundingClientRect();
    const pad = document.getElementById("loose");
    if (dock && pad) {
      looseX = dock.left + dock.width * 0.5;
      looseY = dock.top + dock.height * 0.5;
      pad.style.left = looseX + "px";
      pad.style.top = looseY + "px";
    }
  }
  const show = (next: string) => {
    dialog.innerHTML = "";
    ui.className = "";
    paused = false;
    clear();
    mode = next;
    document.body.dataset.mode = mode;
    lastCue = "";
    if (next === "play" && view) {
      paper.innerHTML = "";
      controls(view.world.id, save);
    } else if (next === "map") {
      map(save);
    } else {
      bench.reset();
      bench.showFriends(save.complete);
      if (next === "build") {
        success = 0;
        snap = 0;
        wait = time;
        drag = null;
      }
      deskPage(save, next, list, editFromGame);
    }
    if (!["edit", "play"].includes(mode)) {
      view?.dispose();
      view = undefined;
      editFromGame = false;
    }
    canvas.hidden = mode === "map";
    size();
  };
  const play = (id: number, restart = false) => {
    if (restart || (save.marks[id].saved && save.complete[id]))
      save.marks[id] = freshMark();
    save.current = id;
    store(save);
    view?.dispose();
    const w = new Playfield(id, save.marks[id], save.look, fx, (m) => {
      save.marks[id] = m;
      store(save);
    });
    w.starred = save.stars[id] || false;
    view = new WorldView(w);
    doneTime = 0;
    show("play");
  };
  function pause() {
    clear();
    paused = true;
    modal(
      "休息一下",
      action("continue", "继续玩", "play", "main") +
        action("retry", "重新开始", "reset", "teal") +
        action("hub", "回工坊", "home", "teal") +
        action(
          "sound",
          save.sound ? "关闭声音" : "打开声音",
          save.sound ? "sound" : "muted",
          "flat",
        ),
    );
  }
  function finish() {
    const id = view!.world.id;
    clear();
    paused = true;
    save.complete[id] = true;
    save.marks[id] = freshMark();
    store(save);
    modal(
      id === 3 ? "伙伴团聚啦！" : "救出小伙伴！",
      action(
        id === 3 ? "hub" : "game" + (id + 1),
        id === 3 ? "一起回工坊" : "下一关",
        id === 3 ? "home" : "go",
        "main",
      ) +
        action("retry", "再玩一次", "reset", "teal") +
        action("map", "选关", "map", "flat"),
    );
  }
  function handle(id: string) {
    fx("click");
    const number = Number(id.at(-1));
    if (id === "sound") {
      save.sound = !save.sound;
      audio(save.sound);
      store(save);
      fx("click");
      if (paused) pause();
      else
        document.querySelector("[data-do=sound]")!.outerHTML = button(
          "sound",
          save.sound ? "关闭声音" : "打开声音",
          save.sound ? "sound" : "muted",
        );
    } else if (id === "list") {
      list = !list;
      show("home");
      fx("slide");
    } else if (
      id === "home" ||
      id === "hub" ||
      id === "map" ||
      id === "build"
    ) {
      show(id);
      fx(id === "hub" ? "happy" : "slide");
    } else if (id === "rebuild")
      modal(
        "再拼一次？",
        action("again", "拆开重拼", "reset", "main") +
          action("cancel", "先不拆", "back", "flat"),
      );
    else if (id === "cancel") dialog.innerHTML = "";
    else if (id === "again") {
      save.parts = 0;
      store(save);
      show("build");
    } else if (id === "edit") {
      editFromGame = mode === "play";
      show("edit");
    } else if (id === "resume" || id === "backToGame") {
      if (editFromGame && view) {
        const w = view.world;
        view.dispose();
        view = new WorldView(w);
        show("play");
      } else show("hub");
    } else if (id === "pause") pause();
    else if (id === "continue") {
      dialog.innerHTML = "";
      paused = false;
      clear();
    } else if (id === "retry") play(save.current, true);
    else if (id.startsWith("game")) play(number);
    else if (mode === "edit") {
      const l = save.look;
      if (id === "antenna") l.antenna = (l.antenna + 1) % 3;
      if (id.startsWith("eye")) l.eye = number;
      if (id.startsWith("color")) l.color = number;
      for (const tool of tools) if (id === tool) l[tool] = !l[tool];
      store(save);
      fx("snap");
      bench.customize(l);
      deskPage(save, "edit", false, editFromGame);
    }
  }
  function snapPart(x: number, y: number) {
    if (mode !== "build" || snap) return;
    document.querySelector(".parcel")?.remove();
    drag = { x, y };
    snap = 0.0001;
    movePointer = -1;
    ui.className = "snapping";
    fx("motor");
  }
  document.addEventListener("click", (e) => {
    const el = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!el || (dialog.childElementCount && !dialog.contains(el))) return;
    if (el.dataset.do) handle(el.dataset.do);
    else if (el.id === "socket" || (el.id === "loose" && e.detail === 0))
      snapPart(looseX, looseY);
  });
  function press(key: string) {
    if (key === "arm") arm = true;
    if (key === "jump") jump = true;
  }
  function release(e: PointerEvent) {
    const id = e.pointerId;
    const name = held.get(id);
    held.delete(id);
    if (name && ![...held.values()].includes(name))
      ui.querySelector('[data-key="' + name + '"]')?.classList.remove("held");
    if (id === turnPointer) turnPointer = -1;
    if (id !== movePointer) return;
    movePointer = -1;
    const goal = document.querySelector("#socket")!.getBoundingClientRect();
    const dist = Math.hypot(
      e.clientX - goal.x - goal.width / 2,
      e.clientY - goal.y - goal.height / 2,
    );
    if (
      e.type === "pointerup" &&
      (!drag || dist < Math.max(68, goal.width * 1.24))
    )
      snapPart(drag ? e.clientX : looseX, drag ? e.clientY : looseY);
    else {
      drag = null;
      wait = time - 2.4;
      ui.className = "";
      fx("pop");
    }
  }
  document.addEventListener("pointerdown", (e) => {
    if (save.sound) wake();
    const el = (e.target as Element).closest("button");
    if (dialog.childElementCount || (!e.isPrimary && mode !== "play")) return;
    if (mode === "build" && !snap && el?.id === "loose") {
      document.querySelector(".parcel")?.remove();
      movePointer = e.pointerId;
      el.setPointerCapture(e.pointerId);
      ui.className = "dragging";
    }
    if (mode === "edit" && !el && e.clientX > innerWidth * 0.45) {
      turnPointer = e.pointerId;
      startX = e.clientX;
    }
    if (mode === "play" && el?.dataset.key && !paused) {
      const key = el.dataset.key;
      held.set(e.pointerId, key);
      press(key);
      el.classList.add("held");
      el.setPointerCapture(e.pointerId);
    }
  });
  document.addEventListener("pointermove", (e) => {
    if (
      e.pointerId === movePointer &&
      Math.hypot(e.clientX - looseX, e.clientY - looseY) > 6
    )
      drag = { x: e.clientX, y: e.clientY };
    if (e.pointerId === turnPointer) {
      bench.turn += (e.clientX - startX) * 0.014;
      startX = e.clientX;
    }
  });
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document.addEventListener("keydown", (e) => {
    if (save.sound) wake();
    if (mode !== "play") return;
    if (e.code === "Escape") {
      if (!paused) pause();
      else if (!view?.world.won) handle("continue");
      return;
    }
    const k = (
      {
        ArrowLeft: "left",
        KeyA: "left",
        ArrowRight: "right",
        KeyD: "right",
        Space: "jump",
        ArrowUp: "jump",
        KeyW: "jump",
        KeyE: "arm",
        KeyX: "arm",
      } as Record<string, string>
    )[e.code];
    if (!k || paused) return;
    e.preventDefault();
    if (!e.repeat) press(k);
    keys.add(k);
  });
  document.addEventListener("keyup", (e) => {
    if (["KeyA", "ArrowLeft"].includes(e.code)) keys.delete("left");
    if (["KeyD", "ArrowRight"].includes(e.code)) keys.delete("right");
  });
  window.addEventListener("resize", size);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => {
    clear();
    if (document.hidden && mode === "play" && !paused && !view?.world.won)
      pause();
  });
  function buildFrame(dt: number) {
    if (snap) {
      snap = Math.min(1, snap + dt / 0.68);
      if (snap === 1) {
        save.parts++;
        store(save);
        fx("snap");
        snap = 0;
        drag = null;
        wait = time;
        if (save.parts === order.length) {
          success = time;
          fx("happy");
          show("hub");
        } else {
          ui.className = "";
          deskPage(save, mode, false);
          size();
          if (save.parts === 9) fx("on");
        }
      }
    }
    if (mode === "build" && time - wait > 3 && !snap && movePointer < 0) {
      const target = document.querySelector("#socket")!.getBoundingClientRect();
      const finger = document.getElementById("finger")!;
      finger.style.cssText =
        "left:" +
        looseX +
        "px;top:" +
        looseY +
        "px;--dx:" +
        (target.x + target.width / 2 - looseX) +
        "px;--dy:" +
        (target.y + target.height / 2 - looseY) +
        "px";
      ui.className = "guiding";
    }
  }
  function frame(dt: number) {
    time += dt;
    if (mode === "play" && view) {
      const w = view.world;
      if (!paused) {
        const controls = new Set([...held.values(), ...keys]);
        w.update(dt, {
          dir: Number(controls.has("right")) - Number(controls.has("left")),
          arm,
          jump,
        });
        jump = arm = false;
        if (w.starred && !save.stars[w.id]) {
          save.stars[w.id] = true;
          store(save);
          ui.querySelector(".award")?.classList.add("lit");
        }
        if (w.won) {
          doneTime += dt;
          if (doneTime > 1.4) finish();
        }
        const target = w.target,
          signal = !target
            ? "arm"
            : target.obj || target.kind === "friend"
              ? "grab"
              : target.kind === "drop"
                ? "drop"
                : target.kind === "throw"
                  ? "jump"
                  : "bolt";
        if (lastCue !== signal) {
          const button = ui.querySelector<HTMLElement>('[data-key="arm"]')!;
          button.innerHTML = icon(signal);
          button.classList.toggle("ready", signal !== "arm");
          lastCue = signal;
        }
        view.frame(dt);
      }
      renderer.render(view.scene, view.camera);
    } else if (mode !== "map") {
      if (mode === "build") buildFrame(dt);
      if (success && time - success > 1.7) success = 0;
      bench.frame(
        mode,
        time,
        dt,
        save.parts,
        snap,
        drag,
        success ? time - success : 0,
      );
      renderer.render(bench.scene, bench.camera);
    }
  }
  let last = 0;
  show("home");
  if (!save.parts && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    ui.insertAdjacentHTML("beforeend", imprint);
  renderer.setAnimationLoop((now) => {
    const dt = last ? clamp((now - last) / 1000, 0, 0.075) : 0.016;
    last = now;
    if (!document.hidden) frame(dt);
  });
  canvas.addEventListener("webglcontextrestored", () => size());
}
try {
  start();
} catch (e) {
  console.error(e);
  modal(
    "立体画面没有启动",
    "<p>请打开浏览器的硬件加速，或在新版 Safari / Chrome 打开。</p>" +
      action("reload", "重新打开", "reset", "main"),
  );
  dialog.querySelector("button")!.onclick = () => location.reload();
}
