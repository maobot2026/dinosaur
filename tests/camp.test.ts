import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answer,
  bracketValue,
  generate,
  legalPair,
  prompts,
  recap,
  reducedTerms,
  solution,
  sum,
  busSet,
  validBus,
  type Mode,
  type Question,
} from "../src/camp/math";
import {
  advance,
  emptyCamp,
  loadCamp,
  mastered,
  modes,
  newWork,
  radioLevel,
  route,
  setRun,
  slowPace,
  startRun,
  submit,
} from "../src/camp/course";
import { load, trialJournal, resetProgress } from "../src/journal";
import pack from "../src/voicePack.json";
import {
  directions,
  rideReplay,
  station,
  storeLoad,
  trainHint,
  undoTrain,
} from "../src/camp/train";

function verify(q: Question, expected: number) {
  const pairs = solution(q);
  assert.ok(pairs.length);
  assert.equal(new Set(pairs.flat()).size, pairs.length * 2);
  for (const [a, b] of pairs) assert.ok(legalPair(q, b, a));
  assert.equal(sum(reducedTerms(q, pairs)), expected);
  assert.equal(answer(q), expected);
}
test("worksheet examples preserve every signed term, including remainders and duplicate cards", () => {
  const sets: [Mode, number[][], number[]][] = [
    [
      "train",
      [
        [9, 2, 3, 5, 6, 1, 2, 8, 7, 4],
        [15, 2, 3, 4, 17, 16, 18, 5, 1],
        [12, 14, 16, 19, 17, 3, 1, 4, 8],
        [1, 19, 13, 7, 6, 14, 5],
        [15, 5, 3, 7, 12, 8, 1],
        [12, 13, 15, 10, 8, 5, 7, 19],
      ],
      [47, 81, 94, 65, 51, 89],
    ],
    [
      "factory",
      [
        [36, 47, 24, 53],
        [28, 39, 12, 61],
        [45, 26, 55, 14],
        [53, 28, 47, 22],
      ],
      [160, 140, 140, 150],
    ],
    [
      "park",
      [
        [67, 35, -27],
        [82, 46, -32],
        [54, 78, -28],
        [91, 37, -41],
      ],
      [75, 96, 104, 87],
    ],
    [
      "ship",
      [
        [86, -37, -23],
        [95, -46, -24],
        [73, -28, -12],
        [82, -35, -25],
      ],
      [26, 25, 33, 22],
    ],
  ];
  for (const [kind, list, answers] of sets)
    list.forEach((nums, i) => verify({ kind, nums }, answers[i]));
});
test("generated games have valid transformations, recorded prompts and bounded running totals", () => {
  for (const kind of modes)
    for (let seed = 1; seed <= 500; seed++) {
      const limit = [20, 50, 100][seed % 3],
        terms = 2 + (seed % 3);
      const q = generate(
        kind,
        Math.imul(seed, 2654435761),
        seed % 5,
        limit,
        terms,
      );
      for (const cue of [...prompts(q), ...(!q.bus ? recap(q, []) : [])])
        assert.ok(Object.hasOwn(pack.cues, cue), cue);
      if (q.bus) {
        assert.ok(busSet(q.bus).length);
        const [op, n] = q.bus.rules[0];
        assert.equal(validBus(q.bus, n), !["gt", "lt"].includes(op));
        if (q.bus.task === "more") assert.equal(answer(q) + q.bus.start, n);
        if (q.bus.task === "ride") assert.ok(!validBus(q.bus, q.bus.start));
      } else if (kind === "cave") {
        const [a, b, c] = q.nums;
        verify(
          q,
          q.place === 0 ? a + b + c : a + Math.sign(b) * (Math.abs(b) + c),
        );
        if (q.place !== undefined)
          assert.notEqual(bracketValue(q.nums, 1 - q.place), answer(q));
      } else if (["hear", "see", "flash"].includes(kind)) {
        assert.equal(q.nums.length, terms);
        for (let i = 1; i <= terms; i++) {
          const n = sum(q.nums.slice(0, i));
          assert.ok(n >= 1 && n <= limit);
        }
      } else {
        verify(q, sum(q.nums));
        if (kind === "factory") assert.equal(solution(q).length, 2);
        if (kind === "ship") assert.ok(answer(q) > 0);
      }
    }
});
test("listening advances separately, replays reduce speed and direct answers do not prove a method", () => {
  let c = emptyCamp();
  for (let i = 0; i < 6; i++) {
    const r = startRun(
      c,
      [{ kind: "hear", phase: "solo", stage: 0 }],
      100000 * i,
    );
    assert.equal(r.work.q.nums.length, i < 4 ? 2 : 3);
    c = submit(
      setRun(c, "radio", r),
      "radio",
      { ...r.work, repeats: i >= 4 ? 1 : 0 },
      "",
      true,
    );
    assert.equal(radioLevel(c, "flash"), 0);
    if (i === 1) {
      assert.equal(slowPace(c, "hear"), false);
      assert.equal(mastered(c, "hear"), true);
    }
    if (i === 3) assert.ok(slowPace(c, "hear"));
  }
  assert.equal(radioLevel(c, "hear"), 1);
  assert.equal(mastered(c, "hear"), false);
  c.prefs = { speed: "slow", terms: 4, limit: 50 };
  assert.equal(
    newWork(c, { kind: "hear", phase: "solo", stage: 0 }, 77).q.nums.length,
    4,
  );
  for (let i = 0; i < 2; i++) {
    const r = startRun(
      c,
      [{ kind: "train", phase: "solo", stage: 1 }],
      10000 * i,
    );
    c = submit(
      setRun(c, "train", r),
      "train",
      { ...r.work, direct: true },
      "",
      true,
    );
  }
  assert.equal(mastered(c, "train"), false);
  assert.equal(c.earned.includes("train"), false);
});
test("seven resumable sessions, separate simulated finals, parent trials and records", () => {
  let c = emptyCamp();
  const practiced = new Set();
  for (let day = 0; day < 7; day++) {
    assert.equal(c.day, day);
    const list = route("daily", c);
    assert.ok(list.length <= 12);
    if (day === 6)
      assert.ok(list.length === 10 && list.every((t) => t.phase === "test"));
    for (const t of list) practiced.add(t.kind);
    c = setRun(c, "daily", startRun(c, list, 2026));
    do {
      const w = c.runs.daily!.work;
      if (c.runs.daily!.list[c.runs.daily!.index].phase !== "demo")
        c = submit(
          c,
          "daily",
          { ...w, pairs: solution(w.q) },
          String(answer(w.q)),
          true,
        );
      c = advance(c, "daily");
    } while (c.runs.daily);
  }
  assert.ok(modes.every((m) => practiced.has(m)));
  assert.ok(c.earned.includes("cup"));
  assert.deepEqual(loadCamp(c), c);
  const save = { ...load(), camp: c };
  assert.equal(trialJournal(save).camp?.history.length, 0);
  assert.equal(resetProgress(save, "records").camp?.history.length, 0);
  assert.equal(resetProgress(save, "levels").camp?.day, 0);
  assert.ok(save.camp.history.length);
});

test("train pairs survive alternate orders, repeated digits, whole tens and unpaired leftovers", () => {
  const c = emptyCamp(),
    lessons = route("train", c);
  const tasks = lessons.map((t) => newWork(c, t, 24575363));
  assert.deepEqual(
    tasks.slice(0, 4).map((w) => w.q.nums.length),
    [5, 5, 7, 5],
  );
  assert.deepEqual(tasks[0].q.nums, [9, 2, 5, 1, 8]);
  assert.equal(tasks[3].q.nums[0], 14);
  assert.ok(tasks[4].q.nums.length >= 9);
  let doubled = false,
    allPaired = false;
  for (let seed = 0; seed < 400; seed++) {
    const t = lessons[seed % 5];
    let w = newWork(c, t, Math.imul(2654435761, seed));
    for (let k = 0; k <= w.q.nums.length * 2; k++) {
      const b = station(w, t.phase);
      const guide = directions(w, b, t.phase);
      if (guide.voice)
        assert.ok(Object.hasOwn(pack.cues, guide.voice), guide.voice);
      if (guide.point !== undefined)
        assert.ok(b.remaining.includes(guide.point));
      for (let n = 1; n <= 3; n++) {
        const hint = trainHint(w, b, n);
        if (hint.voice)
          assert.ok(Object.hasOwn(pack.cues, hint.voice), hint.voice);
      }
      if (b.step === "pick") {
        const choices = b.remaining.filter((i) =>
          b.remaining.some((j) => legalPair(w.q, i, j)),
        );
        w = { ...w, selected: [choices[(seed + k) % choices.length]] };
      } else if (b.step === "fill") {
        w = {
          ...w,
          selected: [b.first, b.partners[(seed + k) % b.partners.length]],
        };
      } else if (b.step === "loose") {
        w = { ...w, selected: [b.remaining.at(-1)!] };
      } else if (b.step === "join" || b.step === "load") {
        const stored = storeLoad(w);
        assert.deepEqual(undoTrain(stored).selected, w.selected.slice(0, -1));
        w = stored;
      } else break;
    }
    const b = station(w, t.phase);
    assert.equal(b.remaining.length, 0);
    assert.equal(
      new Set([...w.pairs.flat(), ...b.loose]).size,
      w.q.nums.length,
    );
    assert.equal(b.tens + sum(b.rest), answer(w.q));
    assert.equal(w.pairs.length, solution(w.q).length);
    assert.ok(b.cars.every((x) => x % 10 === 0));
    assert.ok(rideReplay(w).every((frame) => frame.work !== w));
    if (b.loose.length === 2) doubled = true;
    if (!b.loose.length) allPaired = true;
  }
  assert.ok(doubled && allPaired);
});
