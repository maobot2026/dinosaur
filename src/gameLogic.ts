import { zoneOf } from "./catalog";

export const skills = {
  rail: "路线巧算",
  bridge: "数的分解",
  add: "百以内加法",
  sub: "百以内减法",
  missing: "逆向填空",
  chain: "两步应用",
  reverse: "逆向两步",
  share: "平均分",
};
export type Skill = keyof typeof skills;
export type Result = "solo" | "retry" | "hint" | "demo";
export type Entry = {
  skill: Skill;
  result: Result;
  time: number;
  key: string;
  extra: boolean;
  level: number;
};
export type Puzzle = {
  skill: Skill;
  key: string;
  start: number;
  target: number;
  answer: number;
  cards: number[];
  parts: number[];
  equation: string;
  story: string;
  hints: string[];
};
export type Pick = { ids: number[]; digits: string };
export const blank = (): Pick => ({ ids: [], digits: "" });
export const sign = (n: number) => (n < 0 ? "−" + -n : "+" + n);
export const inRange = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100;
const int = (lo: number, hi: number) =>
  lo + Math.floor(Math.random() * (hi - lo + 1));
const shuffle = (xs: number[]) => {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = int(0, i);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
};

// Each index is one physical tile. Equal-length planks can be used together.
export function pathOf(q: Puzzle, ids: number[]) {
  const path = [q.start];
  for (const id of ids) path.push(path[path.length - 1] + q.cards[id]);
  return path;
}
export function check(q: Puzzle, pick: Pick) {
  if (!q.cards.length)
    return /^\d{1,3}$/.test(pick.digits) && Number(pick.digits) === q.answer;
  if (pick.ids.length !== 2 || new Set(pick.ids).size !== 2) return false;
  const path = pathOf(q, pick.ids);
  return path.every(inRange) && path[2] === q.target;
}
export function routeKey(q: Puzzle, ids: number[]) {
  return ids
    .map((i) => q.cards[i])
    .sort((a, b) => a - b)
    .join(",");
}
export function solutions(q: Puzzle) {
  const pairs = new Map<string, number[]>();
  q.cards.forEach((_, i) =>
    q.cards.forEach((_, j) => {
      if (check(q, { ids: [i, j], digits: "" }))
        pairs.set(routeKey(q, [i, j]), [i, j]);
    }),
  );
  return [...pairs.values()];
}

const lessons: Skill[][] = [
  ["rail", "rail", "add"],
  ["rail", "rail", "sub"],
  ["rail", "add", "rail"],
  ["rail", "rail", "missing"],
  ["bridge", "bridge", "sub"],
  ["bridge", "add", "bridge"],
  ["bridge", "bridge", "missing"],
  ["bridge", "missing", "bridge"],
  ["add", "sub", "missing"],
  ["sub", "missing", "missing"],
  ["missing", "add", "chain"],
  ["missing", "chain", "reverse"],
  ["add", "sub", "chain"],
  ["sub", "missing", "chain"],
  ["chain", "chain", "missing"],
  ["chain", "missing", "reverse"],
  ["missing", "chain", "reverse"],
  ["sub", "reverse", "chain"],
  ["missing", "chain", "reverse"],
  ["chain", "reverse", "reverse"],
];
export function nextSkill(
  level: number,
  step: number,
  history: Entry[],
): Skill {
  if (level === 20) return "share";
  const planned = lessons[level][step];
  // Revisit a weak skill after at least two other puzzles. Keep the core mechanic.
  if (step !== 1 || history.length < 3) return planned;
  const seen = new Set<Skill>();
  for (let i = history.length - 1; i >= 0; i--) {
    const { skill, result } = history[i];
    if (seen.has(skill)) continue;
    seen.add(skill);
    if (result === "solo" || i > history.length - 3 || skill === "share")
      continue;
    if (skill === "rail" || skill === "bridge") {
      if (planned === skill) return skill;
    } else if (!["rail", "bridge"].includes(planned)) return skill;
  }
  return planned;
}
export function rank(history: Entry[], skill: Skill, level: number) {
  const last = history.filter((e) => e.skill === skill).slice(-5);
  if (last.length >= 2 && last.slice(-2).every((e) => e.result !== "solo"))
    return 0;
  if (last.length === 5 && last.filter((e) => e.result === "solo").length >= 4)
    return 2;
  if (history.length < 6)
    return history.filter((e) => e.result !== "solo").length >= 2 ? 0 : 1;
  return level % 4 >= 2 &&
    last.length >= 3 &&
    last.every((e) => e.result === "solo")
    ? 2
    : 1;
}

function route(
  skill: "rail" | "bridge",
  level: number,
  step: number,
  d: number,
  intro: boolean,
): Puzzle {
  const rail = skill === "rail";
  const back = rail && (level === 1 || (level >= 2 && step === 1));
  const dist =
    d === 0
      ? int(1, 2) * 10 + int(1, 5)
      : int(2, d === 1 ? 4 : 6) * 10 + int(2, 9);
  const base = int(10, Math.min(88 - dist, d === 0 ? 30 : 62));
  let start = back ? base + dist : base,
    target = back ? base : base + dist;
  if (intro && level === 0) {
    start = 38;
    target = 65;
  }
  if (intro && level === 4) {
    start = 46;
    target = 72;
  }
  const gap = target - start;
  const a = Math.trunc(gap / 10) * 10;
  const b = rail
    ? d === 0
      ? Math.sign(gap) * 6
      : a + Math.sign(gap) * 10
    : Math.floor(gap / 2);
  const cards = shuffle([a, gap - a, b, gap - b]);
  if (d === 2) cards.push(rail ? -Math.sign(gap) * int(11, 18) : int(3, 9));
  if (d === 2) shuffle(cards);
  const story = rail
    ? `从 ${start} 站到 ${target} 站，选两张车票。`
    : `桥长 ${target} 米，已铺 ${start} 米。再拼两块木板。`;
  return {
    skill,
    key: skill + start + ":" + target,
    start,
    target,
    cards,
    answer: gap,
    parts: [a, gap - a],
    story,
    equation: `${start} □ □ = ${target}`,
    hints: [
      rail
        ? back
          ? "要往回走。哪张车票能让你倒车？"
          : "先想一想，要往前走多少格？"
        : "用桥的总长度，减去铺好的长度。",
      `先试试 ${Math.abs(a)} ${rail ? "格" : "米"}，看看离终点还有多远。`,
      `${start} ${sign(a)} = ${start + a}，从 ${start + a} 到 ${target} 怎么走？`,
      `${start} ${sign(a)} ${sign(gap - a)} = ${target}`,
    ],
  };
}

function storyFor(
  zone: number,
  s: Skill,
  a: number,
  b: number,
  c: number,
  end: number,
  initial: boolean,
) {
  const [item, unit, gain, loss] = [
    ["车上", "箱", "装上", "卸下"],
    ["工地", "根木头", "运来", "用掉"],
    ["孵化器", "点能量", "充入", "用掉"],
    ["船上", "颗水晶", "装上", "卸下"],
    ["石门", "点能量", "注入", "用掉"],
    ["宝箱", "颗水晶", "装入", "取出"],
  ][zone];
  if (s === "missing" && initial)
    return `${item}原有多少${unit}？${loss} ${b}，还剩 ${end}。`;
  if (s === "missing")
    return `${item}有 ${a} ${unit}，要${gain}多少才能达到 ${end}？`;
  if (s === "reverse")
    return `${item}有 ${a} ${unit}，${gain}一些，${loss} ${c}，剩 ${end}。${gain}了多少？`;
  if (s === "chain")
    return `${item}有 ${a} ${unit}，${gain} ${b}，再${loss} ${c}，剩多少？`;
  if (s === "sub") return `${item}有 ${a} ${unit}，${loss} ${b}，还剩多少？`;
  return `${item}有 ${a} ${unit}，又${gain} ${b}，一共多少？`;
}

function arithmetic(
  skill: Exclude<Skill, "rail" | "bridge">,
  zone: number,
  d: number,
): Puzzle {
  if (skill === "share") {
    const count = int(2, d === 2 ? 8 : 5),
      answer = int(2, d === 0 ? 5 : 9),
      n = count * answer;
    return {
      skill,
      key: `share${n}:${count}`,
      start: n,
      target: count,
      parts: [count],
      cards: [],
      answer,
      equation: `${n} ÷ ${count} = □`,
      story: `${n} 颗水晶，平均放进 ${count} 个宝箱，每箱几颗？`,
      hints: [
        "每个宝箱先放一颗，轮流放。",
        `每一轮用掉 ${count} 颗。`,
        `试着从 ${n} 开始，每次减 ${count}，能减几次？`,
        `${n} ÷ ${count} = ${answer}`,
      ],
    };
  }
  // Generate from a legal forward path, then hide exactly one of its values.
  let small = int(11, d === 0 ? 32 : 58),
    plus = int(d === 0 ? 3 : 12, Math.min(98 - small, d === 0 ? 16 : 38));
  if (d === 0) {
    small = Math.floor(small / 10) * 10 + int(1, 4);
    plus = int(3, 5);
  } else if (d === 2) {
    plus = Math.floor(plus / 10) * 10 + int(6, 9);
    small = Math.floor(small / 10) * 10 + int(5, 9);
    if (small + plus > 100) small -= 10;
  }
  const initial = skill === "missing" && d !== 0 && int(0, 1) === 1;
  const subtract = skill === "sub" || initial;
  const two = skill === "chain" || skill === "reverse";
  const a = subtract ? small + plus : small,
    b = plus,
    c = two ? int(3, Math.min(small + plus - 2, d === 0 ? 9 : 34)) : 0;
  const mid = a + (subtract ? -b : b),
    end = mid - c;
  const missing = skill === "missing" || skill === "reverse";
  const answer = initial ? a : missing ? b : end;
  const equation = `${initial ? "□" : a} ${subtract ? "−" : "+"} ${missing && !initial ? "□" : b}${two ? " − " + c : ""} = ${missing ? end : "□"}`;
  const tens = Math.round(b / 10) * 10;
  const chunk = tens === 0 ? 1 : tens;
  const delta = subtract ? -chunk : chunk,
    rest = (subtract ? -b : b) - delta;
  const hints = initial
    ? ["想想拿走之前有多少。", "试试把拿走的放回去。", `${end} + ${b} = □`]
    : missing
      ? [
          two
            ? "倒着想，先把最后用掉的补回来。"
            : "从小数走到大数，要多走几步？",
          two ? `先算 ${end} + ${c}。` : `用总数 ${end} 减去开始的 ${a}。`,
          two
            ? `${end} + ${c} = ${mid}，再算 ${mid} − ${a}。`
            : `从 ${end} 往回走 ${a} 格，会到几？`,
        ]
      : two
        ? [
            "把事情按顺序分成两步。",
            `先算 ${a} + ${b}。`,
            `先得到 ${mid}，再减去 ${c}。`,
          ]
        : [
            d === 0
              ? "先试着走一格，再接着数。"
              : `想一想，${b} 离哪个整十数近？`,
            `可以先算 ${a} ${sign(delta)}。`,
            rest
              ? `${a} ${sign(delta)} = ${a + delta}，再算 ${sign(rest)}。`
              : `把 ${a} 的十位和个位分开算。`,
          ];
  hints.push(equation.replace("□", String(answer)));
  return {
    skill,
    key: skill + equation,
    story: storyFor(zone, skill, a, b, c, end, initial),
    start: initial ? end : a,
    target: missing ? end : 0,
    parts: initial
      ? [b]
      : skill === "reverse"
        ? [c, -a]
        : skill === "missing"
          ? [end, -a]
          : two
            ? [b, -c]
            : [delta, rest],
    answer,
    cards: [],
    equation,
    hints,
  };
}

export function generate(
  level: number,
  step: number,
  history: Entry[],
  custom?: Skill,
): Puzzle {
  const skill = custom ?? nextSkill(level, step, history);
  const d = rank(history, skill, level);
  const recent = new Set(history.slice(-18).map((e) => e.key));
  for (let i = 0; ; i++) {
    const intro =
      step === 0 && !history.some((e) => e.level === level) && i === 0;
    const q =
      skill === "rail" || skill === "bridge"
        ? route(skill, level, step, d, intro)
        : arithmetic(skill, zoneOf(level), d);
    if (
      !recent.has(q.key) ||
      (i > 80 && !history.slice(-2).some((e) => e.key === q.key))
    )
      return q;
  }
}

// In a second-route challenge, demonstrate a genuinely different pair.
export function alternate(q: Puzzle, first: number[]): Puzzle {
  const ids = solutions(q).find(
    (pair) => routeKey(q, pair) !== routeKey(q, first),
  );
  if (!ids) return q;
  const parts = ids.map((i) => q.cards[i]);
  const [a, b] = parts;
  return {
    ...q,
    parts,
    hints: [
      "把刚才那两张放在一边，试试新的组合。",
      "第一步可以试试 " + sign(a) + "。",
      q.start + " " + sign(a) + " = " + (q.start + a) + "，还差多少？",
      q.start + " " + sign(a) + " " + sign(b) + " = " + q.target,
    ],
  };
}

// The harbor and the ruins have two working controls. The first one supplies
// an intermediate value, persisted on the same puzzle, without a second score.
export function lockPuzzle(q: Puzzle, unlocked: boolean): Puzzle {
  if (q.skill !== "chain" && q.skill !== "reverse") return q;
  const reverse = q.skill === "reverse";
  const start = reverse ? q.target : q.start;
  const [a, b] = q.parts;
  const mid = start + a;
  const from = unlocked ? mid : start,
    delta = unlocked ? b : a;
  const answer = from + delta;
  const eq = from + " " + sign(delta) + " = □";
  const tens = Math.trunc(delta / 10) * 10;
  const chunk = tens || Math.sign(delta);
  const rest = delta - chunk;
  const stage = unlocked ? "第二步，" : "第一步，";
  const prompt = unlocked
    ? reverse
      ? "再减去原来的，求加进来的。"
      : "再减去用掉的。"
    : reverse
      ? "倒着想，补回最后拿走的。"
      : "把前两份合起来。";
  return {
    ...q,
    start: from,
    target: 0,
    equation: eq,
    answer,
    parts: [chunk, rest],
    story: stage + prompt,
    hints: [
      prompt,
      "先算 " + from + " " + sign(chunk) + "。",
      from +
        " " +
        sign(chunk) +
        " = " +
        (from + chunk) +
        (rest ? "，再算 " + sign(rest) + "。" : "。"),
      eq.replace("□", String(answer)),
    ],
  };
}
