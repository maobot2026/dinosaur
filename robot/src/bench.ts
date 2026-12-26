import {
  T,
  group,
  box,
  cyl,
  ring,
  ink,
  cream,
  iron,
  gold,
  shadow,
  cameraAt,
  lights,
  V,
  lerp,
  smooth,
} from "./parts";
import { makeBot, type Look, buddy } from "./robot";
import { buddyColors } from "./world";
export class Bench {
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  stage = group(this.scene);
  bot: ReturnType<typeof makeBot>;
  ghost = group(this.stage);
  buddies = group(this.stage);
  ghostPaint = new T.MeshBasicMaterial({
    color: 0xc6fff8,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  preview = -1;
  partStart = 0;
  turn = -0.34;
  constructor(look: Look) {
    lights(this.scene);
    shadow(this.stage, 0.12, -0.37, 0.24, 5.7, 4.85);
    cyl(this.stage, ink, 0, -0.259, 0, 2.18, 0.22, "y", 80);
    cyl(this.stage, iron, 0, -0.15, 0, 2.16, 0.183, "y", 80);
    ring(this.stage, gold, 0, -0.156, 0, 2.176, 0.045, true);
    cyl(this.stage, cream, 0, -0.068, 0, 2.14, 0.105, "y", 80);
    cyl(this.stage, 0x91ccd1, 0, -0.011, 0, 2, 0.03, "y", 80);
    ring(this.stage, 0x226079, 0, 0.005, 0, 1.875, 0.024, true);
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24;
      box(
        this.stage,
        ink,
        Math.sin(a) * 2.062,
        -0.005,
        Math.cos(a) * 2.062,
        0.024,
        0.021,
        i % 4 ? 0.08 : 0.146,
      ).rotation.y = a;
    }
    shadow(this.stage, 0, 0.024, 0, 3.83, 2.32);
    const plane = new T.Mesh(
      new T.PlaneGeometry(24, 24),
      new T.ShadowMaterial({ opacity: 0.24 }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.4;
    plane.receiveShadow = true;
    this.scene.add(plane);
    this.bot = makeBot(look);
    this.stage.add(this.bot.root);
  }
  customize(look: Look) {
    this.bot.dispose();
    this.bot.root.removeFromParent();
    this.bot = makeBot(look);
    this.stage.add(this.bot.root);
    this.preview = -1;
  }
  showFriends(values: boolean[]) {
    this.buddies.clear();
    values.forEach((v, i) => {
      if (v) {
        const a = (i - 1.5) * 0.59;
        const b = buddy(this.buddies, buddyColors[i]);
        b.position.set(1.77 * Math.sin(a), 0.02, 1.67 * Math.cos(a));
        b.scale.setScalar(0.56);
      }
    });
  }
  reset() {
    this.preview = -1;
    this.ghost.clear();
    this.turn = -0.34;
  }
  // A piece keeps its own geometry from its paper slot to the working joint.
  frame(
    mode: string,
    time: number,
    hsize: number,
    num: number,
    fly: number,
    drag: { x: number; y: number } | null,
    celebrate: number,
  ) {
    const build = mode === "build",
      home = mode === "home",
      edit = mode === "edit";
    const a = innerWidth / innerHeight;
    const h = Math.max(6.65, 8.94 / a, a < 1 ? 13.4 : 0),
      w = a * h;
    const tilt = 0.242;
    const x = a < 1 ? 0.5 : home ? 0.751 : build ? 0.714 : edit ? 0.703 : 0.681;
    const y = a < 1 ? 0.815 : 0.751;
    cameraAt(
      this.camera,
      w,
      h,
      (0.5 - x) * w,
      ((y - 0.5) * h) / Math.cos(tilt),
      tilt,
    );
    const { root, parts, pose } = this.bot;
    const imprint = document.getElementById("imprint");
    root.scale.setScalar(1);
    if (imprint) {
      const flight = smooth((time - 0.15) / 0.86);
      const reveal = smooth((time - 0.99) / 0.41);
      const px = lerp(
        innerWidth * (a < 1 ? 0.72 : 0.46),
        x * innerWidth,
        flight,
      );
      const py =
        lerp(
          innerHeight * (a < 1 ? 0.36 : 0.65),
          (y - 1.91 / h) * innerHeight,
          flight,
        ) -
        innerHeight * 0.12 * Math.sin(flight * Math.PI);
      imprint.style.cssText =
        "left:" +
        px +
        "px;top:" +
        py +
        "px;width:" +
        (innerHeight * 3.86) / h +
        "px;transform:translate(-50%,-50%) scale(" +
        (0.21 + 0.79 * flight) +
        ") rotate(" +
        (-6 + 6 * flight) +
        "deg);opacity:" +
        (1 - reveal);
      root.scale.setScalar(
        Math.max(0.001, reveal + 0.16 * Math.sin(Math.PI * reveal)),
      );
      if (reveal === 1) imprint.remove();
    }
    const celebrating = celebrate > 0 && celebrate < 1.65;
    this.buddies.visible = mode === "hub";
    this.buddies.children.forEach((m, i) => {
      m.position.y = 0.024 + 0.107 * Math.max(0, Math.sin(3.7 * time + 2 * i));
    });
    const targetYaw = build
      ? -0.125
      : edit
        ? this.turn
        : -0.315 + 0.066 * Math.sin(time * 1.28);
    root.rotation.y = lerp(root.rotation.y, targetYaw, Math.min(1, 9 * hsize));
    root.position.y = celebrating
      ? 0.39 * Math.max(0, Math.sin(celebrate * 6 - 1))
      : 0;
    pose({
      time,
      awake: !build || num >= 9,
      wave: home && Math.sin(time * 1.25) > 0.41,
      cheer: celebrating ? 1 : 0,
    });
    parts.forEach((p, i) => (p.visible = !build || i <= num));
    this.ghost.visible = build;
    if (!build) return;
    if (num !== this.preview) {
      this.ghost.clear();
      this.preview = num;
      this.partStart = time;
      const ghost = parts[num].clone(true);
      ghost.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.material = this.ghostPaint;
          m.castShadow = false;
          m.receiveShadow = false;
        }
      });
      this.ghost.add(ghost);
    }
    const real = parts[num];
    const endpoint = real.position.clone();
    this.ghost.rotation.copy(root.rotation);
    const ghost = this.ghost.children[0];
    ghost.position.copy(endpoint);
    this.ghostPaint.opacity = (0.45 + 0.17 * Math.cos(time * 4)) * (1 - fly);
    const target = root.localToWorld(endpoint.clone()).project(this.camera);
    const dx = (target.x + 1) * 0.5 * innerWidth,
      dy = (1 - target.y) * 0.5 * innerHeight;
    const destination = document.getElementById("socket")!;
    destination.style.transform =
      "translate(-50%, -50%) translate(" + dx + "px," + dy + "px)";
    const slot = document.getElementById("loose")!.getBoundingClientRect();
    const size =
      [0.91, 0.91, 0.93, 2.36, 0.808, 1.94, 1.94, 1.5, 1.91, 1.33, 1.33][num] *
      Math.min(
        1,
        (slot.height * h) / innerHeight / 1.67,
        (slot.width * w) / innerWidth / 2,
      );
    const spot = drag || {
      x: slot.left + slot.width / 2,
      y: slot.top + slot.height / 2,
    };
    const inv = root.quaternion.clone().invert();
    const f = smooth(fly);
    const sx = w * (spot.x / innerWidth - x),
      sy = h * (y - spot.y / innerHeight);
    const start = V(
      sx,
      (sy + 1.63 * Math.sin(tilt)) / Math.cos(tilt),
      1.63,
    ).applyQuaternion(inv);
    const bob = drag ? 0 : 0.041 * Math.sin(time * 3);
    start.y += bob;
    real.position.copy(start).lerp(endpoint, f);
    real.position.y += Math.sin(f * Math.PI) * 0.43;
    real.rotation.y += (1 - f) * (0.37 * Math.sin(time * 2) + 0.095);
    const revealCore = num === 8 && !drag;
    const grow = revealCore
      ? smooth((time - this.partStart - 0.42) * 2.5)
      : 0.45 + 0.55 * smooth((time - this.partStart) * 3.6);
    real.scale.multiplyScalar(lerp(size * Math.max(0.001, grow), 1, f));
    if (fly > 0.8)
      real.scale.multiplyScalar(1 + 0.06 * Math.sin((fly - 0.8) * 15.7));
    real.traverse((m) => {
      if (m instanceof T.Mesh) m.castShadow = fly > 0.85;
    });
    parts.forEach((p, i) => {
      if (i < num && i === this.preview - 1)
        p.traverse((m) => {
          if (m instanceof T.Mesh) m.castShadow = true;
        });
    });
  }
}
