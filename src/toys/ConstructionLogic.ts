import { random, type Board, type Round } from "./types";

type Span = { start: number; length: number; slot: number };
export type BridgeBoard = Board & {
  marks: number[];
  slots: number[];
  placed: Span[];
  saw: number;
  blade: number;
  limit: number;
  position: number;
  next: number;
  suggestion: string;
  scale: number;
  truck: boolean;
};

export function playBridge(r: Round, moves: string[]): BridgeBoard {
  const { advanced, step, difficulty } = r,
    rng = random(r.seed);
  const base = (advanced ? 10 * (difficulty + 1) : step * 10) + rng(6, 8);
  const gap = (advanced ? 6 : 5 + 2 * step) + rng(0, difficulty);
  const far = rng(6, 8);
  const marks = advanced
    ? [base, base + gap, base + gap + far]
    : [base, base + gap];
  const tail = rng(2, 3),
    a = rng(2, gap - 2);
  // In advanced rounds at least one solution saves a cut-off for the next span.
  const stock = advanced
    ? step === 0
      ? [gap, far, gap - 1, far - 1]
      : [gap + tail, far - tail, gap - 2, 2]
    : [a, gap - a, gap - a + 1, a - 1];
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = rng(0, i);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const slots = order.map((i) => stock[i]);
  const choose = (n: number) => "wood" + order.indexOf(n);
  const solution =
    advanced && step > 0
      ? [choose(0), "more", "cut", choose(0), choose(1)]
      : [choose(0), choose(1)];
  let position = base,
    next = marks[1],
    saw = -1,
    blade = 0,
    feedback = "";
  const placed: Span[] = [];
  function place(slot: number, n: number) {
    placed.push({ start: position, length: n, slot });
    slots[slot] -= n;
    position += n;
    next = marks.find((m) => m > position) ?? position;
    saw = -1;
  }
  let truck = false;
  for (const action of moves) {
    feedback = "";
    if (position === next) {
      if (action === "drive") truck = true;
      continue;
    }
    if (saw !== -1) {
      if (action === "back") saw = -1;
      if (/^blade[1-9]\d*$/.test(action))
        blade = Math.min(next - position, Number(action.slice(5)));
      if (action === "more") blade = Math.min(next - position, blade + 1);
      if (action === "less") blade = Math.max(1, blade - 1);
      if (action === "cut") place(saw, blade);
      continue;
    }
    if (!/^wood[0-3]$/.test(action)) continue;
    const idx = Number(action.at(-1)),
      n = slots[idx];
    if (!n) continue;
    if (n > next - position) {
      saw = idx;
      blade = Math.max(1, next - position - 1);
      feedback = "木板太长啦，锯短一点吧";
    } else place(idx, n);
  }
  const open = next - position,
    used = position - base;
  const suggestion =
    position === next
      ? "drive"
      : saw !== -1
        ? blade < open
          ? "more"
          : "cut"
        : "wood" +
          (slots.indexOf(open) >= 0
            ? slots.indexOf(open)
            : slots.some((n) => n > open)
              ? slots.findIndex((n) => n > open)
              : slots.indexOf(Math.max(...slots)));
  const goal =
    position === next
      ? "点小车，开过桥吧！"
      : saw !== -1
        ? "调好长度，把木板锯开"
        : advanced && next === marks[1]
          ? "把桥铺到中间的桥墩"
          : "挑木板，铺到对岸";
  return {
    guide: suggestion,
    speech: "length" + marks.at(-1),
    slots,
    marks,
    placed,
    position,
    next,
    blade,
    saw,
    limit: open,
    suggestion,
    goal,
    feedback,
    scale: Math.max(...stock),
    truck,
    solved: truck,
    math: open
      ? `${position} ＋ ? ＝ ${next} 米`
      : `${base} ＋ ${used} ＝ ${position} 米`,
    hint: !open
      ? "桥接好啦，点一下小车。"
      : saw !== -1
        ? `把左边调到 ${open} 米，右边的还能接着用。`
        : `到下一站还差 ${open} 米，木板太长可以锯开哦。`,
    solution: [...solution, "drive"],
  };
}

export type JumpBoard = Board & {
  islands: number[][];
  pos: number;
  power: number;
  last?: { from: number; to: number; landed: boolean };
  goalPost: number;
  start: number;
  suggested: number;
  phase: number;
};
export function playJump(r: Round, moves: string[]): JumpBoard {
  const rng = random(r.seed),
    { advanced, step, difficulty } = r;
  const start =
    (advanced ? 2 + difficulty * 2 : step) * 10 + (step === 0 ? 8 : rng(6, 9));
  const islands: number[][] = [[start]];
  let goalPost = start;
  const solution: string[] = [];
  const hops = advanced ? (step === 2 ? 3 : 2) : 1;
  let previousPower = 1;
  for (let i = 1; i <= hops; i++) {
    const d =
      step === 0 ? 5 : rng(advanced ? 5 : 4, 6 + Math.min(1, difficulty));
    goalPost += d;
    islands.push(
      advanced && step > 0 && i === 1 ? [goalPost, goalPost + 2] : [goalPost],
    );
    if (d !== previousPower) solution.push("power" + d);
    previousPower = d;
    solution.push("jump");
  }
  let pos = start,
    power = 1,
    phase = 0,
    feedback = "",
    mistake = false;
  let last: JumpBoard["last"];
  for (const action of moves) {
    if (pos === goalPost) break;
    feedback = "";
    mistake = false;
    if (/^power[1-9]$/.test(action)) power = Number(action.at(-1));
    if (action !== "jump") continue;
    const to = pos + power,
      options = islands[phase + 1],
      landed = options.includes(to);
    last = { from: pos, to, landed };
    if (landed) {
      pos = to;
      phase++;
    } else {
      mistake = true;
      const near = options.reduce((a, b) =>
        Math.abs(a - to) <= Math.abs(b - to) ? a : b,
      );
      feedback = to > near ? "跳远了，少用一点力" : "差一点，再加点力";
    }
  }
  const solved = pos === goalPost;
  const options = solved ? [pos] : islands[phase + 1];
  const target = options[0];
  const suggested = target - pos;
  return {
    islands,
    phase,
    pos,
    power,
    last,
    guide: power === suggested ? "jump" : "power" + suggested,
    speech: "island" + goalPost,
    goalPost,
    start,
    suggested,
    feedback,
    mistake,
    solved,
    solution,
    goal: solved
      ? "接到恐龙蛋啦！"
      : phase === hops - 1
        ? "选好弹力，跳到蛋宝宝身边"
        : "先跳到前面的小岛上",
    math:
      solved || mistake
        ? `${last!.from} ＋ ${last!.to - last!.from} ＝ ${last!.to}`
        : `${pos} ＋ ? ＝ ${options.join(" 或 ")}`,
    hint: solved
      ? "到啦！"
      : `从 ${pos} 到 ${target}，用 ${suggested} 格力气试试。`,
  };
}

export type DigBoard = Board & {
  cols: number;
  rows: number;
  cells: number[];
  open: number[];
  adjacent: number[];
  fossils: number[];
  energy: number;
  initial: number;
  position: number;
  previous: number;
  suggestion: number;
  blocked: number;
};
export const neighbors = (i: number, cols: number, count: number) =>
  [i - cols, i + cols, i - 1, i + 1].filter(
    (j) =>
      j >= 0 &&
      j < count &&
      (Math.abs(i - j) === cols ||
        Math.floor(i / cols) === Math.floor(j / cols)),
  );

// A connected tunnel allows digging from any of its exposed faces. Find the
// cheapest extension from that entire tunnel, not just the latest square.
function cheapest(
  cells: number[],
  cols: number,
  open: number[],
  target: number,
) {
  const dist = cells.map((_, i) => (open.includes(i) ? 0 : Infinity));
  const prev: number[] = [],
    done = new Set<number>();
  while (!done.has(target)) {
    let best = -1;
    for (let i = 0; i < cells.length; i++) {
      if (!done.has(i) && dist[i] < (best < 0 ? Infinity : dist[best]))
        best = i;
    }
    if (best < 0) throw new Error("Unreachable fossil");
    done.add(best);
    for (const j of neighbors(best, cols, cells.length)) {
      if (cells[j] === 0) continue;
      const candidate = dist[best] + Math.max(cells[j], 0);
      if (candidate < dist[j]) {
        dist[j] = candidate;
        prev[j] = best;
      }
    }
  }
  const path = [];
  while (prev[target] !== undefined) {
    path.unshift(target);
    target = prev[target];
  }
  return path;
}
export function playDig(r: Round, moves: string[]): DigBoard {
  const { advanced, step, difficulty } = r,
    rng = random(r.seed),
    cols = advanced || step > 0 ? 5 : 4,
    rows = (advanced && step > 0) || step === 2 ? 4 : 3,
    count = rows * cols;
  const first = cols - 1,
    last = count - 1;
  const cells = Array.from({ length: count }, () =>
    rng(1, 2 + difficulty + step),
  );
  // Keep the top, left and bottom sides open, and the battery reachable.
  cells[0] = 0;
  if (step > 0) cells[cols + rng(2, cols - 2)] = 0;
  if (advanced && step === 2) cells[2 * cols + rng(1, cols - 2)] = 0;
  const battery = cols + 1;
  if (advanced) cells[battery] = -5;
  const fossils = advanced ? [first, last] : [last];
  const destinations = advanced ? [battery, first, last] : [last];
  const plan = [0];
  for (const dest of destinations)
    plan.push(...cheapest(cells, cols, plan, dest));
  const costs = plan
    .map((i) => cells[i])
    .reduce<number[]>((s, n) => [...s, (s.at(-1) ?? 0) + n], []);
  const initial = Math.max(...costs) + (2 - difficulty) + (step === 0 ? 1 : 0);
  const open = [0];
  let energy = initial,
    previous = initial,
    blocked = -1,
    delta = 0;
  for (const action of moves) {
    if (!/^dig\d+$/.test(action) || fossils.every((i) => open.includes(i)))
      continue;
    const i = Number(action.slice(3));
    if (
      !cells[i] ||
      open.includes(i) ||
      !neighbors(i, cols, count).some((j) => open.includes(j))
    )
      continue;
    blocked = -1;
    if (cells[i] > energy) {
      blocked = i;
      continue;
    }
    open.push(i);
    previous = energy;
    delta = cells[i];
    energy -= delta;
  }
  const adjacent = cells.flatMap((n, i) =>
    n &&
    !open.includes(i) &&
    neighbors(i, cols, count).some((j) => open.includes(j))
      ? [i]
      : [],
  );
  const solved = fossils.every((i) => open.includes(i));
  // Look beyond the next square so the guide never leads into a dead end.
  const remaining = open.slice();
  for (const dest of destinations) {
    if (!remaining.includes(dest))
      remaining.push(...cheapest(cells, cols, remaining, dest));
  }
  let budget = energy;
  const trapped =
    !solved &&
    remaining.slice(open.length).some((i) => (budget -= cells[i]) < 0);
  const suggestion = solved || trapped ? -1 : remaining[open.length];
  return {
    guide: suggestion === -1 ? undefined : "dig" + suggestion,
    speech: "battery" + initial,
    cols,
    rows,
    cells,
    open,
    adjacent,
    fossils,
    energy,
    initial,
    position: open.at(-1)!,
    previous,
    suggestion,
    blocked,
    solved,
    solution: plan.slice(1).map((i) => "dig" + i),
    goal: solved
      ? "找到化石啦！"
      : advanced
        ? "挖出两块化石，电池能充电"
        : "点亮着的泥块，挖到化石",
    math:
      open.length > 1
        ? `${previous} ${delta < 0 ? "＋" : "−"} ${Math.abs(delta)} ＝ ${energy} 点电`
        : `电量 ${energy} · 数字表示耗电`,
    feedback: trapped
      ? "电量不够，撤回一步换条路吧"
      : blocked !== -1
        ? "挖不动这块，换块省电的试试。"
        : "",
    mistake: blocked !== -1,
    hint: trapped
      ? "电量不够，点撤回，再选耗电少的路。"
      : cells[suggestion] < 0
        ? "挖到电池就能再充五点电。"
        : "可以从挖过的路旁边接着挖，试试发光的那一格。",
  };
}
