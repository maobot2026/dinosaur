import type { Phase, Work } from "./course";
import {
  answer,
  available,
  legalPair,
  nextPair,
  pairResult,
  type Pair,
} from "./math";

export type Cue = {
  words: string;
  voice: string;
  point?: number;
  wrong?: number;
};
export const tens = (n: number) => Math.floor(n / 10);

export function bench(w: Work, phase: Phase) {
  const { q, selected, pairs, factory } = w;
  const demo = phase === "demo",
    guided = demo || phase === "guide";
  const remaining = available(q, pairs);
  const first = selected[0],
    pick = q.nums[first] ?? 0;
  const gap = 10 - (pick % 10);
  const mate = remaining.find((i) => legalPair(q, first, i));
  const pair = nextPair(q, pairs);
  const active = selected.length === 2 ? (selected as Pair) : undefined;
  const packed = factory === "packed" || factory === "totalCounted" || w.done;
  const joined = factory === "joined" || factory === "counted";
  const counted = factory === "counted" || factory === "totalCounted";
  const step = w.done
    ? "done"
    : packed
      ? "total"
      : pairs.length === 2
        ? "pack"
        : joined
          ? demo && !counted
            ? "count"
            : "subtotal"
          : active
            ? "join"
            : pick
              ? "fill"
              : "pick";
  const pad = step === "subtotal" || step === "total";
  const goal = active ? pairResult(q, active) : answer(q);
  const totals = pairs.map((p) => pairResult(q, p));
  return {
    demo,
    guided,
    remaining,
    first,
    pick,
    gap,
    mate,
    pair,
    active,
    packed,
    joined,
    counted,
    step,
    pad,
    goal,
    totals,
  };
}
export type Bench = ReturnType<typeof bench>;

export function factoryCue(w: Work, b: Bench): Cue {
  const { demo, guided, step, active, totals, pick, goal } = b;
  const n = w.q.nums;
  const first = !totals.length;
  switch (step) {
    case "pick":
      if (demo && first)
        return { words: "点 36，拆开看看", voice: "brickStart", point: 0 };
      if (demo && totals[0] === 60)
        return { words: "60 留在左边，再点 47", voice: "brickNext", point: 1 };
      if (!first)
        return {
          words: "再拼剩下的两个数",
          voice: "brickMore",
          point: guided ? b.remaining[0] : undefined,
        };
      return guided
        ? { words: "先点一个两位数", voice: "brickTry", point: b.remaining[0] }
        : { words: "哪两个数的个位能凑十？", voice: "brickPick" };
    case "fill":
      return {
        words: guided
          ? `${pick % 10} 加几是 10？点一点`
          : "找一个数，让个位凑成十",
        voice:
          demo && pick === 36
            ? "brickSix"
            : demo && pick === 47
              ? "brickSeven"
              : "brickGap",
      };
    case "join": {
      const a = n[active![0]] % 10,
        c = n[active![1]] % 10;
      return {
        words: `${a} ＋ ${c} ＝ 10，拼成一根！`,
        voice:
          demo && a === 6
            ? "brickSixJoin"
            : demo && a === 7
              ? "brickSevenJoin"
              : "brickJoin",
      };
    }
    case "count":
      return {
        words: `${goal / 10 - 1} 根添 1 根，点「数一数」`,
        voice: goal === 60 ? "brickSixCount" : "brickTenCount",
      };
    case "subtotal":
      if (b.counted)
        return {
          words: goal === 100 ? "10 个十是 100，填一填" : "填上刚才数到的数",
          voice: goal === 100 ? "brickPlate" : "brickWrite",
        };
      return { words: "算上金色这根，一共是多少？", voice: "brickPair" };
    case "pack":
      return {
        words: "点「合起来」，把两组相加",
        voice: goal >= 100 ? "brickPack" : "brickPackSmall",
      };
    case "total":
      if (b.counted) return { words: "填上刚才数到的数", voice: "brickWrite" };
      if (!guided) return { words: "两组合起来是多少？", voice: "brickTotal" };
      if (goal === 100)
        return { words: "一整板是多少？", voice: "brickHundred" };
      if (goal > 100)
        return {
          words: `1 板和 ${(goal - 100) / 10} 根是多少？`,
          voice: demo ? "brickAdd" : "brickBoard",
        };
      return { words: "一根是 10，一共是多少？", voice: "brickFinal" };
    default:
      return { words: "个位凑十，再加整十！", voice: "brickWin" };
  }
}
export function factoryHint(b: Bench, level: number): Cue {
  switch (b.step) {
    case "pick":
      return {
        words: "看右边的个位，谁和谁凑十？",
        voice: "brickDadPick",
        point: level >= 2 ? b.pair?.[0] : undefined,
      };
    case "fill":
      return {
        words: level >= 2 ? `找个位是 ${b.gap} 的数` : "数数中间还空几格",
        voice: "brickDadGap",
        point: level >= 2 ? b.mate : undefined,
      };
    case "join":
      return { words: "10 块换 1 根，点中间", voice: "brickDadJoin" };
    case "subtotal":
    case "count":
      return { words: "先数青色，再加金色的一根", voice: "brickDadCount" };
    default:
      return { words: "1 板是 100，1 根是 10", voice: "brickDadAdd" };
  }
}
export function wrongTotal(b: Bench, value: number): Cue {
  if (b.step === "subtotal" && value === b.goal - 10)
    return { words: "还要加上金色的 1 根", voice: "cTen", wrong: -1 };
  if (value === b.goal / 10)
    return { words: "你数的是根数，每根是 10", voice: "brickOnes", wrong: -1 };
  if (b.packed && value === b.goal - 100)
    return {
      words: "还要加上一整板的 100",
      voice: "brickHundredMore",
      wrong: -1,
    };
  return { words: "数数长条，再试一次", voice: "brickRetry", wrong: -1 };
}
export function undoFactory(w: Work): Work {
  const copy = { ...w, digits: "" };
  if (w.digits) return copy;
  if (w.factory) return { ...copy, factory: undefined };
  if (w.selected.length) return { ...copy, selected: w.selected.slice(0, -1) };
  if (!w.pairs.length) return copy;
  return {
    ...copy,
    pairs: w.pairs.slice(0, -1),
    selected: w.pairs.at(-1)!,
    factory: "joined",
  };
}

// Keep every original rod and each of the ten loose cubes identifiable through
// regrouping. Different legal pairings can even make a group larger than 100.
export function layout(w: Work, b: Bench) {
  const groups = [...w.pairs, w.selected].slice(0, 2);
  const rows = groups.map(
    (ids, i) =>
      ids.reduce((total, id) => total + tens(w.q.nums[id]), 0) +
      Number(i < w.pairs.length || b.joined),
  );
  const primary = rows[1] >= 10 ? 1 : 0;
  const targets = b.packed ? [0, 0] : [...rows];
  if (b.packed) {
    targets[primary] = Math.min(10, b.goal / 10);
    targets[1 - primary] = b.goal / 10 - targets[primary];
  }
  const rods: {
    key: string;
    group: number;
    ticket: number;
    row: number;
    side: number;
    unit?: number;
    order: number;
    delay: number;
  }[] = [];
  for (const [group, ids] of groups.entries()) {
    let row = 0,
      unit = 0;
    const position = () => {
      // Top up the first rack, or shift only the overflow off a full rack.
      const order = row + (group === primary ? 0 : rows[primary]);
      return {
        group,
        order,
        side: b.packed ? (order < 10 ? primary : 1 - primary) : group,
        row: b.packed ? order % 10 : row,
      };
    };
    for (const id of ids) {
      const n = w.q.nums[id];
      for (let r = 0; r < tens(n); r++) {
        rods.push({
          ...position(),
          key: id + "r" + r,
          ticket: id,
          delay: r * 50,
        });
        row++;
      }
    }
    for (const id of ids) {
      for (let u = 0; u < w.q.nums[id] % 10; u++) {
        rods.push({
          ...position(),
          key: id + "u" + u,
          ticket: id,
          unit: unit++,
          delay: u * 48 + 100,
        });
      }
    }
  }
  return { rods, targets, rows, primary };
}

export function workshopReplay(w: Work) {
  let frame: Work = {
    ...w,
    pairs: [],
    selected: [],
    done: false,
    digits: "",
    factory: undefined,
  };
  const frames: { work: Work; words: string; voice: string; ms: number }[] = [];
  function show(
    patch: Partial<Work>,
    words: string,
    voice: string,
    ms: number,
  ) {
    frame = { ...frame, ...patch };
    frames.push({ work: frame, words, voice, ms });
  }
  show({}, "先找个位能凑十的两个数", "brickShow", 3500);
  for (const pair of w.pairs) {
    const [a, b] = pair.map((i) => w.q.nums[i]);
    show(
      { selected: [pair[0]] },
      `${a} 里有 ${tens(a)} 个十和 ${a % 10} 个一`,
      "campN" + a,
      1800,
    );
    show(
      { selected: pair },
      `${a % 10} ＋ ${b % 10} ＝ 10`,
      "railMake" + (a % 10),
      3000,
    );
    show(
      { factory: "joined" },
      `${tens(a)} 根 ＋ ${tens(b)} 根 ＋ 1 根`,
      "",
      1850,
    );
    show(
      { factory: undefined, selected: [], pairs: [...frame.pairs, pair] },
      `${a} ＋ ${b} ＝ ${a + b}`,
      "brickN" + (a + b),
      1800,
    );
  }
  show(
    { factory: "packed", digits: String(answer(w.q)) },
    `${w.pairs.map((p) => pairResult(w.q, p)).join(" ＋ ")} ＝ ${answer(w.q)}`,
    "brickN" + answer(w.q),
    3300,
  );
  return frames;
}
