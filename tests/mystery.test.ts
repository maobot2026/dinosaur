import test from "node:test";
import assert from "node:assert/strict";
import type { Round } from "../src/toys/types";
import { fruitGame, lightGame, timeGame } from "../src/toys/MysteryLogic";

const round: Round = {
  level: 16,
  advanced: false,
  difficulty: 1,
  step: 0,
  seed: 23,
};

for (const [name, level, play] of [
  ["crystal paths", 16, lightGame],
  ["fruit groups", 9, fruitGame],
  ["missing events", 17, timeGame],
] as const) {
  test(
    name + " have playable solutions from a fresh start and after undo",
    () => {
      for (let seed = 1; seed <= 70; seed++) {
        for (const step of [0, 1, 2]) {
          for (const advanced of [false, true]) {
            const r = {
              level: advanced ? level + 2 : level,
              advanced,
              seed: seed * 83921,
              step,
              difficulty: seed % 3,
            };
            const initial = play(r, []),
              moves = initial.solution;
            assert.equal(initial.solved, false);
            assert.ok(moves.length > 0);
            for (let i = 0; i < moves.length; i++) {
              const mid = play(r, moves.slice(0, i));
              assert.equal(mid.solved, false);
              assert.deepEqual(mid.solution, moves);
            }
            const complete = play(r, moves);
            assert.ok(complete.solved);
            assert.deepEqual(play(r, []), initial);
          }
        }
      }
    },
  );
}
test("light energy is the visible path's arithmetic; the gate requires a ray as well as the target total", () => {
  let wrongGate = false,
    unlitGate = false;
  for (const step of [0, 1, 2]) {
    for (let mask = 0; mask < 64; mask++) {
      const moves = Array.from({ length: 6 }, (_, i) => i)
        .filter((i) => mask & (1 << i))
        .map((i) => "mirror" + i);
      const b = lightGame({ ...round, advanced: true, level: 18, step }, moves);
      const energy = b.ray.lit.reduce(
        (n, i) => n + b.crystals[i].power,
        b.start,
      );
      assert.equal(energy, b.ray.energy);
      assert.equal(b.solved, b.ray.reached && energy === b.target);
      wrongGate ||= b.ray.reached && energy !== b.target;
      unlitGate ||= !b.ray.reached && energy === b.target;
      assert.ok(b.ray.path.length <= 35 * 4 + 1);
    }
  }
  assert.ok(wrongGate && unlitGate);
});
test("a noncanonical fruit match still leaves a partitionable deck", () => {
  for (const advanced of [false, true])
    for (const step of [0, 1, 2])
      for (let seed = 1; seed <= 30; seed++) {
        const r = {
          ...round,
          level: advanced ? 11 : 9,
          seed: seed * 223,
          advanced,
          step,
        };
        const b = fruitGame(r, []);
        const moves = b.cards.map((_, i) => "leaf" + i);
        for (let mask = 1; mask < 2 ** moves.length; mask++) {
          const ids = moves.filter((_, i) => mask & (1 << i));
          if (ids.length !== b.needed) continue;
          let trial = fruitGame(r, ids);
          if (!trial.eaten.length) continue;
          for (let i = ids.length; i < moves.length; i++) {
            assert.ok(trial.next !== undefined);
            ids.push("leaf" + trial.next);
            trial = fruitGame(r, ids);
          }
          assert.ok(trial.solved);
        }
      }
});
test("scrubbing the film never scores it and a mistaken ending can be repaired", () => {
  for (const step of [0, 1, 2]) {
    const r = { ...round, advanced: true, level: 19, step };
    const b = timeGame(r, []);
    const [frame, correct, replay] = b.solution;
    const wrong = correct === "event0" ? "event1" : "event0";
    const attempts = [frame, wrong, replay];
    assert.equal(
      timeGame(r, [frame, correct, "frame0", "frame3"]).solved,
      false,
    );
    assert.ok(timeGame(r, attempts).miss);
    const fixed = timeGame(r, [...attempts, frame, correct, replay]);
    assert.ok(fixed.solved);
    assert.equal(fixed.outcome, fixed.end);
  }
});
