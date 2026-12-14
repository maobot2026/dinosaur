import test from "node:test";
import assert from "node:assert/strict";
import {
  alternate,
  lockPuzzle,
  blank,
  check,
  generate,
  inRange,
  rank,
  skills,
  solutions,
  routeKey,
  nextSkill,
  type Skill,
  type Entry,
} from "../src/gameLogic";
import {
  currentPuzzle,
  load,
  openLevel,
  update,
  submit,
  advance,
  collection,
  stats,
  bonusOpen,
  KEY,
} from "../src/journal";

const row = (skill: Skill, result: Entry["result"] = "solo"): Entry => ({
  skill,
  result,
  key: "old",
  time: Date.now(),
  extra: false,
  level: 2,
});
const storage = (record: object) =>
  ({ getItem: () => JSON.stringify(record) }) as Storage;
const clean = () => load(storage({}));

test("24,000 puzzles have valid answers and intermediate values, including two routes", () => {
  for (const skill of Object.keys(skills) as Skill[]) {
    for (const history of [
      [],
      Array(2).fill(row(skill, "hint")),
      Array(5).fill(row(skill)),
    ]) {
      for (let i = 0; i < 1000; i++) {
        const level =
          skill === "rail"
            ? i % 4
            : skill === "bridge"
              ? 4 + (i % 4)
              : skill === "share"
                ? 20
                : i % 20;
        const q = generate(level, 1, history, skill);
        assert.equal(q.hints.length, 4);
        assert.ok(q.hints.every((h) => !h.includes("undefined")));
        if (q.cards.length) {
          const pairs = solutions(q);
          assert.ok(pairs.length >= 2, JSON.stringify(q));
          assert.equal(
            new Set(pairs.map((ids) => routeKey(q, ids))).size,
            pairs.length,
          );
          assert.equal(check(q, { ...blank(), ids: [0, 0] }), false);
          assert.equal(check(q, { ...blank(), ids: [-1, 1] }), false);
          for (const ids of pairs) assert.ok(check(q, { ...blank(), ids }));
          assert.equal(q.start + q.parts[0] + q.parts[1], q.target);
          assert.ok(inRange(q.start + q.parts[0]));
        } else {
          assert.ok(inRange(q.answer));
          assert.equal(check(q, blank()), false);
          assert.equal(
            check(q, { ...blank(), digits: String(q.answer) }),
            true,
          );
          assert.equal(
            check(q, { ...blank(), digits: String(q.answer + 1) }),
            false,
          );
          assert.equal(q.equation.match(/□/g)?.length, 1);
          const [lhs, rhs] = q.equation
            .replace("□", String(q.answer))
            .split(" = ");
          const [a, op, b, , c] = lhs.split(" ");
          const mid =
            op === "÷"
              ? Number(a) / Number(b)
              : Number(a) + (op === "+" ? 1 : -1) * Number(b);
          assert.ok(inRange(mid) && inRange(+a) && inRange(+b));
          assert.ok(inRange(+rhs));
          assert.equal(mid - Number(c || 0), Number(rhs));
        }
      }
    }
  }
});

test("all 20 levels, replay, resuming, and bonus", () => {
  let s = clean();
  assert.equal(openLevel(s, 1), s);
  assert.equal(openLevel(s, 20), s);
  for (let level = 0; level <= 20; level++) {
    s = openLevel(s, level);
    const keys = new Set();
    for (let step = 0; step < 3; step++) {
      const r = s.runs[level],
        q = r.q;
      assert.equal(r.step, step);
      assert.ok(!keys.has(q.key));
      keys.add(q.key);
      s = load(storage(s));
      assert.deepEqual(q, s.runs[level].q);
      const answer = q.cards.length
        ? { ...blank(), ids: solutions(q)[0] }
        : { ...blank(), digits: String(q.answer) };
      s = submit(update(s, { pick: answer }));
      assert.equal(submit(s), s);
      assert.ok(s.runs[level].solved);
      s = advance(s);
    }
    assert.ok(s.done.includes(level));
    assert.equal(s.runs[level], undefined);
  }
  assert.equal(collection(s).length, 12);
  assert.equal(s.history.length, 63);
  assert.equal(
    stats(s).reduce((a, r) => a + r.solo, 0),
    63,
  );
  assert.equal(openLevel(s, 1).runs[1].step, 0);
});
test("alternative routes ignore permutations and do not add attempts", () => {
  let s = openLevel(clean(), 0);
  const q = s.runs[0].q;
  assert.equal(q.start, 38);
  assert.equal(q.target, 65);
  const [first, second] = solutions(q);
  s = submit(update(s, { pick: { ...blank(), ids: first } }));
  s = update(s, {
    solved: false,
    seeking: true,
    pick: { ...blank(), ids: first.slice().reverse() },
  });
  assert.equal(submit(s).gems.length, 0);
  s = submit(update(s, { pick: { ...blank(), ids: second } }));
  assert.equal(s.history.length, 1);
  assert.ok(bonusOpen(s) && s.history[0].extra);
  assert.equal(s.gems.length, 1);
});
test("adaptive difficulty, later review, hint tiers and seven-day summary", () => {
  assert.equal(rank([row("sub", "hint"), row("sub", "retry")], "sub", 4), 0);
  assert.equal(
    rank([...Array(4).fill(row("add")), row("add", "hint")], "add", 0),
    2,
  );
  assert.equal(
    nextSkill(9, 1, [row("sub", "hint"), row("add"), row("missing")]),
    "sub",
  );
  let s = openLevel(clean(), 8);
  for (const hint of [0, 2, 4]) {
    const q = s.runs[8].q;
    s = advance(
      submit(
        update(s, {
          hint,
          attempts: 1,
          pick: { ...blank(), digits: String(q.answer) },
        }),
      ),
    );
  }
  assert.deepEqual(
    s.history.map((e) => e.result),
    ["retry", "hint", "demo"],
  );
  assert.equal(stats(s, Date.now() + 8 * 86400000).length, 0);
});
test("legacy save migration never overwrites the old key", () => {
  const s = load({
    getItem: (k) =>
      k === KEY
        ? null
        : JSON.stringify({
            unlockedIds: ["raptor"],
            baseRewardIds: ["nest"],
            roundsPlayed: 7,
            bestScore: 5,
          }),
  } as Storage);
  assert.ok(collection(s).includes(4));
  assert.deepEqual(s.old, {
    buddies: [4],
    buildings: ["nest"],
    rounds: 7,
    best: 5,
  });
  assert.deepEqual(load(storage(s)), s);
  assert.deepEqual(load({ getItem: () => "{" } as Storage), clean());
});
test("guided and direct paths agree and only award one star", () => {
  for (const skill of ["chain", "reverse"] as const) {
    for (let i = 0; i < 300; i++) {
      const q = generate(19, 0, [], skill);
      const first = lockPuzzle(q, false),
        second = lockPuzzle(q, true);
      assert.ok(inRange(first.answer));
      assert.equal(first.answer, second.start);
      assert.equal(q.answer, second.answer);
      let s = update(openLevel(clean(), 16), { q, split: 1 });
      for (const sub of [first, second]) {
        assert.equal(currentPuzzle(s.runs[16]).answer, sub.answer);
        s = submit(
          update(s, { pick: { ...blank(), digits: String(sub.answer) } }),
        );
        s = load(storage(s));
      }
      assert.equal(s.history.length, 1);
      assert.equal(s.history[0].result, "hint");
      assert.ok(s.runs[16].solved);
      assert.equal(advance(s).runs[16].split, undefined);
    }
  }
});
test("second-route hints offer different values", () => {
  for (const l of [0, 1, 4]) {
    const q = generate(l, 0, []);
    for (const route of solutions(q)) {
      const second = alternate(q, route);
      assert.notEqual(
        routeKey(q, route),
        second.parts
          .slice()
          .sort((a, b) => a - b)
          .join(","),
      );
      assert.equal(q.start + second.parts[0] + second.parts[1], q.target);
    }
  }
});
