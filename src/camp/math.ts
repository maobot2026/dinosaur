import { random } from "../toys/types";

export const topics = [
  "train",
  "factory",
  "bus",
  "cave",
  "park",
  "ship",
  "radio",
  "cup",
] as const;
export type Topic = (typeof topics)[number];
export type Lesson = Exclude<Topic, "cup" | "radio">;
export type Channel = "hear" | "see" | "flash";
export type Mode = Lesson | Channel;
export const names: Record<Topic | Channel, string> = {
  train: "数字小火车",
  factory: "百位积木工厂",
  bus: "恐龙巴士",
  cave: "魔法山洞",
  park: "同尾数停车场",
  ship: "货船大作战",
  radio: "恐龙指挥中心",
  cup: "恐龙决赛运动会",
  hear: "听算",
  see: "整行视算",
  flash: "逐个视算",
};
export const skills: Record<Topic | Channel, string> = {
  train: "连加凑整",
  factory: "两位数凑整",
  bus: "不多于与不少于",
  cave: "小括号",
  park: "同尾相减",
  ship: "连减打包",
  radio: "视算与听算",
  cup: "综合模拟",
  hear: "听算",
  see: "整行视算",
  flash: "逐个视算",
};
export const busWords = {
  le: "不多于",
  ge: "不少于",
  least: "至少",
  most: "最多",
  max: "至多",
  few: "最少",
  lt: "比它少",
  gt: "比它多",
};
type Rule = keyof typeof busWords;
export type Bounds = {
  rules: [Rule, number][];
  start: number;
  task: "ride" | "select" | "more";
  object: "恐龙" | "水果" | "恐龙蛋";
};
export type Question = {
  kind: Mode;
  nums: number[];
  bus?: Bounds;
  place?: number;
  target?: number;
};
export type Pair = [number, number];
export const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
export const isRadio = (m: Mode) =>
  m === "see" || m === "flash" || m === "hear";
export const channelOf = (m: Mode): Topic =>
  isRadio(m) ? "radio" : (m as Lesson);
export const signed = (v: number, i = 1) =>
  v < 0 ? "−" + -v : (i ? "+" : "") + v;
export const expr = (ns: number[]) => ns.map(signed).join(" ");
export const inside = (ns: number[], i: number) => Math.abs(ns[i]) + ns[i + 1];
export const bracket = (ns: number[], i: number) =>
  i === 0
    ? "(" + ns[0] + signed(ns[1]) + ")" + signed(ns[2])
    : ns[0] +
      (ns[1] > 0 ? "+" : "−") +
      "(" +
      Math.abs(ns[1]) +
      signed(ns[2]) +
      ")";
export const bracketValue = (ns: number[], i: number) =>
  i === 0 ? ns[0] + ns[1] + ns[2] : ns[0] + Math.sign(ns[1]) * inside(ns, i);
export function validBus(b: Bounds, n: number) {
  return b.rules.every(([op, x]) =>
    op === "lt"
      ? n < x
      : op === "gt"
        ? n > x
        : ["le", "most", "max"].includes(op)
          ? n <= x
          : n >= x,
  );
}
export function busText(b: Bounds) {
  const unit = b.object === "恐龙" ? "只" : "个";
  const rule = b.rules
    .map(([op, n]) =>
      op === "lt" || op === "gt"
        ? `比 ${n} ${unit}${op === "gt" ? "多" : "少"}`
        : busWords[op] + " " + n + " " + unit,
    )
    .join("，");
  return b.task === "more"
    ? `已有 ${b.start} 只，要${rule}，最少再上几只？`
    : b.object + " " + rule;
}
export function options(b: Bounds) {
  const lo = Math.max(0, Math.min(9, b.rules[0][1] - 2));
  return Array.from({ length: 6 }, (_, i) => i + lo);
}
export const busSet = (b: Bounds) => options(b).filter((n) => validBus(b, n));
export function answer(q: Question) {
  if (q.bus)
    return q.bus.task === "more"
      ? q.bus.rules[0][1] - q.bus.start
      : busSet(q.bus)[0];
  return (
    q.target ?? (q.kind === "cave" ? bracketValue(q.nums, 1) : sum(q.nums))
  );
}
export function questionText(q: Question) {
  if (q.bus) return busText(q.bus);
  if (q.place !== undefined) return expr(q.nums) + " → " + q.target;
  return q.kind === "cave" ? bracket(q.nums, 1) : expr(q.nums);
}
export const identity = (q: Question) => q.kind + ":" + questionText(q);
export function available(q: Question, pairs: Pair[]) {
  const used = new Set(pairs.flat());
  return q.nums.map((_, i) => i).filter((i) => !used.has(i));
}
export function legalPair(q: Question, i: number, j: number) {
  if (i === j || q.nums[i] === undefined || q.nums[j] === undefined)
    return false;
  const a = q.nums[i],
    b = q.nums[j];
  switch (q.kind) {
    case "train":
    case "factory":
      return (a + b) % 10 === 0 && a % 10 !== 0;
    case "park":
      return a * b < 0 && a + b >= 0 && (a + b) % 10 === 0;
    case "ship":
      return a < 0 && b < 0;
    case "cave":
      return (
        Math.abs(i - j) === 1 &&
        (q.place === undefined
          ? Math.min(i, j) === 1
          : bracketValue(q.nums, Math.min(i, j)) === q.target)
      );
    default:
      return false;
  }
}
export function nextPair(q: Question, pairs: Pair[]): Pair | undefined {
  const ids = available(q, pairs);
  for (const i of ids)
    for (const j of ids) if (i < j && legalPair(q, i, j)) return [i, j];
}
export function pairResult(q: Question, [i, j]: Pair) {
  return q.kind === "cave"
    ? inside(q.nums, Math.min(i, j))
    : Math.abs(q.nums[i] + q.nums[j]);
}
export function pairTerms(q: Question, p: Pair): Pair {
  const [i, j] = p;
  if (q.kind === "cave") {
    const k = Math.min(i, j);
    return [Math.abs(q.nums[k]), q.nums[k + 1]];
  }
  const a = q.nums[i],
    b = q.nums[j];
  return q.kind === "park"
    ? [Math.max(a, b), Math.min(a, b)]
    : [Math.abs(a), Math.abs(b)];
}
export function pairExpr(q: Question, p: Pair) {
  const [a, b] = pairTerms(q, p);
  return a + signed(b);
}
export function recap(q: Question, chosen: Pair[]) {
  const pairs = chosen.slice();
  let p;
  while ((p = nextPair(q, pairs))) pairs.push(p);
  const steps = pairs.flatMap((p) => {
    const [a, b] = pairTerms(q, p);
    return [
      "campN" + a,
      (b < 0 ? "campM" : "campP") + Math.abs(b),
      "cRight",
      "campN" + pairResult(q, p),
    ];
  });
  const reduced = reducedTerms(q, pairs);
  // Signed clips stop at 99. Read the three-digit addend first.
  if (q.kind === "factory" && reduced.at(-1)! >= 100) reduced.reverse();
  return [
    "cReplay",
    ...steps,
    ...(steps.length ? ["cTotal"] : []),
    ...reduced.map((n, i) =>
      !i ? "campN" + n : (n < 0 ? "campM" : "campP") + Math.abs(n),
    ),
    "cRight",
    "campN" + answer(q),
  ];
}
export function reducedTerms(q: Question, pairs: Pair[]) {
  if (!pairs.length) return q.nums;
  const rest = available(q, pairs).map((i) => q.nums[i]);
  const joined = pairs.map((p) => pairResult(q, p));
  if (q.kind === "ship") return [...rest, -joined[0]];
  if (q.kind === "cave" && Math.min(...pairs[0]) === 1)
    return [q.nums[0], Math.sign(q.nums[1]) * joined[0]];
  return [...joined, ...rest];
}
export function solution(q: Question) {
  const all: Pair[] = [];
  let p;
  while ((p = nextPair(q, all))) all.push(p);
  return all;
}
export function explain(q: Question, chosen: Pair[] = []) {
  const b = q.bus;
  if (b) {
    if (b.task === "more")
      return [b.rules[0][1] + " − " + b.start + " = " + answer(q)];
    return [
      b.task === "ride"
        ? "可以发车的数量有 " +
          Array.from({ length: 15 }, (_, i) => i)
            .filter((n) => validBus(b, n))
            .join("、")
        : "选出 " + busSet(b).join("、"),
    ];
  }
  const pairs = chosen.slice();
  let p;
  while ((p = nextPair(q, pairs))) pairs.push(p);
  const ns = q.nums;
  if (isRadio(q.kind))
    return ns
      .slice(1)
      .map(
        (v, i) =>
          sum(ns.slice(0, i + 1)) + signed(v) + " = " + sum(ns.slice(0, i + 2)),
      );
  return [
    ...(q.place !== undefined ? [bracket(ns, q.place)] : []),
    ...(q.kind === "ship" ? [ns[0] + "−(" + -ns[1] + "+" + -ns[2] + ")"] : []),
    ...pairs.map((p) => pairExpr(q, p) + " = " + pairResult(q, p)),
    expr(reducedTerms(q, pairs)) + " = " + answer(q),
  ];
}
export function prompts(q: Question) {
  if (q.bus) {
    const b = q.bus;
    return [
      ...(b.task === "more"
        ? ["cbat" + b.start]
        : b.task === "select"
          ? [b.object === "水果" ? "cFruit" : "cEgg"]
          : []),
      ...b.rules.flatMap(([k, n], i) => [
        ...(i ? ["cAnd"] : []),
        (b.object === "恐龙" ? "cb" : "cf") + k + n,
      ]),
      b.task === "more"
        ? "cMore"
        : b.task === "select"
          ? "cGo"
          : "camp-task-bus",
    ];
  }
  const n = q.nums;
  if (q.place !== undefined)
    return [
      ...n.map((x, i) =>
        !i ? "campN" + x : (x < 0 ? "campM" : "campP") + Math.abs(x),
      ),
      "cPut",
      "campN" + q.target,
    ];
  if (q.kind === "cave")
    return [
      "campN" + n[0],
      n[1] < 0 ? "cMinus" : "cPlus",
      "cOpen",
      "campN" + Math.abs(n[1]),
      (n[2] < 0 ? "campM" : "campP") + Math.abs(n[2]),
      "cClose",
    ];
  return n.map((x, i) =>
    !i ? "campN" + x : (x < 0 ? "campM" : "campP") + Math.abs(x),
  );
}
export const examples: Record<Lesson, Question> = {
  train: { kind: "train", nums: [9, 2, 5, 1, 8] },
  factory: { kind: "factory", nums: [36, 47, 24, 53] },
  bus: {
    kind: "bus",
    nums: [],
    bus: {
      rules: [
        ["ge", 6],
        ["le", 8],
      ],
      start: 5,
      task: "ride",
      object: "恐龙",
    },
  },
  cave: { kind: "cave", nums: [24, -8, 2] },
  park: { kind: "park", nums: [67, 35, -27] },
  ship: { kind: "ship", nums: [86, -37, -23] },
};
export function generate(
  kind: Mode,
  seed: number,
  stage: number,
  limit = 20,
  terms = 2,
): Question {
  const roll = random(seed),
    pick = <T>(a: T[]) => a[roll(0, a.length - 1)];
  function shuffle(a: number[]) {
    for (let i = a.length - 1; i > 0; i--) {
      const k = roll(0, i);
      [a[k], a[i]] = [a[i], a[k]];
    }
    return a;
  }
  const q = (...nums: number[]): Question => ({ kind, nums });
  if (kind === "train") {
    const nums: number[] = [];
    const count = stage === 0 ? 2 : stage === 1 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const a = roll(1, 9);
      nums.push(a, (stage > 0 && i > 0 ? 20 : 10) - a);
    }
    nums.push(roll(1, 9) + (stage >= 2 && roll(0, 1) ? 10 : 0));
    if (stage >= 2 && roll(0, 1)) nums.push(roll(1, 9));
    return q(...shuffle(nums));
  }
  if (kind === "factory") {
    const nums: number[] = [];
    for (const n of [roll(4, 6), stage === 0 ? roll(3, 4) : 10]) {
      const t = roll(1, n - 2),
        o = roll(1, 9);
      nums.push(t * 10 + o, (n - t) * 10 - o);
    }
    return q(...shuffle(nums));
  }
  if (kind === "bus") {
    const n = roll(4, 10);
    const task =
      stage === 3 ? "more" : stage === 2 || stage === 4 ? "select" : "ride";
    const rules: Bounds["rules"] =
      stage === 0
        ? [[pick<Rule>(["le", "most", "max"]), n]]
        : stage === 1
          ? [[pick<Rule>(["ge", "least", "few"]), n]]
          : stage === 4
            ? [[pick<Rule>(["gt", "lt"]), n]]
            : stage === 3
              ? [["least", n]]
              : [
                  ["ge", n],
                  ["le", n + roll(1, 3)],
                ];
    return {
      ...q(),
      bus: {
        rules,
        start: stage === 0 ? n + 2 : n - roll(1, 3),
        task,
        object: task === "select" ? pick(["恐龙蛋", "水果"]) : "恐龙",
      },
    };
  }
  if (kind === "cave") {
    const a = roll(18, 38),
      b = roll(6, 10),
      c = roll(1, 5);
    if (stage === 3) {
      const ns = [a, -b, pick([c, -c])];
      const place = roll(0, 1);
      return { ...q(...ns), place, target: bracketValue(ns, place) };
    }
    return q(a, stage === 2 ? b : -b, stage === 0 ? c : -c);
  }
  if (kind === "park") {
    const t = roll(1, 5) * 10 + roll(1, 9);
    const whole = stage === 2 ? t : t + roll(1, 4) * 10;
    let extra = roll(12, 68);
    if (extra % 10 === t % 10) extra++;
    return stage === 2
      ? q(extra, t, roll(2, 9), -t)
      : stage === 0
        ? q(whole, extra, -t)
        : q(extra, whole, -t);
  }
  if (kind === "ship") {
    const high = roll(4, 8),
      a = roll(1, high - 2) * 10 + roll(1, 9);
    return q(roll(high + 1, 9) * 10 + roll(1, 9), -a, -(high * 10 - a));
  }
  const arr = [roll(4, Math.min(limit - 4, 19 + stage * 25))];
  while (arr.length < terms) {
    const last = sum(arr);
    const plus = last <= 3 || (last < limit - 2 && roll(0, 1));
    arr.push(
      plus
        ? roll(1, Math.min(stage >= 2 ? 24 : 9, limit - last))
        : -roll(1, Math.min(stage >= 2 ? 24 : 9, last - 1)),
    );
  }
  return q(...arr);
}
