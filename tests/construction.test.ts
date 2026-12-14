import test from "node:test";
import assert from "node:assert/strict";
import { playBridge, playDig, playJump } from "../src/toys/ConstructionLogic";
import { type Round } from "../src/toys/types";

const round: Round = {
  level: 4,
  advanced: false,
  difficulty: 1,
  step: 0,
  seed: 7,
};
test("bridge, mine and jumping plans work across difficulty changes", () => {
  for (const play of [playDig, playBridge, playJump]) {
    for (const advanced of [false, true])
      for (const step of [0, 1, 2])
        for (const difficulty of [0, 1, 2]) {
          for (let seed = 31; seed < 4294967295; seed += 173864083) {
            const r = { ...round, advanced, step, difficulty, seed };
            const b = play(r, []);
            assert.equal(b.solved, false);
            assert.equal(play(r, b.solution.slice(0, -1)).solved, false);
            const done = play(r, b.solution);
            assert.ok(done.solved);
            assert.ok(!done.mistake);
          }
        }
  }
});
test("bridge saw preserves the offcut and cannot overshoot the pier", () => {
  const r = { ...round, level: 6, advanced: true, step: 2 };
  const b = playBridge(r, []);
  const s = playBridge(r, b.solution.slice(0, 3));
  assert.equal(s.position, b.marks[1]);
  assert.ok(s.slots[Number(b.solution[0].at(-1))] > 0);
  assert.equal(
    s.slots.reduce((a, v) => a + v) + s.placed[0].length,
    b.slots.reduce((a, v) => a + v),
  );
  assert.deepEqual(playBridge(r, []), b);
});
test("mine spends energy once per connected cell, supports undo and recharge", () => {
  const r = { ...round, advanced: true, level: 3 };
  const b = playDig(r, []);
  const seen = playDig(r, ["dig14", b.solution[0], b.solution[0]]);
  assert.equal(seen.open.length, 2);
  const bonus = b.solution.findIndex((m) => b.cells[Number(m.slice(3))] < 0);
  assert.ok(bonus > 0);
  const powered = playDig(r, b.solution.slice(0, bonus + 1));
  assert.equal(powered.energy, powered.previous + 5);
});
test("jumping to a wrong spot leaves the rider on their previous island", () => {
  const r = { ...round, advanced: true, level: 7, step: 1 };
  const b = playJump(r, ["jump"]);
  assert.ok(b.mistake);
  assert.equal(b.start, b.pos);
  const alternate = b.islands[1][1];
  const alternateMoves = [
    "power" + (alternate - b.pos),
    "jump",
    "power" + (b.goalPost - alternate),
    "jump",
  ];
  assert.ok(playJump(r, alternateMoves).solved);
});
