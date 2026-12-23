import type { Phase, Work } from "./course";
import {
  answer,
  available,
  legalPair,
  nextPair,
  pairResult,
  sum,
  type Pair,
} from "./math";

export type Step =
  | "pick"
  | "fill"
  | "join"
  | "loose"
  | "load"
  | "count"
  | "tens"
  | "total"
  | "done";

// Only positions identify tickets. Two equal numbers can ride in different cars.
export function station(w: Work, phase: Phase) {
  const { q, pairs, selected } = w;
  const { loose, counted, tensDone } = w.train ?? {
    loose: [],
    counted: [],
    tensDone: false,
  };
  const remaining = available(q, pairs).filter((i) => !loose.includes(i));
  const pair = nextPair(q, pairs);
  const cars = pairs.map((p) => pairResult(q, p));
  const tens = sum(cars);
  const rest = loose.map((i) => q.nums[i]);
  const first = selected[0],
    amount = q.nums[first] ?? 0;
  const partners = remaining.filter((i) => legalPair(q, first, i));
  const targets = [...new Set(partners.map((i) => amount + q.nums[i]))];
  const split = q.nums.some((n) => n >= 10);
  const guided = phase === "demo" || phase === "guide";
  const step: Step = w.done
    ? "done"
    : pair
      ? selected.length === 2
        ? "join"
        : selected.length
          ? "fill"
          : "pick"
      : remaining.length
        ? selected.length
          ? "load"
          : "loose"
        : guided && loose.length && !tensDone
          ? "count"
          : !tensDone && cars.length > 1
            ? "tens"
            : "total";
  const countedSum = sum(counted.map((i) => cars[i]));
  const goal = step === "tens" ? tens : answer(q);
  const running = step === "count" && counted.length === cars.length;
  return {
    step,
    goal,
    pair,
    first,
    amount,
    remaining,
    partners,
    targets,
    cars,
    loose,
    rest,
    counted,
    tens,
    countedSum,
    guided,
    split,
    running,
  };
}
export type Station = ReturnType<typeof station>;
export function storeLoad(w: Work): Work {
  const { loose = [], counted = [] } = w.train ?? {};
  if (w.selected.length === 2) {
    return { ...w, pairs: [...w.pairs, w.selected as Pair], selected: [] };
  }
  return {
    ...w,
    train: { loose: [...loose, w.selected[0]], counted },
    selected: [],
  };
}
export function undoTrain(w: Work): Work {
  const clean = { ...w, digits: "" };
  const { loose = [], counted = [], tensDone } = w.train ?? {};
  if (w.selected.length) return { ...clean, selected: w.selected.slice(0, -1) };
  if (tensDone || counted.length)
    return { ...clean, train: { loose, counted: counted.slice(0, -1) } };
  if (loose.length)
    return { ...clean, train: { loose: loose.slice(0, -1), counted: [] } };
  if (!w.pairs.length) return clean;
  return {
    ...clean,
    pairs: w.pairs.slice(0, -1),
    selected: [w.pairs.at(-1)![0]],
  };
}

export type Direction = { words: string; voice: string; point?: number };
export function directions(w: Work, b: Station, phase: Phase): Direction {
  const demo = phase === "demo",
    first = w.pairs.length === 0;
  const change = phase === "change" && w.q.nums[0] === 14;
  const n = b.amount;
  switch (b.step) {
    case "pick":
      if (demo && first)
        return { words: "点 9，装上 9 颗水晶", voice: "railStart", point: 0 };
      if (demo && b.pair?.includes(1))
        return { words: "轮到 2 了，点一下它", voice: "railAcross", point: 1 };
      if (change && first)
        return { words: "点 14，看看怎么装", voice: "railFourteen", point: 0 };
      if (b.split)
        return { words: "找两个数，个位凑成 10", voice: "railMixed" };
      return {
        words: "点两个数，凑成 10",
        voice: first ? "railTry" : "railChoose",
        point: b.guided ? b.pair?.[0] : undefined,
      };
    case "fill":
      if (n === 14 && change)
        return { words: "14 拆成 10 和 4，差几？", voice: "railSplit" };
      if (demo && n === 9)
        return { words: "还空 1 格，点几能装满？", voice: "railNine" };
      if (demo && n === 2)
        return { words: "2 加几，正好装满？", voice: "railTwo" };
      return n > 9
        ? { words: "看看个位，还差几颗？", voice: "railOnes" }
        : { words: "点一个数，填满空格", voice: "railSpace" };
    case "join": {
      const total = pairResult(w.q, w.selected as Pair);
      return {
        words:
          total === 10
            ? "正好 10 颗，满啦！"
            : total === 20
              ? "两个十，合起来是 20！"
              : "三个十，合起来是 30！",
        voice:
          total === 10
            ? "railMake" + n
            : total === 20
              ? "railTwenties"
              : "railThirty",
      };
    }
    case "loose": {
      const last = b.remaining.length === 1;
      const v = w.q.nums[b.remaining[0]];
      return {
        words: last ? `别漏掉 ${v}，点它上车` : "把剩下的数也点上车",
        voice: !last ? "railRemain" : v === 5 ? "railLastFive" : "railLoose",
        point: b.remaining[0],
      };
    }
    case "load":
      return { words: `${n} 也上车啦！`, voice: "" };
    case "count":
      return {
        words: b.running ? `整十合起来是 ${b.tens}` : "点车厢，先数整十",
        voice: b.counted.length ? "campN" + b.countedSum : "railCount",
      };
    case "tens":
      return {
        words: b.rest.length ? "先加整十，填一填" : "一共多少颗？",
        voice: "railAddTens",
      };
    case "total":
      return {
        words: b.rest.length ? "加上剩下的，一共多少？" : "一共多少颗？",
        voice:
          demo && b.tens === 20 && b.rest[0] === 5
            ? "railPlusFive"
            : b.rest.length
              ? "railNextTen"
              : "railLast",
      };
    case "done":
      return {
        words: demo ? "先凑十，再加剩下的！" : "全装好啦，点发车！",
        voice: demo ? "railOrder" : "railRight",
      };
  }
}

export function trainHint(w: Work, b: Station, level: number): Direction {
  const first = level === 1;
  switch (b.step) {
    case "pick":
      return first
        ? {
            words: "看个位，还差几到 10？",
            voice: "railDadFirst",
            point: b.pair?.[0],
          }
        : {
            words: "隔着也能凑，试试这一对",
            voice: "railDadPair",
            point: b.pair?.[0],
          };
    case "fill": {
      const need = 10 - (b.amount % 10);
      return first
        ? { words: "一个空格放一颗，数数看", voice: "railDadHoles" }
        : {
            words: `还差 ${need} 颗，看发光的数`,
            voice: "railNeed" + need,
            point: b.partners[0],
          };
    }
    case "loose":
      return {
        words: "还没打勾的数也要加",
        voice: "railDadSingle",
        point: b.remaining[0],
      };
    case "count":
    case "tens":
      return {
        words: "点一节，数一次",
        voice: first ? "railDadCount" : "railTensFirst",
      };
    case "total":
      return { words: "记住整十，再加橙色车厢", voice: "railDadLast" };
    default:
      return directions(w, b, "solo");
  }
}

// A replay uses the child's own pair order and never writes to the journal.
export function rideReplay(w: Work) {
  const frames: { work: Work; ms: number }[] = [];
  let work: Work = {
    ...w,
    done: false,
    digits: "",
    pairs: [],
    selected: [],
    train: undefined,
  };
  const add = (ms: number) => frames.push({ work, ms });
  add(850);
  for (const p of w.pairs) {
    work = { ...work, selected: [p[0]] };
    add(1400);
    work = { ...work, selected: p };
    add(2400);
    work = storeLoad(work);
    add(680);
  }
  for (const i of w.train?.loose ?? []) {
    work = { ...work, selected: [i] };
    add(1000);
    work = storeLoad(work);
    add(620);
  }
  if (w.train?.loose.length) {
    const counted: number[] = [];
    for (let i = 0; i < w.pairs.length; i++) {
      counted.push(i);
      work = {
        ...work,
        train: { loose: w.train.loose, counted: [...counted] },
      };
      add(1200);
    }
    work = {
      ...work,
      train: { loose: w.train.loose, counted, tensDone: true },
    };
    add(1100);
  }
  return frames;
}
