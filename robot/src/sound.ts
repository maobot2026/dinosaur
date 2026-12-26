import type { Sfx } from "./world";
// Short mechanical transients. No recordings, background loop or autoplay.
let context: AudioContext | undefined;
export let enabled = true;
export function audio(on: boolean) {
  enabled = on;
  if (!on && context) void context.suspend().catch(() => {});
  if (on) wake();
}
export function wake() {
  if (!enabled) return;
  try {
    if (!context) context = new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {}
}
export function fx(id: Sfx) {
  const c = context;
  if (!enabled || !c || c.state !== "running") return;
  const chirp = (
    from: number,
    to: number,
    ms: number,
    volume: number,
    after = 0,
    type: OscillatorType = "sine",
  ) => {
    const osc = c.createOscillator(),
      v = c.createGain(),
      at = c.currentTime + after,
      end = at + ms / 1000;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, end);
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(volume, at + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(v);
    v.connect(c.destination);
    osc.start(at);
    osc.stop(end + 0.015);
  };
  const thunk = (v: number) => {
    chirp(170, 45, 180, v);
    chirp(890, 190, 59, v * 0.48, 0, "triangle");
  };
  switch (id) {
    case "foot":
      thunk(0.065);
      break;
    case "click":
      chirp(980, 350, 79, 0.083, 0, "triangle");
      break;
    case "land":
      thunk(0.23);
      break;
    case "snap":
      thunk(0.16);
      chirp(1730, 720, 87, 0.09, 0.061, "triangle");
      chirp(330, 85, 124, 0.15, 0.07);
      break;
    case "hop":
      chirp(156, 642, 289, 0.132);
      break;
    case "motor":
      chirp(109, 429, 574, 0.046, 0, "sawtooth");
      chirp(740, 205, 439, 0.05, 0.4, "triangle");
      break;
    case "on":
      chirp(108, 930, 580, 0.157);
      chirp(980, 1540, 190, 0.07, 0.23);
      break;
    case "pop":
      chirp(384, 97, 85, 0.14);
      chirp(150, 860, 350, 0.15, 0.07);
      break;
    case "slide":
      chirp(460, 141, 735, 0.055, 0, "triangle");
      break;
    case "lift":
      chirp(750, 200, 306, 0.091);
      chirp(200, 820, 290, 0.11, 0.27);
      break;
    case "call":
      chirp(550, 360, 117, 0.076);
      chirp(420, 963, 198, 0.077, 0.13);
      break;
    case "happy":
      chirp(470, 789, 159, 0.09);
      chirp(977, 860, 145, 0.08, 0.122);
      chirp(730, 1430, 342, 0.093, 0.232);
      break;
  }
}
