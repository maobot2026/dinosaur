import {
  type Lesson,
  type Mode,
  type Question,
  type Topic,
  type Pair,
  type Channel,
  topics,
  channelOf,
  generate,
  identity,
  isRadio,
  examples,
  legalPair,
  solution,
} from "./math";
export type Phase = "demo" | "guide" | "solo" | "change" | "review" | "test";
export const labels: Record<Phase, string> = {
  demo: "看一看",
  guide: "一起做",
  solo: "自己做",
  change: "变一变",
  review: "再练练",
  test: "决赛",
};
export const days = [
  "长串找朋友",
  "把零散拼成十",
  "巴士发车条件",
  "括号和卸货单",
  "停车场与抵消",
  "弱项加练",
  "决赛运动会",
];
export const gear = [
  "火车头",
  "吊机",
  "方向盘",
  "探照灯",
  "头盔",
  "轮船",
  "耳机",
  "金杯",
];
export type Prefs = {
  speed: "auto" | "slow" | "normal";
  terms: number;
  limit: number;
};
export const defaults: Prefs = { speed: "auto", terms: 0, limit: 20 };
export type Task = { kind: Mode; phase: Phase; stage: number };
export type Attempt = {
  kind: Mode;
  key: string;
  correct: boolean;
  errors: number;
  reason: string;
  help: number;
  repeats: number;
  method: boolean;
  time: number;
  ms: number;
};
export type Work = {
  q: Question;
  pairs: Pair[];
  direct: boolean;
  selected: number[];
  digits: string;
  errors: number;
  reason: string;
  help: number;
  repeats: number;
  elapsed: number;
  slide: number;
  done: boolean;
  choice?: number;
  train?: { loose: number[]; counted: number[]; tensDone?: boolean };
  factory?: "joined" | "counted" | "packed" | "totalCounted";
};
export type RecordCard = {
  q: Question;
  response: string;
  correct: boolean;
  ms: number;
  pairs: Pair[];
};
export type Run = {
  list: Task[];
  index: number;
  work: Work;
  cards: RecordCard[];
  seed: number;
};
export type Track = Topic | "daily";
export function previewTrack() {
  const params = new URLSearchParams(location.search);
  return (["train", "factory"] as const).find((k) => params.get(k) === "try");
}
export type CampSave = {
  lastTest?: RecordCard[];
  day: number;
  earned: Topic[];
  history: Attempt[];
  runs: Partial<Record<Track, Run>>;
  prefs: Prefs;
};
export function emptyCamp(prefs = defaults): CampSave {
  return { day: 0, earned: [], runs: {}, history: [], prefs };
}
export function loadCamp(c?: CampSave): CampSave | undefined {
  if (
    !c ||
    !Array.isArray(c.history) ||
    !Array.isArray(c.earned) ||
    !Number.isInteger(c.day) ||
    c.day < 0 ||
    c.day > 6 ||
    !c.runs ||
    !c.prefs
  )
    return;
  const { speed, terms, limit } = c.prefs;
  const data = emptyCamp({
    speed: ["auto", "slow", "normal"].includes(speed) ? speed : "auto",
    terms: [2, 3, 4].includes(terms) ? terms : 0,
    limit: [20, 50, 100].includes(limit) ? limit : 20,
  });
  if (
    Array.isArray(c.lastTest) &&
    c.lastTest.length === 10 &&
    c.lastTest.every(
      (card) =>
        card?.q &&
        Array.isArray(card.q.nums) &&
        Array.isArray(card.pairs) &&
        modes.includes(card.q.kind),
    )
  )
    data.lastTest = c.lastTest;
  data.earned = [...new Set(c.earned.filter((t) => topics.includes(t)))];
  data.day = c.day;
  data.history = c.history
    .filter((a) => a && typeof a.key === "string" && Number.isFinite(a.ms))
    .slice(-500);
  for (const t of [...topics, "daily"] as const) {
    const r = c.runs[t],
      w = r?.work;
    if (
      !r ||
      !w?.q ||
      !Array.isArray(r.list) ||
      !r.list[r.index] ||
      !Array.isArray(r.cards) ||
      !Array.isArray(w.pairs) ||
      !Array.isArray(w.selected) ||
      !Array.isArray(w.q.nums) ||
      typeof w.digits !== "string"
    )
      continue;
    if (w.q.kind === "train") {
      const loose = w.train?.loose ?? [],
        counted = w.train?.counted ?? [];
      if (
        !Array.isArray(loose) ||
        !Array.isArray(counted) ||
        !w.pairs.every((p) => Array.isArray(p) && p.length === 2)
      )
        continue;
      const ids = [...w.pairs.flat(), ...loose, ...w.selected];
      if (
        new Set(ids).size !== ids.length ||
        ids.some((i) => !Number.isInteger(i) || w.q.nums[i] === undefined) ||
        w.selected.length > 2 ||
        (w.selected.length === 2 &&
          !legalPair(w.q, w.selected[0], w.selected[1])) ||
        new Set(counted).size !== counted.length ||
        counted.some((i) => !Number.isInteger(i) || !w.pairs[i])
      )
        continue;
    }
    if (w.q.kind === "factory" && r.list[r.index].phase !== "test") {
      const ids = [...w.pairs.flat(), ...w.selected];
      if (
        w.q.nums.length !== 4 ||
        new Set(ids).size !== ids.length ||
        ids.some((i) => !Number.isInteger(i) || w.q.nums[i] === undefined) ||
        w.selected.length > 2 ||
        (w.selected.length === 2 &&
          !legalPair(w.q, w.selected[0], w.selected[1])) ||
        (w.factory &&
          (["joined", "counted"].includes(w.factory)
            ? w.selected.length !== 2
            : !["packed", "totalCounted"].includes(w.factory) ||
              w.pairs.length !== 2))
      )
        continue;
    }
    if (
      r.list.every(
        (a) =>
          a &&
          Object.hasOwn(labels, a.phase) &&
          topics.includes(channelOf(a.kind)),
      ) &&
      w.q.kind === r.list[r.index].kind &&
      (w.q.kind === "bus" ? w.q.bus?.rules?.length : w.q.nums.length >= 2) &&
      w.pairs.every((p) => Array.isArray(p) && legalPair(w.q, p[0], p[1]))
    )
      data.runs[t] = r;
  }
  return data;
}
const task = (kind: Mode, phase: Phase = "solo", stage = 0): Task => ({
  kind,
  phase,
  stage,
});
const lesson = (kind: Lesson) =>
  kind === "train"
    ? [
        task("train", "demo"),
        task("train", "guide"),
        task("train", "solo"),
        task("train", "change", 1),
        task("train", "review", 2),
      ]
    : [
        task(kind, "demo"),
        task(kind, "guide"),
        task(kind, "solo", kind === "factory" ? 0 : 1),
        task(kind, "change", 2),
        ...(kind === "bus"
          ? [task(kind, "change", 3), task(kind, "change", 4)]
          : kind === "cave"
            ? [task(kind, "change", 3)]
            : kind === "park" || kind === "factory"
              ? [task(kind, "change", 1)]
              : []),
      ];
const competition = () => [
  task("see", "test"),
  task("flash", "test"),
  task("hear", "test"),
  task("hear", "test"),
  task("train", "test", 2),
  task("factory", "test", 1),
  task("park", "test", 1),
  task("ship", "test", 1),
  task("cave", "test", 1),
  task("bus", "test", 2),
];
const lessons = topics.slice(0, 6) as Lesson[];
export const modes: Mode[] = [...lessons, "hear", "see", "flash"];
export function independent(a: Attempt) {
  return a.correct && !a.errors && !a.help && !a.repeats && a.method;
}
export function mastered(data: CampSave, k: Mode) {
  const recent = data.history.filter((a) => a.kind === k).slice(-2);
  return (
    recent.length === 2 &&
    recent[0].key !== recent[1].key &&
    recent.every(independent)
  );
}
export function weak(data: CampSave) {
  return [...lessons].sort((a, b) => {
    function score(k: Mode) {
      const last = data.history.filter((a) => a.kind === k).slice(-3);
      return mastered(data, k)
        ? 8
        : !last.length
          ? 1
          : last.filter(independent).length;
    }
    return score(a) - score(b);
  });
}
export function route(track: Track, data: CampSave, channel?: Channel): Task[] {
  if (track === "cup" || (track === "daily" && data.day === 6))
    return competition();
  if (track === "radio") {
    if (channel)
      return Array.from({ length: 5 }, (_, i) =>
        task(channel, i === 0 ? "guide" : "solo"),
      );
    return [
      task("hear", "demo"),
      task("hear", "guide"),
      task("see"),
      task("flash"),
      task("hear"),
      task("flash", "change"),
      task("hear", "change"),
    ];
  }
  if (track !== "daily") return lesson(track);
  const d = data.day;
  const warm = [task("hear"), task(d % 2 ? "see" : "flash"), task("hear")];
  const short = (k: Lesson) => lesson(k).slice(0, 3);
  const core = [
    [...lesson("train"), task("train", "review", 2)],
    [...lesson("factory"), task("train", "review", 1)],
    [...lesson("bus"), task("factory", "review", 1)],
    [...short("cave"), task("cave", "change", 3), ...short("ship")],
    [
      ...lesson("park"),
      task("ship", "review", 1),
      task("bus", "review", 2),
      task("cave", "review", 1),
    ],
    weak(data)
      .slice(0, 3)
      .flatMap((k) => [
        task(k, "guide"),
        task(k, "review", k === "bus" ? 3 : 2),
      ]),
  ];
  return [...(d === 0 ? [task("hear", "demo")] : []), ...warm, ...core[d]];
}
export function radioLevel(data: CampSave, mode: Mode) {
  let level = 0,
    wins = 0,
    misses = 0;
  for (const a of data.history) {
    if ((mode === "hear") !== (a.kind === "hear") || !isRadio(a.kind)) continue;
    if (independent(a)) {
      misses = 0;
      if (++wins === 2) {
        level = Math.min(4, level + 1);
        wins = 0;
      }
    } else {
      wins = 0;
      if (++misses === 2) {
        level = Math.max(0, level - 1);
        misses = 0;
      }
    }
  }
  return level;
}
export const slowPace = (data: CampSave, m: Mode) =>
  data.prefs.speed === "auto"
    ? [0, 2].includes(radioLevel(data, m))
    : data.prefs.speed === "slow";
export function newWork(data: CampSave, t: Task, seed: number): Work {
  const { kind, phase, stage } = t;
  const lv = radioLevel(data, kind);
  const terms = data.prefs.terms || [2, 2, 3, 3, 4][lv];
  let q: Question;
  if (phase === "demo")
    q = kind === "hear" ? { kind, nums: [8, 5, -3] } : examples[kind as Lesson];
  else if (kind === "train" && phase === "change" && stage === 1) {
    // One new idea at a time. Show exactly one intact ten before mixing 10s and 20s.
    q = { kind, nums: [14, 3, 6, 2, 7] };
  } else if (kind === "factory" && phase === "change" && stage === 2) {
    q = { kind, nums: [28, 39, 12, 61] };
  } else {
    const known = new Set(
      data.history
        .filter((a) => a.kind === kind)
        .slice(-6)
        .map((a) => a.key),
    );
    for (let i = 0; ; i++) {
      q = generate(
        kind,
        (seed + Math.imul(i, 2654435761)) >>> 0,
        isRadio(kind) ? lv : stage,
        data.prefs.limit,
        terms,
      );
      // Add a third, separated pair before introducing two-digit numbers.
      if (kind === "train" && phase === "solo" && stage === 0) {
        const n = 1 + (((seed + i) >>> 0) % 9);
        q.nums.splice(1, 0, n);
        q.nums.push(10 - n);
      }
      if (!known.has(identity(q)) || i >= 12) break;
    }
  }
  return {
    q,
    pairs: [],
    selected: [],
    digits: "",
    direct: false,
    errors: 0,
    reason: "",
    help: phase === "guide" ? 1 : 0,
    repeats: 0,
    elapsed: 0,
    slide: 0,
    done: false,
  };
}
export function startRun(
  data: CampSave,
  list: Task[],
  seed = Math.floor(Math.random() * 0xffffffff),
): Run {
  return {
    seed,
    list,
    index: 0,
    work: newWork(data, list[0], seed),
    cards: [],
  };
}
export function setRun(data: CampSave, track: Track, run: Run): CampSave {
  return { ...data, runs: { ...data.runs, [track]: run } };
}
export function submit(
  data: CampSave,
  track: Track,
  work: Work,
  response: string,
  correct: boolean,
): CampSave {
  const run = data.runs[track]!;
  if (run.work.done) return data;
  const { q, pairs, errors, reason, help, repeats, elapsed } = work;
  const kind = q.kind;
  const method =
    q.kind === "bus" || isRadio(kind) || pairs.length === solution(q).length;
  const entry: Attempt = {
    kind,
    key: identity(q),
    correct,
    errors,
    reason,
    help,
    repeats,
    method,
    time: Date.now(),
    ms: elapsed,
  };
  const history = [...data.history, entry].slice(-500);
  const card: RecordCard = { q, response, correct, ms: elapsed, pairs };
  const earned = new Set(data.earned);
  if (independent(entry)) earned.add(channelOf(kind));
  return setRun({ ...data, history, earned: [...earned] }, track, {
    ...run,
    work: { ...work, done: true },
    cards: [...run.cards, card],
  });
}
export function advance(data: CampSave, track: Track) {
  const r = data.runs[track]!,
    index = r.index + 1;
  if (index < r.list.length)
    return setRun(data, track, {
      ...r,
      index,
      work: newWork(
        data,
        r.list[index],
        (r.seed + Math.imul(index, 2654435761)) >>> 0,
      ),
    });
  const runs = { ...data.runs };
  delete runs[track];
  const earned = new Set(data.earned);
  const final = r.list[0].phase === "test" && r.cards.length === 10;
  if (final && r.cards.every((c) => c.correct)) earned.add("cup");
  return {
    ...data,
    ...(final ? { lastTest: r.cards } : {}),
    earned: [...earned],
    runs,
    day: track === "daily" ? Math.min(6, data.day + 1) : data.day,
  };
}
