import {
  T,
  coneMesh,
  group,
  bolt,
  box,
  cyl,
  ball,
  ring,
  ink,
  iron,
  silver,
  gold,
  cream,
  orange,
  aqua,
  screw,
} from "./parts";
import { type Playfield } from "./world";

const palettes = [
  [0x38b8ac, 0x02828f, 0xffae31, 0xf4633d],
  [0x5784ca, 0x344e96, 0xffae24, 0xe35648],
  [0x916ac5, 0x4c4173, 0x3ad7c2, 0xf47825],
  [0xf87147, 0xa53a44, 0xffbd2d, 0x644995],
  [0x5cbb89, 0x178582, 0xf76b39, 0xffce29],
];
const skyStops = [
  ["#4ab4f5", "#aff5fc", "#fffed2"],
  ["#6d97ec", "#b3e6ff", "#ffe9bb"],
  ["#4679bd", "#7ecada", "#fdf8ca"],
  ["#f88e76", "#ffd68e", "#fff3d7"],
  ["#48bfe9", "#c6f8f6", "#fff1ce"],
];
export function panorama(id: number) {
  const c = document.createElement("canvas");
  c.width = 2304;
  c.height = 1024;
  const g = c.getContext("2d")!,
    colors = skyStops[id];
  const sky = g.createLinearGradient(0, 0, 0, 740);
  colors.forEach((s, i) => sky.addColorStop(i * 0.5, s));
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);
  function oval(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  const cx = 967,
    cy = 206;
  const halo = g.createRadialGradient(cx, cy, 65, cx, cy, 240);
  halo.addColorStop(0, "#ffffdcc7");
  halo.addColorStop(1, "#ffffe200");
  g.fillStyle = halo;
  g.fillRect(cx - 240, cy - 240, 480, 480);
  oval(cx, cy, 82, 82, "#fff7b3");
  oval(cx - 7, cy - 7, 73, 73, "#fffcdc");
  for (let k = 0; k < 16; k++) {
    const x = k * 157,
      y = 158 + 85 * Math.sin(k * 4.15) + 64 * (k % 3);
    if (Math.abs(x - cx) < 172) continue;
    g.fillStyle = "#fffceb";
    g.beginPath();
    for (const [dx, dy, r] of [
      [-52, 0, 26],
      [-12, -20, 44],
      [29, -8, 31],
      [54, 6, 21],
    ]) {
      g.moveTo(x + dx + r, y + dy);
      g.arc(x + dx, y + dy, r, 0, 7);
    }
    g.fill();
    oval(x, y + 13, 72, 16, "#fffceb");
  }
  const hills =
    id === 3
      ? ["#e8ac8e", "#de8480", "#c97173"]
      : id === 1
        ? ["#adc3ee", "#86abd8", "#6489bd"]
        : id === 2
          ? ["#7ab9ce", "#64a1bf", "#547eaf"]
          : ["#87d7c7", "#57b9ab", "#42a2a3"];
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < 16; j++) {
      const x = j * 175 + 45 * k,
        h = 330 + 90 * Math.sin(x * 4.76) - 72 * k;
      oval(x, 743, 182, h, hills[k]);
      if (id === 2 || id === 3) {
        g.fillStyle = hills[k];
        g.fillRect(x - 26, 760 - h - 67, 52, 180);
        if (id === 3) {
          g.beginPath();
          g.moveTo(x - 39, 760 - h - 67);
          g.lineTo(x, 760 - h - 130);
          g.lineTo(x + 39, 760 - h - 67);
          g.fill();
        }
        g.fillStyle = "#fffbdd77";
        g.fillRect(x - 12, 760 - h - 43, 12, 21);
      }
    }
  }
  const water = g.createLinearGradient(0, 639, 0, 1024);
  water.addColorStop(0, "#7cd9dd");
  water.addColorStop(1, "#029eb6");
  g.fillStyle = water;
  g.fillRect(0, 639, c.width, 385);
  for (let i = 0; i < 129; i++)
    oval(
      (i * 271) % 2304,
      653 + ((i * 47) % 366),
      20 + (i % 46),
      2,
      "#c4f6f39b",
    );
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function gear(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const g = group(p, x, y, z);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    box(
      g,
      c,
      Math.sin(a) * r,
      Math.cos(a) * r,
      0,
      r * 0.29,
      r * 0.3,
      r * 0.25,
      0.04,
    ).rotation.z = -a;
  }
  cyl(g, c, 0, 0, 0, r, 0.24 * r, "z", 32);
  cyl(g, iron, 0, 0, 0.14 * r, r * 0.71, 0.06 * r, "z");
  ring(g, gold, 0, 0, 0.18 * r, r * 0.62, 0.036);
  for (let i = 0; i < 3; i++)
    box(g, c, 0, 0, r * 0.21, r * 1.43, r * 0.155, 0.1).rotation.z =
      (i * Math.PI) / 3;
  cyl(g, silver, 0, 0, 0.25 * r, 0.3 * r, 0.15, "z", 8);
  return g;
}
export function chevron(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  color = cream,
  dir = 0,
) {
  const g = group(p, x, y, z);
  g.rotation.z = dir;
  for (const s of [-1, 1])
    box(g, color, -0.09, 0.118 * s, 0, 0.35, 0.13, 0.095, 0.044).rotation.z =
      -s * 0.77;
  return g;
}
export function crate(p: T.Object3D, metal: boolean) {
  const g = group(p);
  box(g, metal ? iron : 0xd36e22, 0, 0, 0, 1.17, 1.17, 1.08, 0.085);
  for (let s of [-1, 1]) {
    box(g, metal ? silver : gold, 0, s * 0.51, 0, 1.19, 0.154, 1.13, 0.045);
    box(g, metal ? silver : 0xffaf3d, s * 0.51, 0, 0, 0.17, 0.944, 1.135, 0.04);
    for (const t of [-1, 1]) screw(g, t * 0.514, s * 0.51, 0.574, 0.043);
  }
  if (metal) {
    cyl(g, ink, 0, 0, 0.55, 0.412, 0.09, "z");
    cyl(g, aqua, 0, 0, 0.605, 0.325, 0.06, "z", 6);
    cyl(g, iron, 0, 0, 0.64, 0.185, 0.07, "z", 6);
  } else
    for (const s of [-1, 1])
      box(g, 0xffb645, 0, 0, 0.546, 1.12, 0.146, 0.08, 0.02).rotation.z =
        s * 0.785;
  return g;
}
// Merge repeated scenery into GPU instances. Moving pieces remain independent.
export function batch(staticRoot: T.Group) {
  staticRoot.updateMatrixWorld(true);
  const sets = new Map<string, T.Mesh[]>();
  staticRoot.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const k = m.geometry.uuid + "." + m.material.uuid;
    if (!sets.has(k)) sets.set(k, []);
    sets.get(k)!.push(m);
  });
  staticRoot.clear();
  for (const arr of sets.values()) {
    const a = arr[0],
      b = new T.InstancedMesh(a.geometry, a.material, arr.length);
    arr.forEach((mesh, i) => b.setMatrixAt(i, mesh.matrixWorld));
    b.castShadow = a.castShadow;
    b.receiveShadow = a.receiveShadow;
    staticRoot.add(b);
  }
}
export function scenery(p: T.Group, w: Playfield) {
  const { m, id } = w;
  const [base, dark, accent, pop] = palettes[id];
  for (const [lo, hi, h] of m.floor) {
    const len = hi - lo,
      x = (lo + hi) / 2;
    box(p, dark, x, h - 2.11, 0, len, 3.84, 2.96, 0.1);
    box(p, 0xffe8a7, x, h - 0.156, 0, len, 0.312, 3.12, 0.083);
    box(p, base, x, h - 0.365, 1.487, len, 0.11, 0.12, 0.024);
    for (let j = 0; j < Math.floor(len); j++) {
      const xx = lo + 0.5 + j;
      box(p, 0xcb824a, xx, h + 0.004, 1.19, 0.054, 0.015, 0.51);
      if (id === 2 || id === 1)
        box(p, accent, xx, h - 0.71, 1.5, 0.345, 0.44, 0.07, 0.03).rotation.z =
          0.45;
      if (j % 2 === 0) {
        box(p, base, lo + 1 + j, h - 2.07, 1.476, 1.927, 2.11, 0.16, 0.08);
        cyl(p, silver, lo + 0.32 + j, h - 1.32, 1.57, 0.093, 0.05, "z", 8);
      }
    }
    for (const end of [lo + 0.26, hi - 0.26])
      box(p, pop, end, h + 0.02, 0.12, 0.27, 0.052, 2.65, 0.019);
    for (let j = lo + 0.49; j <= hi - 0.4; j += 1.16) {
      cyl(p, base, j, h + 0.029, -1.31, 0.206, 0.12);
      cyl(p, cream, j, h + 0.09, -1.31, 0.146, 0.043);
    }
  }
  for (let k = -2; k <= m.end / 3 + 2; k++) {
    const x = k * 3.18,
      z = -4.24 - Math.abs(Math.sin(k * 4)) * 2.54;
    const height = 1.07 + Math.sin(k * 4.6) * 0.83;
    const c = [base, accent, pop, cream][(k + 8) % 4];
    box(p, c, x, height - 3, z, 3.09, 6, 2, 0.14);
    for (const i of [-1, 0, 1]) cyl(p, c, x + i, height, z, 0.35, 0.26);
    const tree = (x: number, y: number, z: number, r: number) => {
      cyl(p, 0x9e5533, x, y + r * 0.52, z, 0.135, 1.53 * r);
      for (const [d, f, s] of [
        [0, 1.6, 0.88],
        [-0.45, 1.28, 0.53],
        [0.46, 1.34, 0.63],
      ]) {
        const b = ball(
          p,
          d > 0 ? 0x83d23e : 0x58bb59,
          x + d * r,
          y + r * f,
          z,
          r * s,
        );
        b.scale.y *= 1.24;
      }
      for (let k = -1; k <= 1; k += 2)
        ball(
          p,
          pop,
          x + r * k * 0.33,
          y + 1.59 * r + k * 0.17,
          z + r * 0.78,
          0.144,
        );
    };
    if (id === 0 || id === 4) {
      if (k % 2 === 0) tree(x, height + 0.1, z, 1.36);
      else {
        box(
          p,
          k === 1 ? 0xfed871 : cream,
          x,
          height + 0.63,
          z,
          1.73,
          1.26,
          1.47,
          0.11,
        );
        box(p, 0x345877, x, height + 0.49, z + 0.746, 0.6, 0.96, 0.13, 0.055);
        cyl(p, pop, x, height + 1.292, z, 0.41, 1.51, "z");
        const roof = meshCone(pop, x, height + 1.62, z, 1.69, 1.41, 4);
        roof.rotation.y = Math.PI * 0.25;
      }
    } else if (id === 1) {
      const clockHeight = height + 1.77;
      box(p, 0xcf8142, x, clockHeight * 0.5, z, 1.8, clockHeight, 1.6, 0.18);
      box(p, gold, x, clockHeight - 0.22, z, 2.0, 0.24, 1.68, 0.036);
      if (k % 2 === 0) {
        cyl(p, 0x904731, x, clockHeight + 0.55, z, 1.36, 0.98, "z", 32);
        cyl(p, cream, x, clockHeight + 0.55, z + 0.52, 1.19, 0.32, "z", 32);
        for (let n = 0; n < 12; n++) {
          const a = (n * Math.PI) / 6;
          box(
            p,
            ink,
            x + 0.976 * Math.sin(a),
            clockHeight + 0.55 + Math.cos(a) * 0.976,
            z + 0.69,
            0.094,
            0.189,
            0.05,
          ).rotation.z = -a;
        }
        box(
          p,
          ink,
          x + 0.15,
          clockHeight + 0.86,
          z + 0.71,
          0.085,
          0.81,
          0.06,
        ).rotation.z = -0.47;
        box(
          p,
          ink,
          x - 0.2,
          clockHeight + 0.68,
          z + 0.71,
          0.11,
          0.57,
          0.06,
        ).rotation.z = 0.97;
        ball(p, gold, x, clockHeight + 0.55, z + 0.788, 0.153);
      } else {
        box(p, iron, x, clockHeight - 0.88, z + 0.75, 0.64, 1.24, 0.19, 0.055);
        cyl(p, gold, x, clockHeight - 0.79, z + 0.88, 0.226, 0.11, "z");
      }
    } else if (id === 3) {
      const r = 0.85 + (k % 2) * 0.13,
        h = 3.6 + Math.cos(k * 7) * 1.73;
      cyl(p, 0xffe4b8, x, h * 0.5, z, r, h, "y", 12);
      for (const y of [0.5, h - 0.3])
        cyl(p, base, x, y, z, r + 0.14, 0.25, "y", 12);
      box(p, dark, x, h - 1.29, z + r, 0.48, 0.98, 0.097, 0.045);
      meshCone(k % 2 ? pop : base, x, h + 0.9, z, r + 0.32, 1.95, 12);
      ball(p, gold, x, h + 1.93, z, 0.17);
    } else {
      const hh = height + 3.16;
      for (let a = 0; a < 3; a++) {
        const xx = x + (a - 1) * 0.64,
          yy = Math.max(2.6, hh - Math.cos(a * 7 + k) * 0.72);
        cyl(p, a === 1 ? base : silver, xx, yy * 0.5, z, 0.29, yy);
        cyl(p, accent, xx, yy, z, 0.34, 0.38);
        cyl(p, dark, xx, yy + 0.2, z, 0.21, 0.03);
      }
      box(p, base, x, 1, z + 0.26, 2.61, 3, 1.3, 0.12);
      for (let a = 0; a < 4; a++)
        box(
          p,
          0xffe6a0,
          x - 1 + a * 0.63,
          1.83,
          z + 0.94,
          0.36,
          0.48,
          0.09,
          0.027,
        );
    }
  }
  function meshCone(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    s: number,
  ) {
    return coneMesh(p, c, x, y, z, r, h, s);
  }
  // Distant pennants, and two ribbon arches framing the path.
  for (let k = 0; k < m.end; k += 10) {
    for (let j = 0; j < 10; j++) {
      const xx = k + j,
        yy = 5.9 - Math.sin(j * 0.314) * 0.84;
      box(p, iron, xx, yy, -6, 1.13, 0.046, 0.053).rotation.z =
        -Math.cos(0.314 * j) * 0.25;
      meshCone(
        [accent, cream, pop, base][j % 4],
        xx,
        yy - 0.268,
        -5.98,
        0.353,
        0.573,
        3,
      ).rotation.x = Math.PI;
    }
  }
  if (id !== 4) {
    const end = m.end,
      up = terrainAt(end);
    for (const s of [-1, 1]) {
      cyl(p, cream, end + s * 1.26, up + 1.9, -0.94, 0.14, 3.8);
      for (let i = 0; i < 6; i++)
        cyl(p, pop, end + s * 1.26, up + 0.35 + i * 0.6, -0.94, 0.15, 0.255);
      ball(p, gold, end + s * 1.26, up + 3.98, -0.94, 0.255);
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 2; j++)
        box(
          p,
          (i + j) % 2 ? ink : cream,
          end - 1.03 + i * 0.294,
          up + 3.84 - j * 0.294,
          -0.94,
          0.294,
          0.294,
          0.131,
        );
    for (const s of [-1, 1])
      chevron(p, end - 0.75 + 0.29 * s, up + 1.35, -0.89, accent);
  }
  function terrainAt(x: number) {
    return w.ground(x);
  }
  if (m.plate) {
    const y = w.ground(m.plate);
    box(p, iron, m.plate, y + 0.009, 0, 1.95, 0.13, 1.72, 0.051);
    for (let i = 0; i < 5; i++)
      box(
        p,
        gold,
        m.plate - 0.78 + 0.39 * i,
        y + 0.082,
        0.79,
        0.23,
        0.045,
        0.15,
      );
    if (m.gate)
      for (let i = m.plate; i < m.gate; i += 0.33)
        box(p, aqua, i, y - 0.18, 1.56, 0.17, 0.091, 0.086, 0.018);
  }
  if (m.gate) {
    const y = w.ground(m.gate);
    box(p, dark, m.gate, y + 2.47, -1.2, 0.68, 5.08, 0.83, 0.079);
    box(p, base, m.gate, y + 4.81, -0.04, 1.15, 0.42, 2.39, 0.077);
  }
  if (m.lift) {
    const x = (m.lift[0] + m.lift[1]) / 2;
    for (const s of [-1, 1]) {
      box(p, iron, x + s * 1.19, 0.26, -1.03, 0.23, 5.76, 0.29, 0.048);
      for (let k = 0; k <= 8; k++)
        box(
          p,
          silver,
          x + s * 1.19,
          2.92 - k * 0.52,
          -0.94,
          0.27,
          0.16,
          0.18,
          0.026,
        );
    }
  }
  if (m.bridge)
    box(
      p,
      iron,
      (m.bridge[0] + m.bridge[1]) / 2,
      m.bridge[2] - 0.71,
      -1.12,
      m.bridge[1] - m.bridge[0],
      0.31,
      0.19,
    );

  if (m.lever) {
    const y = w.ground(m.lever);
    box(p, base, m.lever, y + 0.49, -0.28, 0.67, 1, 0.66, 0.11);
    cyl(p, ink, m.lever, y + 0.89, 0.115, 0.373, 0.23, "z");
    bolt(p, m.lever, y + 0.48, 0.074, 0.4);
  }
  if (id === 4) {
    cyl(p, orange, 11, 0.195, 0, 1.28, 0.39);
    cyl(p, aqua, 11, 0.406, 0, 1.3, 0.107);
    for (const x of [10.5, 11.16, 11.8])
      chevron(p, x, 0.212, 1.18, cream, Math.PI / 2);
    cyl(p, orange, 16, 0.337, 0, 0.461, 1.23, "z");
    cyl(p, gold, 16, 0.4, 0.65, 0.196, 0.11, "z");
    box(p, iron, 29.93, 2.38, 0, 0.16, 4.8, 0.22);
    box(p, cream, 29.85, 4.03, 0, 0.14, 2.12, 2.5, 0.06);
    ring(p, 0xff472b, 29, 3.21, 0, 0.84, 0.089, true);
    for (let i = 0; i < 10; i++)
      cyl(
        p,
        cream,
        29 + 0.7 * Math.cos(i * 0.628),
        2.84,
        0.7 * Math.sin(i * 0.628),
        0.028,
        0.61,
      );
  }
}
