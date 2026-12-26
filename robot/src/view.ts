import {
  T,
  group,
  box,
  cyl,
  ring,
  ball,
  ink,
  cream,
  orange,
  iron,
  silver,
  aqua,
  gold,
  bolt,
  star,
  shadow,
  cameraAt,
  lights,
  V,
  smooth,
  clamp,
  lerp,
} from "./parts";
import { Playfield, buddyColors, starX } from "./world";
import { makeBot, buddy } from "./robot";
import { scenery, panorama, batch, crate, gear, chevron } from "./scenery";
import { icon } from "./ui";

export class WorldView {
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 80);
  sun = lights(this.scene, true);
  staticRoot = group(this.scene);
  sky: T.CanvasTexture;
  bot: ReturnType<typeof makeBot>;
  friend?: T.Group;
  door?: T.Group;
  friendY = 0;
  gate = group(this.scene);
  pad = group(this.scene);
  lift = group(this.scene);
  bridge = group(this.scene);
  lever = group(this.scene);
  board = group(this.scene);
  boxes: T.Group[] = [];
  shade = shadow(this.scene, 0, 0, 0, 3.72, 1.88);
  boxShades: T.Mesh[] = [];
  wheels: T.Group[] = [];
  rollers: T.Group[] = [];
  arrows = group(this.scene);
  marker = group(this.scene);
  flag = group(this.scene);
  drops: T.Mesh[] = [];
  prize?: T.Group;
  starTime = 0;
  cx = 0;
  cy = 0;
  turn = 0.61;
  celebrate = 0;
  rescue = 0;
  prevCue = "";
  lastShot = 0;
  constructor(public world: Playfield) {
    const w = world,
      { m, id } = w,
      s = this.scene;
    this.sky = panorama(id);
    s.background = this.sky;
    s.fog = new T.Fog(id === 3 ? 0xffeec5 : 0xd3f5ff, 33.7, 42.8);
    this.bot = makeBot(w.look);
    s.add(this.bot.root);
    this.bot.root.scale.setScalar(0.739);
    scenery(this.staticRoot, w);
    batch(this.staticRoot);
    this.cx = w.x + 2;
    this.cy = w.y + 1.4;
    for (const o of w.items) {
      const g = group(s);
      if (o.kind === "ball") {
        ball(g, orange, 0, 0, 0, 0.548);
        ring(g, ink, 0, 0, 0, 0.548, 0.018, true);
        for (let i = 0; i < 3; i++)
          ring(g, ink, 0, 0, 0, 0.548, 0.015).rotation.y = (i * Math.PI) / 3;
      } else crate(g, id === 2);
      this.boxes.push(g);
      this.boxShades.push(shadow(s, 0, 0, 0, 2.55, 1.76));
    }
    if (id !== 4 && !w.starred) this.prize = star(s);
    if (m.friend) {
      this.friendY = w.ground(m.friend);
      this.friend = buddy(s, buddyColors[id]);
      this.friend.position.set(m.friend, this.friendY, 0);
      shadow(s, m.friend, this.friendY, 0, 2.4, 1.9);
      this.door = group(s, m.friend, this.friendY, 0.1);
      for (const x of [-0.82, -0.36, 0.36, 0.82])
        cyl(this.door, silver, x, 0.95, 0.61, 0.062, 1.74);
      box(this.door, iron, 0, 0.116, 0.63, 1.9, 0.182, 0.34, 0.044);
      box(this.door, orange, 0, 1.84, 0.25, 2.093, 0.314, 1.48, 0.105);
      ring(this.door, gold, 0, 2.177, 0.35, 0.264, 0.061);
      cyl(this.door, iron, 0, 0.97, 0.722, 0.298, 0.114, "z");
      bolt(this.door, 0, 0.97, 0.813, 0.401, cream);
      this.rescue = w.mark.saved ? 1 : 0;
    }
    if (m.gate) {
      this.gate.position.set(m.gate, w.ground(m.gate), 0);
      box(this.gate, 0xe95639, 0, 2, 0, 0.66, 4, 1.896, 0.1);
      for (let j = 0; j < 8; j++)
        box(
          this.gate,
          j % 2 ? gold : ink,
          0,
          j * 0.493 + 0.29,
          0.954,
          0.73,
          0.4,
          0.113,
          0.044,
        ).rotation.z = 0.24;
      box(this.gate, ink, 0, 2.21, 1.036, 0.887, 1.03, 0.211, 0.061);
      bolt(this.gate, 0, 2.24, 1.156, 0.69, gold);
    }
    if (m.plate) {
      box(this.pad, gold, 0, 0, 0, 1.77, 0.204, 1.46, 0.066);
      for (let j = -1; j <= 1; j++)
        chevron(
          this.pad,
          j * 0.43,
          0.126,
          0.051,
          ink,
          -Math.PI / 2,
        ).rotation.x = -Math.PI / 2;
      for (const i of [-1, 1]) chevron(this.arrows, i * 0.17, 0, 0, gold);
    }
    if (m.lever) {
      this.lever.position.set(m.lever, w.ground(m.lever) + 0.89, 0.199);
      cyl(this.lever, silver, 0, 0.36, 0, 0.089, 0.78);
      ball(this.lever, orange, 0, 0.84, 0, 0.264);
    }
    if (m.belt) {
      for (let x = m.belt[0]; x < m.belt[1] + 0.25; x += 0.42) {
        const roller = group(s, x, 0.014, 0);
        cyl(roller, iron, 0, 0, 0, 0.155, 1.9, "z");
        cyl(roller, silver, 0, 0, 0.96, 0.108, 0.064, "z", 10);
        box(roller, ink, 0, 0, 1, 0.163, 0.045, 0.02);
        this.rollers.push(roller);
      }
    }
    if (m.lift) {
      this.lift.position.x = (m.lift[0] + m.lift[1]) / 2;
      box(
        this.lift,
        gold,
        0,
        -0.23,
        0,
        m.lift[1] - m.lift[0],
        0.46,
        2.93,
        0.07,
      );
      for (let j = -2; j <= 2; j++)
        chevron(this.lift, j * 0.544, -0.255, 1.467, ink, Math.PI / 2);
    }
    if (m.bridge) {
      this.bridge.position.set(m.bridge[0], m.bridge[2], 0);
      const len = m.bridge[1] - m.bridge[0];
      for (let i = 0; i < 8; i++) {
        box(
          this.bridge,
          i % 2 ? gold : orange,
          (len * (i + 0.5)) / 8,
          -0.186,
          0,
          len / 8 - 0.03,
          0.374,
          2.66,
          0.038,
        );
        cyl(
          this.bridge,
          ink,
          (len * (i + 0.5)) / 8,
          -0.19,
          1.32,
          0.081,
          0.119,
          "z",
          8,
        );
      }
    }
    if (id === 4) {
      this.board.position.set(16, 0.64, 0);
      box(this.board, aqua, 0, 0, 0, 4.98, 0.223, 1.66, 0.049);
      for (const side of [-1, 1])
        box(this.board, gold, side * 2.2, 0, 0, 0.48, 0.278, 1.719, 0.074);
    }
    if (id === 1 || id === 2)
      for (let k = 0; k < 6; k++) {
        const x = 4.3 + 6 * k,
          y = id === 1 ? 2.41 + (k % 2) * 1.4 : 1.02;
        this.wheels.push(
          gear(s, k % 2 ? orange : gold, x, y, -3.48, id === 1 ? 1.07 : 0.63),
        );
        if (id === 1)
          this.wheels.push(
            gear(s, 0xff8637, x + 1.58, y + 0.906, -3.49, 0.669),
          );
      }
    for (let k = 0; k < 2; k++)
      chevron(this.marker, 0, 0.29 * k, 0, gold, -Math.PI / 2);
    for (let i = 0; i < 26; i++)
      this.drops.push(
        box(
          s,
          [orange, aqua, gold, cream, 0xfd5d98][i % 5],
          0,
          0,
          0,
          0.088,
          0.184,
          0.061,
        ),
      );
    this.frame(0);
  }
  frame(dt: number) {
    const w = this.world,
      { time: t, m, mark, x, y } = w;
    const factor = 1 - Math.exp(-dt * 6.7),
      a = innerWidth / innerHeight;
    const h = Math.max(9.17, 12.9 / a),
      width = h * a,
      tilt = 0.187;
    this.cx = lerp(
      this.cx,
      x + Math.min(3.25, width * 0.162) * w.facing,
      factor * 0.72,
    );
    const floor = Math.max(0, w.ground(w.x));
    this.cy = lerp(this.cy, Math.max(floor, y - 1.6) + h * 0.17, factor);
    cameraAt(this.camera, width, h, this.cx, this.cy, tilt);
    const sun = this.sun;
    sun.target.position.set(x, 1, 0);
    sun.position.set(x - 4, 10, 5);
    this.sky.repeat.x = Math.min(0.95, a / 2.25);
    this.sky.offset.x =
      (1 - this.sky.repeat.x) * (0.15 + (0.69 * (x + 2)) / (m.end + 4));
    this.sky.offset.y = 0;
    this.sky.needsUpdate = false;
    this.turn = lerp(
      this.turn,
      (w.hand ? 0.37 : 0.76) * w.facing,
      1 - Math.exp(-dt * 16),
    );
    const bot = this.bot,
      pos = bot.root;
    pos.position.set(x, y + 0.019, 0.16);
    pos.rotation.y = this.turn;
    pos.rotation.z = (-0.042 * w.vx) / 5;
    const hand = w.hand;
    const holding =
      !!w.carried ||
      !!w.gesture?.target.obj ||
      w.gesture?.target.kind === "drop" ||
      w.gesture?.target.kind === "throw";
    const contact =
      hand && holding
        ? Math.min(0.55, Math.max(0, Math.abs(hand.x - x) - 0.87))
        : 0;
    const socket = hand
      ? pos.worldToLocal(
          V(
            hand.x - Math.sign(hand.x - x) * contact,
            hand.y,
            holding ? 0.91 : 0.86,
          ),
        )
      : undefined;
    bot.pose({
      time: t,
      walk: w.walk,
      stride: w.stride,
      air: w.grounded ? 0 : 1,
      land: w.land,
      reach: socket,
      lean: w.vx * 0.013,
      cheer: w.won || w.hugs > 0 ? 1 : 0,
    });
    this.shade.position.set(x, floor + 0.022, 0.16);
    this.shade.visible = w.ground(x) > -2;
    this.shade.scale.set(3.7 / (1 + 0.25 * Math.max(0, y - floor)), 1.91, 1);
    if (this.friend && m.friend) {
      if (mark.saved) this.rescue = Math.min(1, this.rescue + dt * 1.29);
      this.door!.position.y = this.friendY + smooth(this.rescue) * 6.25;
      this.door!.visible = this.rescue < 1;
      const following = this.rescue > 0.44;
      this.friend.position.x = following
        ? lerp(this.friend.position.x, x - 1.41 * w.facing, factor * 0.55)
        : m.friend;
      this.friend.position.y =
        (following ? Math.max(floor, y) + 0.08 : this.friendY + 0.097) +
        Math.abs(Math.sin(t * 4.75)) * 0.196 +
        Math.sin(this.rescue * Math.PI) * 0.61;
      this.friend.rotation.z = Math.sin(t * 6) * 0.096;
    }
    if (m.gate) {
      this.gate.position.y = w.ground(m.gate) + smooth(w.gate) * 4.4;
      this.gate.scale.y = 1 - smooth(w.gate) * 0.85;
      this.gate.visible = w.gate < 1;
    }
    if (m.plate) {
      this.pad.position.set(
        m.plate,
        w.ground(m.plate) + 0.143 - smooth(w.gate) * 0.137,
        0,
      );
      this.arrows.visible = !mark.pressed && w.id !== 2 && !w.carried;
      this.arrows.position.set(
        w.items[0].x - 0.16 + Math.sin(t * 4) * 0.125,
        w.items[0].y + 1.64,
        0.51,
      );
    } else this.arrows.visible = false;
    this.lift.position.y = w.liftY;
    this.bridge.scale.x = Math.max(0.001, w.bridge);
    this.lever.rotation.z = lerp(
      this.lever.rotation.z,
      mark.switched ? -0.83 : 0.78,
      factor * 1.6,
    );
    this.board.rotation.z = Math.atan(w.tilt);
    this.rollers.forEach((g) => (g.rotation.z = -t * 4.2));
    this.wheels.forEach((g, i) => (g.rotation.z = t * (i % 2 ? -0.49 : 0.38)));
    this.boxes.forEach((g, i) => {
      const item = w.items[i],
        held = w.carried === item;
      g.position.set(
        item.x,
        item.y + 0.586 - (mark.pressed && m.plate ? smooth(w.gate) * 0.67 : 0),
        held ? 0.48 + 0.89 * (1 - Math.abs(w.carrySide)) : 0,
      );
      g.scale.y = 1 - (mark.pressed && m.plate ? smooth(w.gate) * 0.94 : 0);
      g.visible = g.scale.y > 0.07;
      if (held) g.rotation.z = Math.sin(t * 5) * 0.067;
      else if (item.kind === "ball")
        g.rotation.z = -item.x * 1.5 - t * +(w.projectile === item) * 6;
      else g.rotation.z = 0;
      this.boxShades[i].visible = g.visible;
      this.boxShades[i].position.set(item.x, w.ground(item.x) + 0.029, 0.15);
    });
    if (this.prize) {
      const v = this.prize;
      if (w.starred) this.starTime = Math.min(0.65, this.starTime + dt);
      const f = this.starTime / 0.65;
      v.visible = f < 1 && !(w.id === 3 && w.bridge < 0.56);
      v.position.set(
        starX[w.id],
        w.starHeight + 0.138 * Math.sin(t * 3) + f * 1.66,
        0.08,
      );
      v.scale.setScalar((0.9 + 0.36 * Math.sin(f * Math.PI)) * (1 - smooth(f)));
      v.rotation.y = Math.sin(t * 2.39) * 0.54 + f * Math.PI * 2;
      v.rotation.z = Math.sin(t * 2.37) * 0.11;
    }
    this.signal();
    if (w.won || w.dunks !== this.lastShot) {
      if (w.dunks !== this.lastShot) {
        this.lastShot = w.dunks;
        this.celebrate = 0;
      }
      this.celebrate += dt;
    } else if (this.celebrate) this.celebrate += dt;
    this.drops.forEach((b, i) => {
      const f = this.celebrate;
      b.visible = f > 0 && f < 1.8;
      if (!b.visible) return;
      b.position.set(
        (w.won ? x : 29) + Math.sin(i * 7.62) * f * 4.35,
        Math.max(0, y) + 1.86 + (6 + (i % 8) * 0.81) * f - 8 * f * f,
        1 + Math.cos(i * 135) * f,
      );
      b.rotation.set(i + f * 11, i * 2.71, f * 7);
    });
  }
  signal() {
    const cue = document.querySelector<HTMLElement>("#cue");
    if (!cue) return;
    const w = this.world,
      { m, x, y } = w,
      target = w.target;
    let symbol = "",
      tx = x,
      ty = y + 3.76;
    this.marker.visible = false;
    if (w.returning) symbol = "reset";
    else if (target && !w.gesture) {
      if (target.kind !== "drop" || target.x === m.plate) {
        this.marker.visible = target.kind !== "box" || w.id === 2 || w.id === 4;
        this.marker.position.set(
          target.x,
          target.y + 1.32 + 0.13 * Math.cos(w.time * 4),
          1.155,
        );
      }
      if (
        target.kind === "friend" ||
        target.kind === "switch" ||
        (w.id === 2 && target.obj) ||
        target.x === m.plate ||
        target.kind === "throw" ||
        target.kind === "ball"
      ) {
        symbol =
          target.kind === "drop"
            ? "drop"
            : target.kind === "throw"
              ? "jump"
              : target.kind === "switch"
                ? "bolt"
                : "grab";
        tx = target.x;
        ty = target.y + 2.35;
      }
    }
    if (!symbol && !w.gesture) {
      const ahead = w.ground(x + 1.46);
      const atLift = m.lift && x + 1.46 >= m.lift[0] && x < m.lift[1];
      if (m.plate && !w.mark.pressed && !w.carried && x > w.items[0].x + 0.48)
        symbol = target?.obj ? "grab" : "left";
      else if (atLift) symbol = "right";
      else if (
        w.grounded &&
        (ahead < y - 0.85 || ahead > y + 0.54) &&
        x < m.end - 1
      )
        symbol = "jump";
      else if (x < 2.8 && w.time < 5) symbol = "right";
      else if (w.mark.saved || (!w.locked && w.m.friend && x < w.m.friend - 3))
        symbol = "go";
      else if (w.carried && m.plate) symbol = x > m.plate ? "left" : "right";
      else if (w.hugs > 0 && w.locked) symbol = "left";
    }
    if (w.won) symbol = "star";
    if (symbol !== this.prevCue) {
      document
        .querySelector('[data-key="jump"]')
        ?.classList.toggle("ready", symbol === "jump");
      cue.innerHTML = symbol ? icon(symbol) : "";
      this.prevCue = symbol;
    }
    const point = V(tx, ty, 0).project(this.camera);
    cue.style.left = clamp(50 * (point.x + 1), 6, 94) + "%";
    cue.style.top = clamp(50 * (1 - point.y), 16, 65) + "%";
    document.getElementById("return")!.style.opacity = String(
      Math.sin((w.returning / 0.53) * Math.PI) * 0.8,
    );
  }
  dispose() {
    this.bot.dispose();
    this.sky.dispose();
    this.sun.shadow.dispose();
    this.scene.traverse((m) => {
      if (m instanceof T.InstancedMesh) m.dispose();
    });
    this.scene.clear();
  }
}
