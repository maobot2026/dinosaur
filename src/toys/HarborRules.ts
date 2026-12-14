import { random, type Board, type Round } from "./types";

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const same = (a: number[], b: number[]) => a.every((n, i) => n === b[i]);

// Solve by replaying the same legal operations offered to a child. The
// next move can be recomputed even after taking an unexpected route.
function shortest<T>(
  start: T,
  won: (state: T) => boolean,
  transitions: (state: T) => [string, T][],
) {
  const queue: [T, string[]][] = [[start, []]];
  const visited = new Set([JSON.stringify(start)]);
  for (let i = 0; i < queue.length; i++) {
    const [state, path] = queue[i];
    if (won(state)) return path;
    for (const [action, next] of transitions(state)) {
      const key = JSON.stringify(next);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push([next, path.concat(action)]);
      }
    }
  }
  return [];
}

export function balancePlay(round: Round, moves: string[]) {
  const { step, advanced, difficulty: d } = round;
  const rand = random(round.seed);
  const base =
    (advanced ? 10 + 10 * (step + d) : step === 2 ? 10 * (1 + d) : 0) +
    (step === 0 && !advanced ? rand(4, 7) : rand(6, 9));
  const gap = step === 0 && !advanced ? 10 - base : rand(11 - (base % 10), 9);
  const target = base + gap;
  const common = advanced ? rand(2, 6) : 0;
  const a = rand(1, gap - 1);
  const order =
    advanced || step === 2
      ? [a, gap - a, gap + 1, Math.max(1, gap - 2)]
      : [gap, gap + 1, Math.max(1, gap - 1)];
  const offset = rand(0, order.length - 1);
  const stones = order.slice(offset).concat(order.slice(0, offset));
  const side = step === 1 ? 1 : 0; // the lighter, buildable pan
  let removed = !advanced;
  let selected: number[] = [];
  for (const move of moves) {
    if (move === "pair") removed = true;
    else if (removed) {
      const idx = stones.findIndex((_, i) => move === "gem" + i);
      if (idx >= 0)
        selected = selected.includes(idx)
          ? selected.filter((i) => i !== idx)
          : selected.concat(idx);
    }
  }
  const current = base + sum(selected.map((i) => stones[i]));
  const extra = removed ? 0 : common;
  const left = (side === 0 ? current : target) + extra;
  const right = (side === 1 ? current : target) + extra;
  const first = stones
    .map((_, i) => i)
    .filter(
      (i) => (i + offset) % stones.length < (advanced || step === 2 ? 2 : 1),
    );
  const solution = [
    ...(advanced ? ["pair"] : []),
    ...first.map((i) => "gem" + i),
  ];
  const solved = removed && left === right;
  // Prefer a valid continuation of the child's own combination, including
  // a duplicate stone of the same value, before asking them to take one off.
  const possible = Array.from({ length: 1 << stones.length }, (_, mask) =>
    stones.map((_, i) => i).filter((i) => mask & (1 << i)),
  ).filter((set) => sum(set.map((i) => stones[i])) === gap);
  const overlap = (set: number[]) =>
    set.filter((i) => selected.includes(i)).length;
  const best = possible.reduce(
    (prev, set) => (overlap(set) > overlap(prev) ? set : prev),
    first,
  );
  const remove = selected.find((i) => !best.includes(i));
  const next = solved
    ? ""
    : !removed
      ? "pair"
      : "gem" + (remove ?? best.find((i) => !selected.includes(i)));
  const feedback =
    remove !== undefined && selected.some((i) => moves.at(-1) === "gem" + i)
      ? current > target
        ? "这一边太重啦，点水晶就能取回。"
        : "还差一点，试试换一块水晶。"
      : undefined;
  const hint = !removed
    ? `两边都有 ${common}，一起拿走看看。`
    : current > target
      ? "放多啦，点一下用过的水晶就能拿回来。"
      : remove !== undefined
        ? `先把 ${stones[remove]} 点的水晶取下来试试。`
        : `还差 ${target - current}，可以用几块水晶拼出来？`;
  return {
    guide: next,
    speech: "goal" + (target + extra),
    goal: solved
      ? "天平平衡，小恐龙出壳啦！"
      : !removed
        ? "拿走两边一样的金石"
        : "让天平一样重，孵出小恐龙",
    feedback,
    math: !removed
      ? `${base} + ${common} + ? = ${target + common}`
      : `${base} + ${solved ? gap : "?"} = ${target}`,
    hint,
    solution,
    solved,
    next,
    base,
    target,
    common,
    removed,
    side,
    left,
    right,
    stones,
    selected,
  } satisfies Board & Record<string, unknown>;
}

// Left berth is the dock. The right berth is the boat.
// Keeping crates and loose gems distinct makes regrouping a real move.
export type Load = { boxes: number; loose: number };
const pile = (count: number): Load => ({
  boxes: Math.floor(count / 10),
  loose: count % 10,
});
export const total = ({ boxes, loose }: Load) => boxes * 10 + loose;
type Cargo = { piles: Load[]; held: number; at: number };
function craneMoves({ piles, held }: Cargo): [string, Cargo][] {
  const edges: [string, Cargo][] = [];
  piles.forEach(({ boxes, loose }, i) => {
    const change = (op: string, b: number, l: number, grab = 0) => {
      if (b < 0 || l < 0 || l > 19) return;
      const copy = piles.slice();
      copy[i] = { boxes: b, loose: l };
      edges.push([op + i, { piles: copy, held: grab, at: i }]);
    };
    if (held) {
      change(
        "drop",
        boxes + Number(held === 10),
        loose + (held === 10 ? 0 : held),
      );
      return;
    }
    change("box", boxes - 1, loose, 10);
    change("five", boxes, loose - 5, 5);
    change("three", boxes, loose - 3, 3);
    change("one", boxes, loose - 1, 1);
    change("pack", boxes + 1, loose - 10);
    change("split", boxes - 1, loose + 10);
  });
  return edges;
}
function craneGuide(state: Cargo, goal: number) {
  if (state.held) {
    const to = state.at === 0 ? 1 : 0;
    const before = total(state.piles[1]) + (state.at === 1 ? state.held : 0);
    const after = total(state.piles[1]) + (to === 1 ? state.held : 0);
    // Don't suggest putting an oversized load onto the boat. It is safe
    // to put any payload back at its origin and choose a smaller amount.
    const sensible =
      before < goal
        ? before < after && after <= goal
        : before > after && after >= goal;
    return sensible && craneMoves(state).some(([key]) => key === "drop" + to)
      ? "drop" + to
      : "drop" + state.at;
  }
  const delta = goal - total(state.piles[1]);
  if (delta === 0) return "pack1";
  const from = delta > 0 ? 0 : 1;
  const { boxes, loose } = state.piles[from];
  const to = 1 - from;
  const n = Math.abs(delta);
  if (n >= 10 && boxes > 0) return "box" + from;
  if (state.piles[to].loose >= 10) return "pack" + to;
  if (loose === 0) return "split" + from;
  return (
    (n >= 5 && loose >= 5 ? "five" : n >= 3 && loose >= 3 ? "three" : "one") +
    from
  );
}
export function cranePlay(round: Round, moves: string[]) {
  const { step, advanced, difficulty: d } = round;
  const rand = random(round.seed);
  const start = advanced
    ? 10 * (2 + step + d) + rand(1, 3)
    : 10 * (step + d) + rand(6, 9);
  const count = advanced
    ? rand(5, 8) + (step ? 10 : 0)
    : step === 0
      ? 10 - (start % 10)
      : rand(11 - (start % 10), 7) + (step === 2 ? 10 : 0);
  const goal = start + (advanced ? -count : count);
  const init: Cargo = {
    piles: [pile(advanced ? 0 : 19), pile(start)],
    held: 0,
    at: advanced ? 1 : 0,
  };
  const done = ({ piles, held }: Cargo) =>
    !held && total(piles[1]) === goal && piles[1].loose < 10;
  const solution: string[] = [];
  let trace = init;
  while (!done(trace) && solution.length < 32) {
    const key = craneGuide(trace, goal);
    trace = craneMoves(trace).find(([action]) => action === key)![1];
    solution.push(key);
  }
  let cargo = init;
  let prev = init;
  for (const action of moves) {
    prev = cargo;
    cargo = craneMoves(cargo).find(([key]) => key === action)?.[1] ?? cargo;
  }
  const solved = done(cargo);
  const current = total(cargo.piles[1]);
  const next = solved ? "" : craneGuide(cargo, goal);
  const needPack = !cargo.held && current === goal && !solved;
  const prior = total(prev.piles[1]) + (prev.at === 1 ? prev.held : 0);
  const overshot =
    !!prev.held && !cargo.held && (prior - goal) * (current - goal) < 0;
  const feedback = overshot
    ? current > goal
      ? "船上装多啦，搬一点回码头。"
      : "卸多啦，搬一点回船上。"
    : !cargo.held &&
        !!prev.held &&
        Math.abs(current - goal) > Math.abs(prior - goal)
      ? "看看方向，再想想要装船还是卸货。"
      : undefined;
  const hint = cargo.held
    ? `点${next === "drop0" ? "码头" : "小船"}放下货物。`
    : next.startsWith("pack")
      ? "把十颗散装水晶合成一箱吧。"
      : next.startsWith("split")
        ? "散装水晶不够，拆开一箱就有十颗。"
        : `还要${current > goal ? "卸下" : "装上"} ${Math.abs(current - goal)} 颗，一箱有十颗哦。`;
  return {
    ...cargo,
    prev,
    start,
    guide: next,
    speech: (advanced ? "unload" : "load") + count,
    goal: solved
      ? "货物齐啦，出发！"
      : needPack
        ? "够啦！把船上的十颗水晶打包"
        : advanced
          ? `从船上卸下 ${count} 颗水晶`
          : `给船装上 ${count} 颗水晶`,
    math: `${start} ${advanced ? "−" : "+"} ${count} = ${solved ? goal : "?"}`,
    target: goal,
    feedback,
    solution,
    solved,
    hint,
    next,
    choices: craneMoves(cargo).map(([k]) => k),
  } satisfies Board & Record<string, unknown>;
}

type WaterState = { fill: number[]; single: boolean };
const pour = (
  fill: number[],
  capacity: number[],
  i: number,
  j: number,
  single: boolean,
) => {
  const amount = Math.min(
    fill[i],
    capacity[j] - fill[j],
    single ? 1 : Infinity,
  );
  const changed = fill.slice();
  changed[i] -= amount;
  changed[j] += amount;
  return { fill: changed, amount };
};
export function waterPlay(round: Round, moves: string[]) {
  const { step, advanced, difficulty: d } = round;
  const rand = random(round.seed);
  const n = advanced ? rand(4, 5 + d) : step === 0 ? 5 : rand(4, 6 + d);
  const volume = advanced ? 3 * n : step === 0 ? 8 : n + rand(4, 7);
  const capacity = advanced
    ? [volume, n * 2, n + 2]
    : step === 0
      ? [volume, n]
      : [volume, n, 3];
  const init: WaterState = {
    fill: capacity.map((_, i) => (i === 0 ? volume : 0)),
    single: false,
  };
  const goal = advanced
    ? step === 2
      ? [n, n, n]
      : step === 1
        ? [n * 2 - 2, 2, n]
        : [n, 2 * n, 0]
    : step === 0
      ? [3, n]
      : step === 1
        ? [volume - n, n - 3, 3]
        : [volume - n + 1, n - 1, 0];
  const transitions = ({ fill, single }: WaterState) => {
    const edges: [string, WaterState][] = [];
    for (let i = 0; i < fill.length; i++)
      for (let j = 0; j < fill.length; j++) {
        if (i === j) continue;
        const result = pour(fill, capacity, i, j, single);
        if (result.amount)
          edges.push([`tank${i} tank${j}`, { fill: result.fill, single }]);
      }
    if (step !== 0) edges.push(["toggle", { fill, single: !single }]);
    return edges;
  };
  const solve = (from: WaterState) =>
    shortest(from, (s) => same(goal, s.fill), transitions).flatMap((x) =>
      x.split(" "),
    );
  const solution = solve(init);
  let state = init;
  let source = -1,
    last: { i: number; j: number; amount: number; before: number } | undefined;
  for (const move of moves) {
    last = undefined;
    if (move === "toggle" && step !== 0) {
      state = { ...state, single: !state.single };
      source = -1;
      continue;
    }
    const idx = capacity.findIndex((_, i) => move === "tank" + i);
    if (idx === -1) continue;
    if (source === idx) {
      source = -1;
      continue;
    }
    if (source < 0) {
      if (state.fill[idx] > 0) source = idx;
      continue;
    }
    const { fill, amount } = pour(
      state.fill,
      capacity,
      source,
      idx,
      state.single,
    );
    if (!amount) continue;
    last = { i: source, j: idx, amount, before: state.fill[source] };
    state = { ...state, fill };
    source = -1;
  }
  const solved = same(state.fill, goal);
  const remaining = moves.length === 0 ? solution : solve(state);
  const next =
    source === -1
      ? remaining[0]
      : remaining[0] === "tank" + source
        ? remaining[1]
        : "tank" + source;
  const hint =
    source !== -1 && next === "tank" + source
      ? "再点一次出水罐，就能换一个。"
      : next === "toggle"
        ? state.single
          ? "调到一口气倒满。"
          : "调到每次一升，试着慢慢加。"
        : next
          ? `点第 ${Number(next.slice(-1)) + 1} 个罐子${source === -1 ? "出水" : "接水"}。`
          : "水面都对上啦！";
  return {
    ...state,
    capacity,
    guide: next,
    speech: "litres" + volume,
    marks: goal,
    solution,
    solved,
    hint,
    source,
    last,
    next,
    goal: solved
      ? "水位刚刚好！"
      : source !== -1
        ? "点另一个罐子接水"
        : step === 2 && advanced
          ? "让三个罐子里的水一样多"
          : "点水罐，把水分到小黄旗处",
    math: last
      ? `${last.before} − ${last.amount} = ${last.before - last.amount}`
      : `${goal.join(" + ")} = ${volume}`,
  } satisfies Board & Record<string, unknown>;
}
