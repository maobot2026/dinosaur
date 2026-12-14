import { asset } from "./catalog";
import voicePack from "./voicePack.json";

let ctx: AudioContext | undefined;
let speaking = false;
let token = 0;
let musicTimer: number | undefined;
const sources = new Set<AudioBufferSourceNode>();
const cues: Record<string, number[]> = voicePack.cues;
// A decoded speech pack occupies several MB on iPad. Keep a small LRU and
// share in-flight downloads when the child taps replay multiple times.
const buffers = new Map<string, Promise<AudioBuffer>>();

export function wake() {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  } catch {
    /* The game also works without audio hardware. */
  }
}

export function silence() {
  token++;
  for (const source of sources) {
    source.onended = null;
    source.stop();
    source.disconnect();
  }
  sources.clear();
  speaking = false;
}

function loadPack(context: AudioContext, name: string) {
  let buffer = buffers.get(name);
  if (buffer) buffers.delete(name);
  else {
    buffer = fetch(asset("voices/" + name))
      .then((response) => {
        if (!response.ok) throw new Error("Voice unavailable");
        return response.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes));
    buffer.catch(() => {
      if (buffers.get(name) === buffer) buffers.delete(name);
    });
  }
  buffers.set(name, buffer);
  if (buffers.size > 6) buffers.delete(buffers.keys().next().value!);
  return buffer;
}

async function narrate(context: AudioContext, current: number, keys: string[]) {
  const clips = await Promise.all(
    keys.map(async (key) => {
      const [file, start, duration] = cues[key];
      const name = voicePack.files[file];
      const buffer = await loadPack(context, name);
      return { buffer, start, duration, dad: name.startsWith("dad-") };
    }),
  );
  if (token !== current || document.hidden) return;
  const volume = context.createGain();
  volume.gain.value = clips[0].dad ? 1.25 : 0.8;
  volume.connect(context.destination);
  let when = context.currentTime + 0.025;
  speaking = true;
  for (const { buffer, start, duration } of clips) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(volume);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      if (current === token && !sources.size) speaking = false;
    };
    source.start(when, start / 1000, duration / 1000);
    sources.add(source);
    when += duration / 1000 + 0.15;
  }
}

export function read(...keys: string[]) {
  silence();
  wake();
  if (!ctx || !keys.length || document.hidden) return;
  const current = token;
  void narrate(ctx, current, keys).catch(() => {
    // A failed download is retried on replay. Keep the visual puzzle usable.
    if (token === current) silence();
  });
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
