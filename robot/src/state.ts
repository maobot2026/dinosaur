import { initial, tools, order } from "./robot";
import { freshMark, levels, terrain } from "./world";

export const key = "xiaobao-robot-v1";
export function blank() {
  return {
    parts: 0,
    look: { ...initial },
    sound: true,
    complete: [false, false, false, false],
    stars: [false, false, false, false],
    marks: levels.map(freshMark),
    current: 0,
  };
}
export type Save = ReturnType<typeof blank>;
function index(n: number, length: number) {
  return Number.isInteger(n) && n >= 0 && n < length ? n : 0;
}
export function restore(source: string | null) {
  const out = blank();
  try {
    const raw: Save = JSON.parse(source || "null");
    if (!raw) return out;
    out.parts = index(raw.parts, order.length + 1);
    out.current = index(raw.current, 5);
    out.sound = raw.sound !== false;
    const l = raw.look;
    if (l) {
      out.look.color = index(l.color, 6);
      out.look.eye = index(l.eye, 4);
      out.look.antenna = index(l.antenna, 3);
      for (const t of tools) out.look[t] = l[t] === true;
    }
    out.stars = out.stars.map((_, i) => raw.stars?.[i] === true);
    out.complete = out.complete.map((_, i) => raw.complete?.[i] === true);
    out.marks = levels.map((m, i) => {
      const mark = raw.marks?.[i];
      if (
        !mark ||
        !Number.isFinite(mark.x) ||
        mark.x < 0 ||
        mark.x > m.end ||
        terrain(m, mark.x) < -1
      )
        return freshMark();
      return {
        x: mark.x,
        saved: !!mark.saved,
        switched: !!mark.switched,
        pressed: !!mark.pressed,
      };
    });
  } catch {
    return blank();
  }
  return out;
}
export function load() {
  try {
    return restore(localStorage.getItem(key));
  } catch {
    return blank();
  }
}
export function store(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    /* Continue in-memory in private browsing. */
  }
}
