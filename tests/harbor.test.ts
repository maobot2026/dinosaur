import { test } from "node:test";
import assert from "node:assert/strict";
import {
  balancePlay,
  cranePlay,
  total,
  waterPlay,
} from "../src/toys/HarborRules";
import { random, type Round } from "../src/toys/types";

const puzzle = (
  level: number,
  step: number,
  seed: number,
  difficulty: number,
): Round => ({
  level,
  advanced: level % 4 >= 2,
  step,
  seed,
  difficulty,
});
test("every harbor and balance level can be solved one legal tap at a time", () => {
  const rand = random(83923);
  for (const level of [8, 10, 12, 13, 14, 15]) {
    const play = level < 12 ? balancePlay : level % 2 ? waterPlay : cranePlay;
    for (let i = 0; i < 90; i++) {
      const r = puzzle(
        level,
        i % 3,
        rand(1, 2147483646),
        Math.floor(i / 3) % 3,
      );
      const board = play(r, []);
      assert.ok(!board.solved && board.solution.length);
      for (const [k, op] of board.solution.entries()) {
        const state = play(r, board.solution.slice(0, k));
        assert.ok(!state.solved);
        assert.equal(state.next, op);
        if ("choices" in state) assert.ok(state.choices.includes(op));
        if ("fill" in state) {
          assert.equal(
            state.fill.reduce((a, b) => a + b, 0),
            state.capacity[0],
          );
          assert.ok(
            state.fill.every((n, i) => n >= 0 && n <= state.capacity[i]),
          );
          if (op.startsWith("tank")) {
            const id = Number(op.slice(-1));
            assert.ok(
              state.source === -1
                ? state.fill[id] > 0
                : state.fill[id] < state.capacity[id],
            );
          }
        }
      }
      assert.ok(play(r, board.solution).solved);
    }
  }
});

test("unloading carries across tens, loading requires packing and all transfers conserve cargo", () => {
  for (const level of [12, 14]) {
    const r = puzzle(level, 2, 25, 1);
    const start = cranePlay(r, []);
    assert.ok(start.solution.includes(r.advanced ? "split1" : "pack1"));
    const check = (path: string[]) => {
      const b = cranePlay(r, path);
      assert.equal(
        total(b.piles[0]) + total(b.piles[1]) + b.held,
        start.start + (r.advanced ? 0 : 19),
      );
      return b;
    };
    const rand = random(123);
    const path: string[] = [];
    for (let i = 0; i < 75; i++) {
      const b = check(path);
      if (b.solved) break;
      path.push(b.choices[rand(0, b.choices.length - 1)]);
    }
    for (let i = 0; i < 50 && !check(path).solved; i++)
      path.push(check(path).next);
    assert.ok(check(path).solved);
  }
});

test("taking equal golden stones away keeps the difference constant", () => {
  const r = puzzle(10, 1, 62, 1);
  const first = balancePlay(r, []);
  const second = balancePlay(r, ["pair"]);
  assert.equal(first.left - first.common, second.left);
  assert.equal(first.right - first.common, second.right);
  assert.deepEqual(balancePlay(r, ["pair", "gem0", "gem0"]), second);
});
test("an oversized load can be put back without changing the count", () => {
  const round = puzzle(12, 0, 11, 1);
  const start = cranePlay(round, []);
  const holding = cranePlay(round, ["box0"]);
  assert.equal(holding.next, "drop0");
  const returned = cranePlay(round, ["box0", "drop0"]);
  assert.deepEqual(returned.piles, start.piles);
  assert.equal(returned.feedback, undefined);
  const overshot = cranePlay(round, ["box0", "drop1"]);
  assert.ok(overshot.feedback?.includes("装多"));
});
test("a wrong weight gives a reversible cue and taking it back clears that cue", () => {
  const round = puzzle(8, 0, 98, 1);
  const puzzle0 = balancePlay(round, []);
  const op =
    "gem" + puzzle0.stones.findIndex((n) => n > puzzle0.target - puzzle0.base);
  const wrong = balancePlay(round, [op]);
  assert.equal(wrong.next, op);
  assert.ok(wrong.feedback?.includes("太重"));
  assert.equal(balancePlay(round, [op, op]).feedback, undefined);
});
