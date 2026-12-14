import { asset } from "./catalog";
let ctx: AudioContext | undefined;
let clip: HTMLAudioElement | undefined;
let speaking = false;
let token = 0;
let musicTimer: number | undefined;

export function wake() {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    /* The game also works without audio hardware. */
  }
}
export function silence() {
  token++;
  clip?.pause();
  clip = undefined;
  speaking = false;
  window.speechSynthesis?.cancel();
}
export function read(text: string, recording?: string) {
  silence();
  const current = token;
  speaking = true;
  const done = () => {
    if (token === current) speaking = false;
  };
  const synth = () => {
    if (token !== current) return;
    if (!window.speechSynthesis) return done();
    const u = new SpeechSynthesisUtterance(
      text
        .replaceAll("+", "加")
        .replace(/[−-]/g, "减")
        .replaceAll("÷", "除以")
        .replaceAll("=", "等于")
        .replaceAll("□", "几"),
    );
    u.lang = "zh-CN";
    const voices = speechSynthesis
      .getVoices()
      .filter((v) => /^zh[-_]CN/i.test(v.lang));
    const local = voices.find((v) => v.localService);
    if (local) u.voice = local;
    u.rate = 0.88;
    u.onend = u.onerror = done;
    speechSynthesis.speak(u);
  };
  if (recording) {
    clip = new Audio(
      asset("ai-audio/valley-sprout-" + recording + "-success.mp3"),
    );
    clip.onended = done;
    void clip.play().catch(synth);
  } else synth();
}

function note(
  f: number,
  after: number,
  duration: number,
  gain: number,
  kind: OscillatorType = "sine",
) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + after;
  const osc = ctx.createOscillator(),
    amp = ctx.createGain();
  osc.type = kind;
  osc.frequency.value = f;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.018);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}
export function sound(kind: "tap" | "win" | "again" | "go" | "finish" = "tap") {
  const notes = {
    tap: [740],
    win: [523, 659, 784, 1047],
    again: [392, 330],
    go: [523, 784],
    finish: [523, 659, 784, 1047, 988, 1175, 1568],
  };
  notes[kind].forEach((n, i) =>
    note(n, 0.1 * i, kind === "tap" ? 0.09 : 0.38, 0.075),
  );
}

export function music(enabled: boolean, zone: number) {
  window.clearInterval(musicTimer);
  if (!enabled) return;
  const scales = [
    [0, 4, 7, 12, 9, 7, 4, 2],
    [7, 4, 2, 0, 2, 4, 7, 9],
    [0, 7, 12, 7, 9, 4, 7, 2],
    [0, 4, 7, 9, 12, 9, 7, 4],
    [0, 3, 7, 10, 12, 10, 7, 3],
    [0, 2, 4, 7, 9, 12, 9, 7],
  ];
  const tune = scales[zone] ?? scales[5];
  let beat = 0;
  musicTimer = window.setInterval(
    () => {
      if (document.hidden) return;
      const i = beat++ % 16;
      const v = speaking ? 0.004 : 0.018;
      const base = [294, 262, 330, 349, 247, 294][zone] ?? 294;
      if (i % 4 === 0)
        note((base / 2) * (i === 12 ? 1.5 : 1), 0, 1.5, v, "triangle");
      if (i % 4 !== 3) note(base * 2 ** (tune[i % 8] / 12), 0, 0.73, v);
      if (zone === 0 && i === 14) {
        note(740, 0, 0.2, v);
        note(987, 0.14, 0.42, v);
      }
      if ([1, 3].includes(zone) && i === 6)
        [0, 1, 2].forEach((n) => note(780 + n * 140, n * 0.12, 0.14, v));
    },
    zone === 4 ? 480 : 395,
  );
}
