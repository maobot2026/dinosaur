import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export { T };
export const ink = 0x19364c,
  iron = 0x385773,
  silver = 0xb2cbd4,
  cream = 0xfff6d9,
  orange = 0xff7121,
  aqua = 0x16c9be,
  gold = 0xffbf20;
export const colors = [
  orange,
  0x04b8b8,
  0x2984fc,
  0xed4b65,
  0x9971f4,
  0xa0d430,
];
export const eyes = [0x53fffb, 0xffe456, 0xff85d2, 0xa8ff59];
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp;
export const ease = (t: number) => t * t * (3 - 2 * t);
export const smooth = (t: number) => ease(clamp(t, 0, 1));
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const materials = new Map<number, T.MeshStandardMaterial>();
export type Paint = number | T.Material;
export function material(c: Paint) {
  if (typeof c !== "number") return c;
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: c === silver ? 0.32 : 0.47,
        metalness: c === silver ? 0.54 : 0.085,
      }),
    );
  return materials.get(c)!;
}
const shapes = new Map<string, T.BufferGeometry>();
function shape(k: string, make: () => T.BufferGeometry) {
  if (!shapes.has(k)) shapes.set(k, make());
  return shapes.get(k)!;
}
export function mesh(
  p: T.Object3D,
  geo: T.BufferGeometry,
  c: Paint,
  x: number,
  y: number,
  z: number,
) {
  const m = new T.Mesh(geo, material(c));
  m.position.set(x, y, z);
  p.add(m);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function box(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const g = r
    ? shape([w, h, d, r].join(","), () => new RoundedBoxGeometry(w, h, d, 2, r))
    : shape("cube", () => new T.BoxGeometry());
  const m = mesh(p, g, c, x, y, z);
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function coneMesh(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  s: number,
) {
  const m = mesh(
    p,
    shape("cone" + s, () => new T.ConeGeometry(1, 1, s)),
    c,
    x,
    y,
    z,
  );
  m.scale.set(r, h, r);
  return m;
}
export function ball(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const b = mesh(
    p,
    shape("orb", () => new T.SphereGeometry(1, 20, 14)),
    c,
    x,
    y,
    z,
  );
  b.scale.setScalar(r);
  return b;
}
export function cyl(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  axis: "x" | "y" | "z" = "y",
  n = 24,
) {
  const b = mesh(
    p,
    shape("tube" + n, () => new T.CylinderGeometry(1, 1, 1, n)),
    c,
    x,
    y,
    z,
  );
  b.scale.set(r, h, r);
  if (axis === "z") b.rotation.x = Math.PI / 2;
  if (axis === "x") b.rotation.z = Math.PI / 2;
  return b;
}
export function ring(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
  flat = false,
) {
  const m = mesh(
    p,
    shape("ring" + [r, t], () => new T.TorusGeometry(r, t, 8, 32)),
    c,
    x,
    y,
    z,
  );
  if (flat) m.rotation.x = Math.PI / 2;
  return m;
}
export function screw(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  r = 0.046,
) {
  cyl(p, iron, x, y, z, r, 0.025, "z", 12);
  box(p, silver, x, y, z + 0.015, 1.42 * r, 0.35 * r, 0.01).rotation.z = 0.65;
}
export function bolt(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  s: number,
  color: Paint = gold,
) {
  const a = new T.Shape(
    [
      [-0.1, 0.5],
      [0.35, 0.5],
      [0.09, 0.1],
      [0.36, 0.1],
      [-0.25, -0.55],
      [-0.09, -0.09],
      [-0.4, -0.09],
      [-0.1, 0.5],
    ].map(([a, b]) => new T.Vector2(a, b)),
  );
  const m = mesh(
    p,
    shape(
      "flash",
      () =>
        new T.ExtrudeGeometry(a, {
          depth: 0.06,
          bevelSize: 0.012,
          bevelThickness: 0.02,
          bevelSegments: 1,
        }),
    ),
    color,
    x,
    y,
    z,
  );
  m.scale.setScalar(s);
  return m;
}
let shadowMat: T.MeshBasicMaterial;
export function shadow(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
) {
  if (!shadowMat) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const gr = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, "#22142791");
    gr.addColorStop(0.45, "#1a203562");
    gr.addColorStop(1, "#25162100");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
    shadowMat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    });
  }
  const m = mesh(
    p,
    shape("plane", () => new T.PlaneGeometry()),
    shadowMat,
    x,
    y + 0.012,
    z,
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(w, d, 1);
  m.castShadow = m.receiveShadow = false;
  return m;
}
// The camera looks down slightly so children can see the top of each landing.
export function cameraAt(
  c: T.OrthographicCamera,
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  tilt: number,
) {
  c.left = -width / 2;
  c.right = width / 2;
  c.top = height / 2;
  c.bottom = -height / 2;
  c.position.set(centerX, centerY + 32 * Math.sin(tilt), 32 * Math.cos(tilt));
  c.rotation.set(-tilt, 0, 0);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}
export function lights(scene: T.Scene, wide = false) {
  scene.add(new T.HemisphereLight(0xfff8ec, 0xc0d1f3, 1.8));
  const sun = new T.DirectionalLight(0xfff1d4, 2.34);
  sun.castShadow = true;
  sun.position.set(-4, 8, 5);
  sun.shadow.mapSize.set(1024, 1024);
  const s = wide ? 12 : 5;
  Object.assign(sun.shadow.camera, {
    top: s,
    bottom: -s,
    left: -s,
    right: s,
    near: 0.08,
    far: 44,
  });
  sun.shadow.normalBias = 0.014;
  sun.shadow.bias = -0.00045;
  sun.shadow.radius = 3;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const edge = new T.DirectionalLight(0xbee9ff, 1.63);
  edge.position.set(3, 4, -5);
  scene.add(edge);
  return sun;
}

export function star(parent: T.Object3D) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.276 : 0.51;
    return new T.Vector2(r * Math.sin(a), r * Math.cos(a));
  });
  const g = group(parent);
  const shapeStar = shape(
    "star",
    () =>
      new T.ExtrudeGeometry(new T.Shape(points), {
        depth: 0.113,
        bevelSize: 0.059,
        bevelThickness: 0.057,
        bevelSegments: 3,
      }),
  );
  mesh(g, shapeStar, 0xf08306, 0, 0, -0.098).scale.set(1.12, 1.12, 1);
  mesh(g, shapeStar, 0xffd720, 0, 0, 0.005);
  for (const s of [-1, 1]) {
    ball(g, ink, 0.121 * s, 0.016, 0.18, 0.05).scale.y = 0.084;
    ball(g, cream, 0.121 * s + 0.007, 0.052, 0.221, 0.016);
  }
  return g;
}
