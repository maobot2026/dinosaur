import { random, type Board, type Round } from "./types";

const signed = (n: number) => (n < 0 ? "−" + -n : "+" + n);

function shuffle<T>(items: T[], roll: ReturnType<typeof random>) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = roll(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// Light enters from the left and travels on a 7 × 5 grid. A slash and a
// backslash reflect the four compass directions differently.
const pivots = [
  [1, 2],
  [1, 0],
  [1, 4],
  [5, 0],
  [5, 4],
  [5, 2],
];
const deltas = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
type Mirror = {
  x: number;
  y: number;
  tilt: number;
  fixed: boolean;
  turns: number;
};
type Crystal = { x: number; y: number; power: number };
export function traceRay(
  mirrors: Mirror[],
  crystals: Crystal[],
  start: number,
) {
  let x = 0,
    y = 2,
    d = 0;
  const path = [[x, y]];
  const visited = new Set<number>();
  const hits: number[] = [];
  const powers = [start];
  const lit: number[] = [];
  while (x !== 6 || y !== 2) {
    const state = (y * 7 + x) * 4 + d;
    if (visited.has(state)) break;
    visited.add(state);
    x += deltas[d][0];
    y += deltas[d][1];
    if (x < 0 || x > 6 || y < 0 || y > 4) {
      path.push([x - deltas[d][0] * 0.52, y - deltas[d][1] * 0.52]);
      break;
    }
    path.push([x, y]);
    const i = mirrors.findIndex((m) => m.x === x && m.y === y);
    if (i !== -1) {
      hits.push(i);
      d = mirrors[i].tilt ? d ^ 1 : 3 - d;
    }
    const k = crystals.findIndex((c) => c.x === x && c.y === y);
    if (k !== -1) {
      powers.push(crystals[k].power);
      lit.push(k);
    }
  }
  return {
    path,
    hits,
    powers,
    lit,
    reached: x === 6 && y === 2,
    energy: powers.reduce((a, b) => a + b, 0),
  };
}

export function lightGame(
  { seed, advanced, step, difficulty }: Round,
  moves: string[],
) {
  const roll = random(seed);
  const high = advanced || step > 0;
  const start = roll(6, 9) + (high ? 10 * (difficulty + step) : 0);
  const first = roll(3, 8);
  const second = first + roll(1, 4);
  const row = roll(0, 1);
  const plusMinus = high && step > 0;
  const crystals: Crystal[] = [0, 4].map((y, i) => ({
    x: 3,
    y,
    power: i === row ? first : second,
  }));
  if (advanced) {
    // Two possible paths. Each path has its own gain and loss.
    for (const i of [0, 1]) {
      crystals.push({ x: 1, y: i === 0 ? 1 : 3, power: -roll(2, 4) });
    }
    if (step === 2) {
      for (const i of [0, 1])
        crystals.push({
          x: 5,
          y: i === 0 ? 1 : 3,
          power: i === row ? roll(1, 4) : roll(2, 6),
        });
    }
  } else if (plusMinus) {
    // Sometimes the goal needs subtraction. Keep both routes valid for exploration.
    crystals[roll(0, 1)].power = -roll(2, 6);
  }
  const wanted = [row, 0, 1, 1, 0, 1 - row];
  const route = [0, 1 + row, 3 + row, 5];
  const initial = pivots.map(([x, y], i) => {
    const fixed =
      i !== 0 &&
      i !== 5 &&
      (!high || (!advanced && step === 1) || (step !== 2 && x === 5));
    const wrong = i === 0 || (!fixed && (advanced || i === 5 || !!roll(0, 1)));
    return { x, y, fixed, tilt: wanted[i] ^ Number(wrong), turns: 0 };
  });
  const solution = route
    .filter((i) => initial[i].tilt !== wanted[i])
    .map((i) => "mirror" + i);
  const target = traceRay(
    initial.map((m, i) => ({ ...m, tilt: wanted[i] })),
    crystals,
    start,
  ).energy;
  const mirrors = initial.map((m, i) => {
    const turns = m.fixed ? 0 : moves.filter((s) => s === "mirror" + i).length;
    return { ...m, turns, tilt: (m.tilt + turns) % 2 };
  });
  const ray = traceRay(mirrors, crystals, start);
  const solved = ray.reached && ray.energy === target;
  const next = route.find((i) => mirrors[i].tilt !== wanted[i]);
  const wrong = ray.reached && !solved;
  const badArrival =
    wrong &&
    moves.length > 0 &&
    ray.hits.some((i) => "mirror" + i === moves.at(-1));
  const expr = ray.powers.map((p, i) => (i ? signed(p) : String(p))).join(" ");
  return {
    guide: next === undefined ? undefined : "mirror" + next,
    speech: "goal" + target,
    goal: solved ? "光芒点亮了石门！" : `转动圆镜，给石门送去 ${target} 点能量`,
    math:
      ray.powers.length === 1
        ? `${start} → ? → ${target}`
        : expr + " = " + ray.energy,
    hint:
      next === 0
        ? `先试试${row ? "下" : "上"}面的水晶。`
        : "转动发光的圆镜，让光拐向石门。",
    solved,
    solution,
    mirrors,
    crystals,
    ray,
    target,
    start,
    next,
    feedback: wrong
      ? `光到了！能量还${ray.energy > target ? "多" : "差"} ${Math.abs(ray.energy - target)} 点。`
      : undefined,
    mistake: badArrival,
  } satisfies Board & Record<string, unknown>;
}
export type LightBoard = ReturnType<typeof lightGame>;

function fruitValues(round: Round) {
  const { seed, advanced, step, difficulty } = round;
  const roll = random(seed);
  const target =
    advanced && (step === 0 || step === 2 || difficulty === 2) ? 20 : 10;
  const needed = advanced && step !== 0 ? 3 : 2;
  const groups = needed === 3 ? 2 : step === 0 ? 2 : step === 1 ? 3 : 4;
  const cards: { value: number; kind: number; set: number }[] = [];
  for (let i = 0; i < groups; i++) {
    const a = roll(1, Math.floor(target / 2) - 1);
    const b = needed === 3 ? roll(1, Math.floor((target - a) / 2)) : 0;
    for (const n of needed === 3 ? [a, b, target - a - b] : [a, target - a]) {
      cards.push({ value: n, kind: roll(0, 3), set: i });
    }
  }
  shuffle(cards, roll);
  const solution: string[] = [];
  for (let i = 0; i < groups; i++) {
    cards.forEach((c, j) => {
      if (c.set === i) solution.push("leaf" + j);
    });
  }
  return { cards, needed, target, solution };
}

export function fruitGame(round: Round, moves: string[]) {
  const { cards, needed, target, solution } = fruitValues(round);
  const eaten: number[] = [];
  const seen = new Set<number>();
  let selected: number[] = [],
    lastMeal: number[] = [],
    reveal = false,
    miss = false,
    total = 0;
  for (const move of moves) {
    if (move === "look") {
      reveal = !reveal;
      continue;
    }
    const i = cards.findIndex((_, j) => move === "leaf" + j);
    if (i === -1 || eaten.includes(i)) continue;
    if (miss) {
      selected = [];
      miss = false;
    }
    lastMeal = [];
    selected = selected.includes(i)
      ? selected.filter((id) => id !== i)
      : [...selected, i];
    seen.add(i);
    total = selected.reduce((sum, j) => sum + cards[j].value, 0);
    if (selected.length === needed) {
      if (total === target) {
        eaten.push(...selected);
        lastMeal = selected;
        selected = [];
      } else miss = true;
    }
  }
  const solved = eaten.length === cards.length;
  const active = miss ? [] : selected;
  function choose(
    ids: number[],
    count: number,
    left: number,
  ): number[] | undefined {
    if (count === 0) return left === 0 ? [] : undefined;
    for (const [k, i] of ids.entries()) {
      const tail = choose(ids.slice(k + 1), count - 1, left - cards[i].value);
      if (tail) return [i, ...tail];
    }
  }
  const available = cards
    .map((_, i) => i)
    .filter((i) => !eaten.includes(i) && !active.includes(i));
  const remaining = target - (miss || !active.length ? 0 : total);
  const match = choose(available, needed - active.length, remaining);
  const next = match?.[0] ?? active.at(-1);
  const show = selected.length ? selected : lastMeal;
  const terms = [
    ...show.map((i) => cards[i].value),
    ...Array(needed - show.length).fill("?"),
  ];
  return {
    guide: next === undefined ? undefined : "leaf" + next,
    speech: (needed === 2 ? "pair" : "three") + target,
    cards,
    needed,
    target,
    solution,
    eaten,
    selected,
    seen,
    reveal,
    miss,
    lastMeal,
    next,
    hidden: round.step > 0 || round.advanced,
    solved,
    goal: solved
      ? "小恐龙吃饱啦！"
      : round.step === 0 && !round.advanced
        ? "选两组水果，凑齐 10 个"
        : `翻开 ${needed} 片叶子，凑齐 ${target} 个水果`,
    math: terms.join(" + ") + " = " + (miss ? total : target),
    hint: !match
      ? "再点发光的叶子，换一个水果试试。"
      : active.length
        ? `还要凑 ${remaining} 个，看看发光的树叶。`
        : "点一片树叶，再找能凑成一组的伙伴。",
    feedback: miss
      ? `${total > target ? "多了" : "还差"} ${Math.abs(target - total)} 个，再翻一组吧。`
      : undefined,
    mistake: miss && moves.at(-1) !== "look",
  } satisfies Board & Record<string, unknown>;
}
export type FruitBoard = ReturnType<typeof fruitGame>;

export function timeGame(
  { seed, advanced, step, difficulty }: Round,
  moves: string[],
) {
  const roll = random(seed);
  const gain = roll(3, 7),
    loss = roll(2, 6);
  const start = roll(7, 9) + 10 * (advanced ? 1 + difficulty + step : step);
  const actions = advanced
    ? [start, gain, -loss]
    : [start, step === 1 ? -loss : gain];
  if (advanced && roll(0, 1))
    [actions[1], actions[2]] = [actions[2], actions[1]];
  const end = actions.reduce((a, b) => a + b, 0);
  const missing = advanced ? [1, 2, 0][step] : 1;
  const answer = actions[missing];
  const candidates = shuffle(
    [answer, answer + 1, missing !== 0 ? -answer : answer - 2],
    roll,
  );
  const solution = [
    "frame" + missing,
    "event" + candidates.indexOf(answer),
    "replay",
  ];
  let frame = missing === 0 ? actions.length : 0,
    pick = -1,
    replay = false;
  for (const move of moves) {
    if (move.startsWith("frame")) {
      const i = Number(move.slice(5));
      if (Number.isInteger(i) && i >= 0 && i <= actions.length) frame = i;
      replay = false;
    }
    if (
      move.startsWith("event") &&
      frame === missing &&
      candidates[Number(move.slice(5))] !== undefined
    ) {
      pick = Number(move.slice(5));
      replay = false;
    }
    if (move === "replay" && pick >= 0) {
      frame = actions.length;
      replay = true;
    }
  }
  const guessed = candidates[pick];
  const known = actions.map((a, i) => (i === missing ? guessed : a));
  const outcome = known.reduce<number | undefined>(
    (n, v) => (n === undefined || v === undefined ? undefined : n + v),
    0,
  );
  const solved = replay && outcome === end;
  const miss = replay && !solved;
  const symbol = known
    .map((v, i) => (v === undefined ? "?" : i === 0 ? String(v) : signed(v)))
    .join(" ");
  const story = known
    .map((v, i) => (v === undefined ? "?" : i === 0 ? String(v) : signed(v)))
    .join(" → ");
  return {
    frame,
    solution,
    known,
    candidates,
    missing,
    pick,
    end,
    miss,
    outcome,
    solved,
    replay,
    guide:
      frame !== missing
        ? solution[0]
        : guessed !== answer
          ? solution[1]
          : "replay",
    speech: "leftOver" + end,
    goal: solved
      ? "故事拼好啦！"
      : miss
        ? "再点一次问号，换个线索"
        : pick >= 0
          ? "按播放，看看对不对"
          : frame === missing
            ? "挑一条线索，补回故事"
            : "点问号，找回丢失的故事",
    math: replay ? symbol + (miss ? " ≠ " : " = ") + end : story + " → " + end,
    hint:
      missing === 0
        ? "倒着想，把送走的加回来，把收到的减去。"
        : advanced
          ? missing === 1
            ? actions[2] < 0
              ? "把最后送走的加回来，再跟早上的比一比。"
              : "从最后减掉收到的，再跟早上的比一比。"
            : actions[1] < 0
              ? "先减去送出去的，再跟最后比一比。"
              : "先加上收到的，再跟最后比一比。"
          : answer > 0
            ? "篮子里多了水果，找找收到的那一幕。"
            : "小恐龙送出了水果，看看少了多少。",
    feedback: miss ? `回放后有 ${outcome} 个，要有 ${end} 个才对。` : undefined,
    mistake: miss,
  } satisfies Board & Record<string, unknown>;
}
export type TimeBoard = ReturnType<typeof timeGame>;
