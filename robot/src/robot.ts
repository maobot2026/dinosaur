import {
  T,
  V,
  cream,
  ink,
  iron,
  silver,
  gold,
  aqua,
  colors,
  eyes,
  box,
  ball,
  cyl,
  screw,
  group,
  ring,
  bolt,
} from "./parts";

export const steps = [
  { label: "装上两只脚", ids: ["leftLeg", "rightLeg"] },
  { label: "放上身体", ids: ["body"] },
  { label: "装上脖子和脑袋", ids: ["neck", "head"] },
  { label: "眼睛和小嘴巴", ids: ["leftEye", "rightEye", "grille"] },
  { label: "唤醒神秘核心", ids: ["core"] },
  { label: "接上机械臂", ids: ["leftArm", "rightArm"] },
] as const;
export const order = steps.flatMap<string>((s) => [...s.ids]);
export const names = [
  "左腿",
  "右腿",
  "身体",
  "脖子",
  "脑袋",
  "左眼",
  "右眼",
  "格栅嘴巴",
  "动力核心",
  "左机械臂",
  "右机械臂",
];
export type Look = {
  color: number;
  eye: number;
  antenna: number;
  spring: boolean;
  reach: boolean;
  magnet: boolean;
};
export const initial: Look = {
  color: 0,
  eye: 0,
  antenna: 0,
  spring: false,
  reach: false,
  magnet: false,
};
export const tools = ["spring", "reach", "magnet"] as const;
export type Pose = {
  time: number;
  walk?: number;
  stride?: number;
  air?: number;
  land?: number;
  awake?: boolean;
  reach?: T.Vector3;
  wave?: boolean;
  lean?: number;
  cheer?: number;
};
export function makeBot(look: Look) {
  const root = new T.Group(),
    parts: T.Group[] = [],
    home: T.Vector3[] = [];
  const paint = colors[look.color];
  const glow = new T.MeshBasicMaterial({ color: eyes[look.eye] });
  const part = (x: number, y: number, z = 0) => {
    const a = group(root, x, y, z);
    home.push(V(x, y, z));
    parts.push(a);
    a.name = order[parts.length - 1];
    return a;
  };
  const soles: T.Group[] = [],
    arms: {
      pivot: T.Group;
      fore: T.Group;
      shaft: T.Mesh;
      palm: T.Group;
      fingers: T.Mesh[];
    }[] = [];
  for (const s of [-1, 1]) {
    const leg = part(s * 0.48, 0.7);
    const boot = group(leg, 0, -0.53, 0.085);
    soles.push(boot);
    box(boot, ink, 0, -0.092, 0, 0.72, 0.17, 1.01, 0.067);
    box(boot, paint, 0, 0.052, 0, 0.715, 0.266, 0.98, 0.085);
    box(boot, cream, 0, 0.136, 0.09, 0.64, 0.21, 0.79, 0.075);
    box(boot, ink, 0, 0.05, 0.495, 0.38, 0.06, 0.02, 0.01);
    for (const side of [-1, 1])
      box(boot, silver, side * 0.355, 0.064, -0.18, 0.04, 0.1, 0.24, 0.012);
    cyl(leg, ink, 0, 0.09, 0, 0.155, 0.87);
    box(leg, silver, 0, 0.11, 0, 0.218, 0.81, 0.26, 0.025);
    box(leg, paint, 0, 0.28, 0, 0.334, 0.45, 0.367, 0.05);
    box(leg, cream, 0, 0.31, 0.15, 0.24, 0.33, 0.103, 0.032);
    for (const y of [-0.245, 0.076, 0.48])
      cyl(leg, iron, 0, y, 0, 0.205, 0.082);
    if (look.spring)
      for (let i = 0; i < 5; i++)
        ring(leg, gold, 0, -0.22 + i * 0.067, 0, 0.19, 0.034, true).rotation.y =
          0.16;
  }
  const body = part(0, 1.65);
  box(body, ink, 0, -0.39, 0, 1.36, 0.18, 0.72, 0.071);
  box(body, paint, 0, 0, 0, 1.79, 0.8, 0.92, 0.128);
  box(body, cream, 0, 0.028, 0.042, 1.72, 0.712, 0.94, 0.111);
  box(body, paint, 0, 0.02, 0.483, 1.55, 0.58, 0.094, 0.06);
  box(body, ink, 0, 0.015, 0.512, 0.65, 0.65, 0.116, 0.12);
  cyl(body, iron, 0, 0.021, 0.6, 0.285, 0.088, "z");
  ring(body, silver, 0, 0.021, 0.639, 0.236, 0.025);
  for (const s of [-1, 1]) {
    box(body, iron, s * 0.883, 0.04, 0, 0.15, 0.52, 0.64, 0.06);
    for (const y of [-0.185, 0.217]) screw(body, s * 0.67, y, 0.534, 0.042);
    for (let i = 0; i < 3; i++)
      box(
        body,
        ink,
        s * (0.403 + i * 0.082),
        0.011,
        0.534,
        0.042,
        0.22,
        0.036,
        0.012,
      ).rotation.z = -0.18;
  }
  const neck = part(0, 2.21);
  cyl(neck, iron, 0, 0, 0, 0.19, 0.44);
  for (const y of [-0.155, -0.052, 0.052, 0.167])
    cyl(neck, silver, 0, y, 0, 0.233, 0.053);
  const head = part(0, 2.785);
  box(head, paint, 0, 0.012, -0.064, 1.62, 0.98, 0.84, 0.153);
  box(head, cream, 0, 0, 0.055, 1.595, 0.975, 0.865, 0.147);
  box(head, 0xe2ce9b, 0, 0.075, 0.424, 1.47, 0.685, 0.199, 0.126);
  box(head, ink, 0, 0.085, 0.45, 1.426, 0.647, 0.199, 0.129);
  for (const s of [-1, 1]) {
    cyl(head, iron, s * 0.82, 0.058, 0, 0.265, 0.148, "x");
    cyl(head, paint, s * 0.906, 0.058, 0, 0.209, 0.115, "x");
    cyl(head, gold, s * 0.966, 0.058, 0, 0.108, 0.029, "x");
    screw(head, s * 0.611, -0.277, 0.495);
    box(head, 0xf5ac59, s * 0.578, -0.115, 0.552, 0.124, 0.054, 0.02, 0.012);
  }
  const stalk = group(head, 0.08, 0.475, 0);
  cyl(stalk, iron, 0, 0.025, 0, 0.13, 0.108);
  cyl(stalk, gold, 0, 0.078, 0, 0.093, 0.052);
  const wand = group(stalk, 0, 0.095);
  cyl(wand, iron, 0, 0.19, 0, 0.04, 0.41);
  if (look.antenna === 0) {
    ball(wand, paint, 0, 0.422, 0, 0.139);
    ball(wand, cream, -0.04, 0.473, 0.099, 0.034);
  }
  if (look.antenna === 1) {
    ring(wand, gold, 0, 0.428, 0, 0.151, 0.044);
    ball(wand, glow, 0, 0.43, 0, 0.071);
  }
  if (look.antenna === 2) {
    box(wand, paint, 0.16, 0.34, 0, 0.366, 0.21, 0.065, 0.03);
    bolt(wand, 0.16, 0.34, 0.04, 0.14, cream);
  }
  const lenses: T.Group[] = [];
  for (const s of [-1, 1]) {
    const lens = part(0.348 * s, 2.907, 0.568);
    cyl(lens, iron, 0, 0, 0, 0.24, 0.061, "z");
    ring(lens, 0x7391a1, 0, 0, 0.031, 0.212, 0.018);
    cyl(lens, 0x071928, 0, 0, 0.04, 0.197, 0.052, "z");
    const iris = group(lens, 0, 0, 0.075);
    lenses.push(iris);
    cyl(iris, glow, 0, 0, 0, 0.146, 0.024, "z");
    cyl(iris, 0x092137, 0, 0, 0.024, 0.092, 0.023, "z");
    ball(iris, 0xffffff, -0.042, 0.049, 0.047, 0.042);
  }
  const grille = part(0, 2.478, 0.513);
  box(grille, silver, 0, 0, 0, 0.854, 0.277, 0.148, 0.05);
  box(grille, ink, 0, 0, 0.04, 0.788, 0.214, 0.117, 0.034);
  for (let i = -3; i <= 3; i++)
    box(grille, cream, i * 0.103, 0, 0.102, 0.051, 0.179, 0.042, 0.014);
  const core = part(0, 1.67, 0.658);
  cyl(core, ink, 0, 0, 0, 0.297, 0.096, "z");
  ring(core, gold, 0, 0, 0.046, 0.271, 0.039);
  cyl(core, 0x045670, 0, 0, 0.062, 0.232, 0.089, "z");
  const light = ring(core, glow, 0, 0, 0.117, 0.183, 0.017);
  bolt(core, 0, 0, 0.124, 0.286, 0xffdf37);
  for (const s of [-1, 1]) {
    const pivot = part(s * 1.36, 1.7);
    const fore = group(pivot, -0.42 * s);
    cyl(fore, iron, 0.13 * s, 0, 0, 0.185, 0.286, "x");
    const shaft = cyl(fore, silver, 0.36 * s, 0, 0, 0.128, 0.52, "x");
    if (look.reach)
      for (let j = 0; j < 3; j++)
        cyl(fore, aqua, s * (0.215 + 0.067 * j), 0, 0, 0.164, 0.042, "x");
    const palm = group(fore, s * 0.58);
    box(palm, ink, 0, 0, 0, 0.312, 0.495, 0.53, 0.078);
    box(palm, paint, s * 0.076, 0, 0, 0.322, 0.504, 0.561, 0.09);
    cyl(palm, iron, s * 0.052, 0, 0.267, 0.162, 0.08, "z");
    cyl(
      palm,
      look.magnet ? 0xff5544 : gold,
      s * 0.052,
      0,
      0.311,
      0.114,
      0.044,
      "z",
    );
    const fingers = [-1, 1].map((f) =>
      box(
        palm,
        look.magnet ? 0xe23532 : ink,
        0.24 * s,
        f * 0.15,
        0,
        0.23,
        0.132,
        0.34,
        0.043,
      ),
    );
    if (look.magnet)
      for (const f of fingers)
        box(f, silver, s * 0.118, 0, 0, 0.064, 0.138, 0.356, 0.015);
    arms.push({ pivot, fore, shaft, palm, fingers });
  }
  function pose({
    time: t,
    walk = 0,
    stride = 0,
    air = 0,
    land = 0,
    awake = true,
    reach,
    wave,
    lean = 0,
    cheer = 0,
  }: Pose) {
    glow.color.setHex(awake ? eyes[look.eye] : 0x4c6470);
    const bob = awake
      ? 0.021 * Math.sin(t * 2.7) +
        0.085 * Math.abs(Math.sin(walk)) * stride -
        0.14 * land +
        0.13 * cheer
      : 0;
    const tilt = awake
      ? 0.025 * Math.sin(t * 2.4) + 0.075 * stride * Math.sin(walk) + lean
      : 0;
    parts.forEach((p, i) => {
      p.position.copy(home[i]);
      p.rotation.set(0, 0, 0);
      p.scale.setScalar(1);
      if (i >= 2) p.position.y += bob;
    });
    for (let i = 0; i < 2; i++) {
      const d = (i ? 1 : -1) * Math.sin(walk);
      const lift = Math.max(0, d) * 0.29 * stride + air * (i ? 0.08 : 0.21);
      parts[i].position.y += lift * 0.53 + bob * 0.48;
      parts[i].position.z +=
        0.37 * stride * (i ? -1 : 1) * Math.cos(walk) +
        (i ? 1 : -1) * air * 0.15;
      parts[i].scale.y = 1 + (bob - lift) / 1.35;
      soles[i].rotation.x = lift * 0.46;
      lenses[i].scale.y = awake
        ? 1 - 0.93 * Math.pow(Math.max(0, Math.sin(t * 2.13)), 110)
        : 1;
      lenses[i].position.x = awake ? 0.028 * Math.sin(t * 1.57) : 0;
      const s = i ? 1 : -1,
        { pivot, fore, shaft, palm, fingers } = arms[i];
      const vector = V(
        s * 0.54,
        -0.21,
        0.01 + s * 0.24 * Math.cos(walk) * stride,
      );
      if (awake && ((wave && i === 0) || cheer))
        vector.set(s * 0.48, 0.47 + 0.24 * Math.sin(t * 8), 0.19);
      if (reach && reach.x * s > 0)
        vector.copy(reach).sub(pivot.position).sub(fore.position);
      const len = Math.max(0.26, vector.length());
      fore.quaternion.setFromUnitVectors(V(s, 0, 0), vector.normalize());
      shaft.scale.y = len - 0.04;
      shaft.position.x = (s * len) / 2;
      palm.position.x = s * len;
      fingers[0].position.y = reach ? -0.129 : -0.17;
      fingers[1].position.y = -fingers[0].position.y;
    }
    for (const i of [4, 5, 6, 7]) {
      parts[i].rotation.z = tilt;
      parts[i].position.sub(headBase).applyAxisAngle(zaxis, tilt).add(headBase);
    }
    wand.rotation.z =
      -0.29 + 0.16 * Math.sin(t * 3.4) + stride * 0.2 * Math.cos(walk * 2);
    light.scale.setScalar(1 + 0.067 * Math.sin(t * 5));
  }
  const headBase = home[4],
    zaxis = V(0, 0, 1);
  return { root, parts, pose, dispose: () => glow.dispose() };
}
export type Bot = ReturnType<typeof makeBot>;
export function buddy(p: T.Object3D, c: number) {
  const g = group(p);
  box(g, c, 0, 0.5, 0, 0.84, 0.66, 0.64, 0.14);
  box(g, ink, 0, 0.52, 0.285, 0.73, 0.418, 0.135, 0.078);
  for (const s of [-1, 1]) {
    box(g, ink, s * 0.245, 0.105, 0.05, 0.23, 0.179, 0.36, 0.06);
    box(g, cream, s * 0.16, 0.552, 0.36, 0.08, 0.18, 0.04, 0.03);
    ball(g, gold, s * 0.435, 0.43, 0, 0.11);
  }
  cyl(g, ink, 0, 0.91, 0, 0.03, 0.21);
  ball(g, c, 0, 1.05, 0, 0.098);
  return g;
}
