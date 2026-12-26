import { type Look } from "./robot";

export const destinations = [
  "积木乐园",
  "发条大桥",
  "磁力工厂",
  "玩具城堡",
  "自由试验场",
];
type Segment = [number, number, number];
type Mission = {
  floor: Segment[];
  end: number;
  friend?: number;
  crate?: number;
  plate?: number;
  gate?: number;
  lift?: Segment;
  lever?: number;
  bridge?: Segment;
  belt?: [number, number];
};
export const levels: Mission[] = [
  {
    floor: [[-3, 25, 0]],
    end: 21,
    friend: 16.8,
    crate: 6.5,
    plate: 10.3,
    gate: 13,
  },
  {
    floor: [
      [-3, 5.8, 0],
      [8, 14.6, 0.3],
      [18, 23, 2.55],
      [27, 38, 2.55],
    ],
    lift: [14.6, 18, 2.55],
    lever: 21,
    bridge: [23, 27, 2.55],
    friend: 30,
    end: 34.5,
  },
  {
    floor: [
      [-3, 10, 0],
      [10, 28, 1.12],
    ],
    crate: 4.8,
    belt: [4.2, 8],
    plate: 13.5,
    gate: 16.6,
    friend: 20,
    end: 24,
  },
  {
    floor: [
      [-3, 6, 0],
      [8, 18, 0],
      [22, 23.8, 0],
      [27.2, 43, 2.4],
    ],
    crate: 10.3,
    plate: 14,
    gate: 16.4,
    bridge: [18, 22, 0],
    lift: [23.8, 27.2, 2.4],
    lever: 30,
    friend: 34,
    end: 38.8,
  },
  { floor: [[-6, 34, 0]], end: 32 },
];
export type Item = {
  x: number;
  y: number;
  vy: number;
  home: number;
  kind: "box" | "ball";
};
export type Input = { dir: number; jump: boolean; arm: boolean };
export type Sfx =
  | "click"
  | "snap"
  | "motor"
  | "hop"
  | "foot"
  | "land"
  | "happy"
  | "on"
  | "pop"
  | "slide"
  | "lift"
  | "call";
export const buddyColors = [0xff5260, 0x00c7bd, 0xb075ff, 0xffbc2a];
export const noInput = () => ({ dir: 0, jump: false, arm: false });
// Optional, reachable with the default legs. A star is never needed to finish.
export const starX = [13.87, 11.7, 10.62, 20];
const cap = (v: number, l: number, h: number) => Math.max(l, Math.min(v, h));
export type Mark = {
  pressed: boolean;
  switched: boolean;
  saved: boolean;
  x: number;
};
export function freshMark(): Mark {
  return { pressed: false, switched: false, saved: false, x: 1.65 };
}
export type Target = {
  kind: "box" | "ball" | "switch" | "friend" | "drop" | "throw";
  x: number;
  y: number;
  obj?: Item;
};
type Gesture = { target: Target; phase: number; endX: number; endY: number };
export function terrain(m: Mission, x: number) {
  return Math.max(
    -12,
    ...m.floor.filter(([a, b]) => a <= x && b >= x).map((f) => f[2]),
  );
}
export class Playfield {
  m: Mission;
  mark: Mark;
  items: Item[] = [];
  carried?: Item;
  gesture?: Gesture;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing = 1;
  grounded = true;
  carrySide = 1;
  time = 0;
  stride = 0;
  walk = 0;
  land = 0;
  liftY = 0;
  bridge = 0;
  gate = 0;
  tilt = 0;
  won = false;
  hugs = 0;
  returning = 0;
  coyote = 0.16;
  buffer = 0;
  hopDir = 0;
  starred = false;
  dunks = 0;
  shotSpeed = 0;
  projectile?: Item;
  constructor(
    public id: number,
    mark: Mark,
    public look: Look,
    public emit: (s: Sfx) => void = () => {},
    public checkpoint: (m: Mark) => void = () => {},
  ) {
    this.m = levels[id];
    this.mark = { ...mark };
    this.x = mark.x;
    this.y = terrain(this.m, this.x);
    if (this.y < -2) {
      this.x = 1.65;
      this.y = 0;
    }
    const add = (x: number, kind: Item["kind"] = "box") =>
      this.items.push({ x, home: x, kind, vy: 0, y: terrain(this.m, x) });
    if (this.m.crate) add(mark.pressed ? this.m.plate! : this.m.crate);
    if (this.id === 4) {
      add(5);
      add(8);
      add(23, "ball");
    }
    this.bridge = +this.bridgeOn;
    this.gate = +mark.pressed;
  }
  get starHeight() {
    return this.ground(starX[this.id]) + 3.71;
  }
  get bridgeOn() {
    return this.id === 1 ? this.mark.switched : this.mark.pressed;
  }
  get locked() {
    return this.m.lever ? !this.mark.switched : !this.mark.pressed;
  }
  ground(x: number) {
    const { lift, bridge } = this.m;
    if (lift && x > lift[0] && x < lift[1]) return this.liftY;
    if (
      bridge &&
      x > bridge[0] &&
      x < bridge[1] &&
      x <= bridge[0] + this.bridge * (bridge[1] - bridge[0])
    )
      return bridge[2];
    if (this.id === 4 && Math.abs(x - 16) < 2.4)
      return 0.75 + this.tilt * (x - 16);
    if (this.id === 4 && Math.abs(x - 11) < 1.18) return 0.46;
    return terrain(this.m, x);
  }
  get range() {
    return this.look.reach ? 4.7 : 3.05;
  }
  get target(): Target | undefined {
    const { m, mark, x, y } = this;
    if (this.carried) {
      let tx = cap(x + this.facing * 2.24, -2, m.end + 0.9);
      const throwIt = this.carried.kind === "ball" && Math.abs(x - 29) < 6.7;
      if (throwIt) return { kind: "throw", x: 29, y: 3.15 };
      if (
        m.plate &&
        Math.abs(x - m.plate) < 3.45 &&
        this.y >= terrain(m, m.plate) - 0.1
      )
        tx = m.plate;
      if (m.gate && !mark.pressed) tx = Math.min(tx, m.gate - 1);
      return { kind: "drop", x: tx, y: Math.max(0.58, this.ground(tx) + 0.58) };
    }
    const choices: Target[] = [];
    if (m.lever && !mark.switched && x > m.lift![1])
      choices.push({
        x: m.lever,
        y: terrain(m, m.lever) + 1.15,
        kind: "switch",
      });
    if (m.friend && !mark.saved && !this.locked && x >= (m.bridge?.[1] ?? 0))
      choices.push({
        x: m.friend,
        y: terrain(m, m.friend) + 1.12,
        kind: "friend",
      });
    for (const o of this.items) {
      if ((this.mark.pressed && m.plate) || o === this.projectile) continue;
      choices.push({ x: o.x, y: o.y + 0.6, kind: o.kind, obj: o });
    }
    const dist = (a: Target) => Math.hypot(a.x - x, a.y - y - 1.1);
    return choices
      .filter((a) => dist(a) < (this.look.magnet && a.obj ? 5.85 : this.range))
      .sort((a, b) => dist(a) - dist(b))[0];
  }
  get hand() {
    const a = this.gesture;
    const rest = {
      x: this.x + (this.carried ? this.carrySide * 1.68 : this.facing * 1.15),
      y:
        this.y +
        (this.carried ? 1.99 + 0.4 * (1 - Math.abs(this.carrySide)) : 1.64),
    };
    if (!a) return this.carried ? rest : null;
    const f = Math.sin((cap(a.phase, 0, 2) * Math.PI) / 2);
    return {
      x: rest.x + (a.endX - rest.x) * f,
      y: rest.y + (a.endY - rest.y) * f,
    };
  }
  private save(x: number) {
    this.mark.x = x;
    this.checkpoint({ ...this.mark });
  }
  private engage() {
    if (this.gesture || !this.grounded || this.returning) return;
    const target = this.target;
    if (!target) {
      this.hugs = 0.44;
      this.emit("call");
      return;
    }
    this.facing = target.x >= this.x ? 1 : -1;
    const launch = target.kind === "throw";
    this.gesture = {
      target,
      phase: 0,
      endX: launch ? this.x + this.facing * 2.1 : target.x,
      endY: launch ? this.y + 2.49 : target.y,
    };
    this.emit("motor");
  }
  private handle(dt: number) {
    const a = this.gesture!;
    const before = a.phase;
    a.phase += dt * 2.15;
    const { target: t } = a;
    if (before < 1 && a.phase >= 1) {
      if (t.kind === "switch") {
        this.mark.switched = true;
        this.save(t.x - 0.35);
        this.emit("on");
      } else if (t.kind === "friend") {
        this.mark.saved = true;
        this.hugs = 0.9;
        this.save(t.x);
        this.emit("happy");
      } else if (t.kind === "drop" || t.kind === "throw") {
        const o = this.carried!;
        this.carried = undefined;
        o.x = a.endX;
        o.y = a.endY - 0.58;
        o.vy = 0;
        if (t.kind === "throw") {
          this.projectile = o;
          o.vy = 8.9;
          const flight = (o.vy + Math.sqrt(o.vy ** 2 - 34 * (2.57 - o.y))) / 17;
          this.shotSpeed = (29 - o.x) / flight;
        }
        this.emit("snap");
      } else {
        this.carried = t.obj;
        this.emit("snap");
      }
    }
    if (a.phase >= 2) this.gesture = undefined;
  }
  private objects(dt: number, dx: number) {
    const { m } = this;
    for (const o of this.items) {
      if (o === this.carried) {
        const pos = this.hand!;
        o.x = pos.x;
        o.y = pos.y - 0.58;
        continue;
      }
      if (this.mark.pressed && m.plate) {
        o.x += (m.plate - o.x) * Math.min(1, dt * 13);
        continue;
      }
      if (o === this.projectile) {
        o.vy -= 17 * dt;
        o.y += o.vy * dt;
        o.x += this.shotSpeed * dt;
        if (o.vy < 0 && o.y < 2.57) {
          this.dunks++;
          o.x = 29;
          this.projectile = undefined;
          this.emit("happy");
        }
        continue;
      }
      if (this.gesture?.target.obj === o) continue;
      // Two boxes in the playground push one another in a line.
      if (this.id === 4 && dx) {
        for (const other of this.items) {
          if (
            other === this.carried ||
            other === this.projectile ||
            Math.abs(o.y - other.y) > 0.98
          )
            continue;
          const apart = (o.x - other.x) * Math.sign(dx);
          if (apart > 0 && apart < 1.19) o.x = other.x + Math.sign(dx) * 1.19;
        }
      }
      if (m.belt && o.x < m.belt[1] && o.x >= m.belt[0] && !this.gesture)
        o.x = Math.min(m.belt[1], o.x + 0.65 * dt);
      if (
        Math.abs(this.x - o.x) < 1.13 &&
        Math.abs(this.y - o.y) < 0.89 &&
        dx * (o.x - this.x) > 0
      ) {
        const nx = cap(this.x + Math.sign(dx) * 1.13, -2.4, m.end + 0.45);
        if (this.ground(nx) > o.y + 0.55 || this.ground(nx) < -1) {
          this.x = o.x - Math.sign(dx) * 1.13;
          this.vx = 0;
        } else o.x = nx;
      }
      const floor = this.ground(o.x);
      o.vy -= 22 * dt;
      o.y += o.vy * dt;
      if (o.y <= floor) {
        o.vy = o.kind === "ball" && o.vy < -3 ? -o.vy * 0.51 : 0;
        o.y = floor;
      }
      if (o.y < -3 || (m.gate && o.x > m.gate && !this.mark.pressed)) {
        o.x = o.home;
        o.y = this.ground(o.x) + 1;
        o.vy = 0;
      }
      if (
        m.plate &&
        Math.abs(m.plate - o.x) < 0.72 &&
        Math.abs(o.y - terrain(m, m.plate)) < 0.2
      ) {
        this.mark.pressed = true;
        o.y = terrain(m, m.plate);
        this.save(m.plate - 1.6);
        this.emit("on");
      }
    }
  }
  update(dt: number, input: Input) {
    if (this.won) return;
    // Fixed substeps also keep a slow tablet from stepping through a ledge.
    const steps = Math.max(1, Math.ceil(Math.min(dt, 0.1) * 100));
    for (let i = 0; i < steps; i++)
      this.tick(
        Math.min(dt, 0.1) / steps,
        i ? { ...input, jump: false, arm: false } : input,
      );
  }
  private tick(dt: number, input: Input) {
    this.time += dt;
    const { m } = this;
    if (this.returning > 0) {
      this.returning = Math.max(0, this.returning - dt);
      if (!this.returning) {
        const fresh = new Playfield(
          this.id,
          this.mark,
          this.look,
          this.emit,
          this.checkpoint,
        );
        Object.assign(this, fresh, { starred: this.starred });
      }
      return;
    }
    this.hugs = Math.max(0, this.hugs - dt);
    this.land = Math.max(0, this.land - dt * 4);
    const oldLift = this.liftY;
    if (m.lift)
      this.liftY =
        (m.lift[2] + 0.2) * (0.5 - 0.5 * Math.cos(this.time * 1.57)) - 0.1;
    if (m.lift && this.grounded && this.x > m.lift[0] && this.x < m.lift[1])
      this.y += this.liftY - oldLift;
    this.bridge = cap(this.bridge + dt * (this.bridgeOn ? 1.35 : -1), 0, 1);
    this.gate = cap(this.gate + dt * (this.mark.pressed ? 1.6 : -1), 0, 1);
    this.tilt +=
      (cap((16 - this.x) * 0.16, -0.27, 0.27) * +(Math.abs(this.x - 16) < 2.4) -
        this.tilt) *
      dt *
      5.5;
    if (input.arm) this.engage();
    if (this.gesture) this.handle(dt);
    if (input.dir && input.dir !== this.hopDir) this.hopDir = 0;
    const dir = this.gesture ? 0 : input.dir || this.hopDir;
    if (dir) this.facing = dir;
    this.carrySide += cap(this.facing - this.carrySide, -dt * 6.8, dt * 6.8);
    this.vx += (dir * 4.86 - this.vx) * Math.min(1, dt * 16);
    if (this.gesture) this.vx = 0;
    this.buffer = input.jump ? 0.165 : Math.max(0, this.buffer - dt);
    this.coyote = this.grounded ? 0.165 : Math.max(0, this.coyote - dt);
    if (this.buffer && this.coyote && !this.gesture) {
      // Keep the momentum across a small gap even if the child lifts their
      // left thumb to press Jump. Steering back always takes precedence.
      const { lift } = m;
      const ahead = this.x + 1.38 * this.facing;
      if (
        (!lift || ahead < lift[0] || ahead > lift[1]) &&
        Math.abs(this.ground(ahead) - this.y) > 0.54
      ) {
        this.hopDir = this.facing;
      }
      this.vy = this.look.spring ? 11.8 : 9.6;
      this.grounded = false;
      this.coyote = this.buffer = 0;
      this.emit("hop");
    }
    const was = this.x,
      ny = this.y;
    this.x = cap(this.x + this.vx * dt, -1.9, m.end + 0.65);
    if (m.gate && this.gate < 0.81) this.x = Math.min(this.x, m.gate - 0.86);
    if (this.id !== 4 && !this.mark.saved)
      this.x = Math.min(m.friend! - 1.72, this.x);
    if (m.lever && !this.mark.switched)
      this.x = Math.min(m.lever - 1.42, this.x);
    // Let a new driver wait at a cliff and press Jump without a timed run-up.
    if (
      this.grounded &&
      this.vx &&
      this.ground(this.x + Math.sign(this.vx) * 0.24) < this.y - 1.05
    ) {
      this.x = was;
      this.vx = 0;
    }
    const floor = this.ground(this.x);
    if (
      floor > ny + (this.id === 4 ? 0.48 : 0.18) &&
      (!m.lift || this.x < m.lift[0] || this.x > m.lift[1] || floor - ny > 0.48)
    ) {
      this.x = was;
      this.vx = 0;
    }
    this.objects(dt, this.x - was);
    const y = this.ground(this.x);
    this.vy -= 23 * dt;
    this.y += this.vy * dt;
    if (this.y <= y + 0.022 && this.vy <= 0 && ny >= y - 0.49) {
      if (!this.grounded && this.vy < -3) {
        this.land = 1;
        this.emit("land");
      }
      this.y = y;
      this.vy = 0;
      this.grounded = true;
      this.hopDir = 0;
      if (this.id === 4 && Math.abs(this.x - 11) < 1.18) {
        this.vy = 13.65;
        this.grounded = false;
        this.emit("pop");
      }
      if (m.lift && this.mark.x < m.lift[1] && this.x > m.lift[1] + 0.55)
        this.save(m.lift[1] + 0.56);
    } else this.grounded = false;
    if (
      !this.starred &&
      this.id !== 4 &&
      Math.abs(this.x - starX[this.id]) < 0.98 &&
      Math.abs(this.y + 2.34 - this.starHeight) < 0.84
    ) {
      this.starred = true;
      this.emit("happy");
    }
    this.stride += (Math.abs(this.vx) / 4.86 - this.stride) * dt * 15;
    const prev = this.walk;
    this.walk += Math.abs(this.x - was) * 2.94;
    if (
      Math.floor(prev / Math.PI) !== Math.floor(this.walk / Math.PI) &&
      this.grounded
    )
      this.emit("foot");
    if (this.y < -2.35) {
      this.returning = 0.53;
      this.emit("lift");
    }
    if (this.mark.saved && this.x >= m.end - 0.45 && this.grounded) {
      this.won = true;
      this.emit("happy");
    }
  }
}
