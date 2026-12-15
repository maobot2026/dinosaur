import { test } from "node:test";
import assert from "node:assert/strict";
import {
  load,
  KEY,
  collection,
  resetProgress,
  trialJournal,
  bonusOpen,
  openLevel,
} from "../src/journal";
import { unlocked, enterToy } from "../src/toys/adventure";
import { lightGame, timeGame } from "../src/toys/MysteryLogic";
import { layoutRail, routeFrame } from "../src/toys/track";

function restored(data: unknown) {
  return load({
    getItem: (k) =>
      k === KEY
        ? JSON.stringify(data)
        : JSON.stringify({ rounds: 42, unlockedIds: ["raptor"] }),
  } as Storage);
}
test("progress controls retain preferences and only change the requested records", () => {
  const s = enterToy(
    restored({
      version: 2,
      done: Array.from({ length: 16 }, (_, i) => i),
      gems: ["toy-1"],
      buddy: 8,
      music: false,
      voice: false,
      history: [
        {
          time: 101,
          skill: "rail",
          key: "train/0/0/3",
          level: 0,
          result: "solo",
        },
      ],
      old: { buddies: [4], best: 5, rounds: 4, buildings: ["nest"] },
    }),
    16,
  );
  const records = restored(resetProgress(s, "records"));
  assert.deepEqual(records.history, []);
  assert.equal(records.old.rounds, 0);
  assert.equal(records.old.best, 0);
  assert.deepEqual(records.sessions, s.sessions);
  assert.deepEqual(records.done, s.done);
  assert.deepEqual(records.gems, s.gems);
  assert.deepEqual(collection(records), collection(s));
  const levels = restored(resetProgress(s, "levels"));
  assert.deepEqual(levels.history, s.history);
  assert.deepEqual(collection(levels), collection(s));
  assert.equal(levels.buddy, 8);
  assert.deepEqual(levels.done, []);
  assert.deepEqual(levels.gems, []);
  assert.deepEqual(levels.sessions, {});
  assert.equal(bonusOpen(levels), false);
  const all = restored(resetProgress(levels, "all"));
  assert.deepEqual(all, restored({ version: 2, music: false, voice: false }));
  assert.equal(s.history.length, 1);
  assert.equal(s.active, 16);
});
test("preview opens all 21 levels without faking completed games or trusting a saved flag", () => {
  const s = restored({ version: 2, trial: true });
  assert.equal(unlocked(s, 19), false);
  const trial = trialJournal(s);
  for (let i = 0; i < 20; i++) assert.ok(unlocked(trial, i));
  assert.equal(openLevel(trial, 20, 2).runs[20].step, 2);
  assert.deepEqual(trial.done, []);
  assert.equal(bonusOpen(s), false);
});
test("old unfinished saves with a correct path or clue advance once without the removed control", () => {
  for (const level of [16, 17]) {
    const s = enterToy(restored({ version: 2 }), level);
    const r = s.sessions[level];
    r.moves = (level === 16 ? lightGame : timeGame)(r, []).solution;
    const resumed = enterToy(restored(s), level);
    assert.ok(resumed.sessions[level].solved);
    assert.equal(resumed.history.length, 1);
    assert.equal(enterToy(restored(resumed), level).history.length, 1);
  }
});
test("front and rear wheels follow the drawn track on both branches, over every switch and in reverse", () => {
  for (const [w, h] of [
    [390, 468],
    [1024, 510],
    [667, 191],
    [768, 640],
  ]) {
    const rail = layoutRail(w, h);
    for (const route of [
      [0, 1, 0],
      [1, 0, 1],
      [0, 0, 1],
      [1, 1, 0],
    ]) {
      for (let leg = 0; leg < route.length; leg++) {
        for (let n = 0; n <= 80; n++) {
          const frame = routeFrame(rail, route, leg, n / 80, leg === 2);
          for (const offset of [0, 0.14, 0.255, 0.37]) {
            const base = w * (offset ? 0.063 : 0.071);
            const pos = frame.vehicle(frame.distance - offset * w, base);
            for (const sign of [-1, 1]) {
              const half = base * pos.scale * sign * 0.5;
              const x = pos.x + Math.cos(pos.angle) * half;
              const y = pos.y + Math.sin(pos.angle) * half;
              const section = Math.max(
                0,
                Math.min(2, Math.floor(x / rail.pitch)),
              );
              const u = Math.max(
                0,
                Math.min(
                  1,
                  (x - section * rail.pitch - rail.fork) /
                    (rail.flat - rail.fork),
                ),
              );
              const drawn =
                frame.heights[section] +
                (route[section] ? 1 : -1) * rail.rise * u * u * (3 - 2 * u);
              assert.ok(Math.abs(y - drawn) < 0.01);
            }
          }
        }
        if (leg < 2) {
          const end = routeFrame(rail, route, leg, 1, false);
          const start = routeFrame(rail, route, leg + 1, 0, leg === 1);
          assert.ok(
            Math.abs(end.left - start.left) < 0.001 &&
              Math.abs(end.top - start.top) < 0.001,
          );
        }
      }
    }
  }
});
