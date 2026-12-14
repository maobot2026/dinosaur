import { test } from "node:test";
import assert from "node:assert/strict";
import { playTrain } from "../src/toys/RailLogic";
import {
  applyMove,
  changeSession,
  enterToy,
  advanceToy,
  unlocked,
  names,
  toyAt,
  validSession,
} from "../src/toys/adventure";
import {
  load,
  KEY,
  collection,
  openLevel,
  nextLevel,
  nextChallenge,
} from "../src/journal";
import { playBridge, playDig, playJump } from "../src/toys/ConstructionLogic";
import { balancePlay, cranePlay, waterPlay } from "../src/toys/HarborRules";
import { fruitGame, timeGame, lightGame } from "../src/toys/MysteryLogic";
import voicePack from "../src/voicePack.json";
const storage = (record: unknown) =>
  ({
    getItem: (k: string) => (k === KEY ? JSON.stringify(record) : null),
  }) as Storage;

test("a passenger route always has a feasible journey, including mixed signs and reversals", () => {
  for (const advanced of [false, true])
    for (const step of [0, 1, 2])
      for (let i = 1; i <= 500; i++) {
        const r = {
          level: advanced ? 2 : 0,
          advanced,
          step,
          difficulty: i % 3,
          seed: i * 734897,
        };
        const b = playTrain(r, []);
        assert.equal(b.solved, false);
        assert.equal(playTrain(r, b.solution).solved, true);
        for (let n = 0; n < 2 ** b.routes.length; n++) {
          const path = b.routes.map((_, i) => ((n >> i) & 1 ? "down" : "up"));
          const journey = playTrain(r, path);
          assert.equal(journey.solved, journey.total === journey.target);
          assert.ok(journey.total > 0 && journey.total <= 30);
          assert.deepEqual(
            playTrain(r, [...path, "back"]).journey,
            journey.journey.slice(0, -1),
          );
        }
      }
});

test("all ten games have two levels and recorded speech for each role", () => {
  const files = voicePack.files;
  const cues: Record<string, number[]> = voicePack.cues;
  for (const name of names) {
    assert.equal(
      Array.from({ length: 20 }, (_, i) => toyAt(i)).filter((x) => x === name)
        .length,
      2,
    );
    for (const label of ["play", "plus", "yay", "dad"]) {
      const clip = cues[label + "-" + name];
      assert.ok(clip, name);
      assert.ok(files[clip[0]].startsWith(label === "dad" ? "dad-" : "guide-"));
    }
  }
});

test("progress, earned friends, settings and ongoing old games survive moves and reloads", () => {
  const v2 = openLevel(
    load(storage({ version: 2, done: [4], voice: false, gems: ["4-0"] })),
    8,
  );
  let s = load(storage({ ...v2, sessions: undefined }));
  const oldRun = JSON.parse(JSON.stringify(v2.runs[8]));
  assert.equal(s.voice, false);
  assert.deepEqual(enterToy(s, 8).runs[8], oldRun);
  assert.ok(unlocked(s, 1) && !unlocked(s, 2) && unlocked(s, 6));
  assert.deepEqual(enterToy(s, 2), s);
  for (let replay = 0; replay < 2; replay++) {
    s = enterToy(s, 0);
    for (let i = 0; i < 3; i++) {
      const r = s.sessions[0];
      assert.equal(r.step, i);
      assert.equal(validSession(r, 0), true);
      if (i === 0) {
        s = applyMove(s, ["down"], playTrain(r, ["down"]));
        assert.equal(s.sessions[0].attempts, 1);
        s = changeSession(s, { moves: [] });
      } else s = changeSession(s, { hint: i });
      const path = playTrain(r, []).solution;
      s = applyMove(s, path, playTrain(r, path));
      assert.equal(applyMove(s, path, playTrain(r, path)), s);
      s = load(storage(s));
      assert.equal(s.sessions[0].solved, true);
      s = advanceToy(s);
    }
    assert.deepEqual(s.done, [4, 0]);
    assert.deepEqual(s.gems, ["4-0", "toy-0"]);
    assert.equal(collection(s).length, 3);
    assert.deepEqual(
      s.history.slice(-3).map((h) => h.result),
      ["retry", "hint", "demo"],
    );
    assert.deepEqual(s.runs[8], oldRun);
  }
});

test("every guided path can finish and has recorded numerical prompts across difficulties", () => {
  const games = {
    train: playTrain,
    dig: playDig,
    bridge: playBridge,
    jump: playJump,
    balance: balancePlay,
    fruit: fruitGame,
    crane: cranePlay,
    water: waterPlay,
    light: lightGame,
    time: timeGame,
  };
  for (let level = 0; level < 20; level++)
    for (let step = 0; step < 3; step++)
      for (let i = 1; i <= 24; i++) {
        const r = {
          level,
          step,
          seed: 792683 * i,
          advanced: level % 4 >= 2,
          difficulty: i % 3,
        };
        const game = games[toyAt(level)];
        const path: string[] = [];
        let board = game(r, path);
        while (!board.solved && path.length < 40) {
          assert.ok(Object.hasOwn(voicePack.cues, board.speech), board.speech);
          assert.ok(board.guide, JSON.stringify({ r, path }));
          path.push(board.guide);
          board = game(r, path);
        }
        assert.ok(board.solved, JSON.stringify({ r, path }));
      }
});

test("guidance accepts other routes and avoids pointing to unaffordable blocks", () => {
  const r = { level: 2, step: 1, seed: 2, advanced: true, difficulty: 1 };
  const train = playTrain(r, ["up"]);
  assert.equal(train.total, 11);
  assert.equal(train.target, 12);
  assert.notEqual(train.guide, "back");
  const second = playTrain(r, ["up", train.guide]);
  assert.equal(second.total, 17);
  assert.ok(playTrain(r, ["up", train.guide, second.guide]).solved);
  const dig = playDig(
    { ...r, level: 3, seed: 1 },
    [5, 6, 1, 2, 3, 4, 9, 14].map((i) => "dig" + i),
  );
  assert.equal(dig.guide, undefined);
  assert.match(dig.hint, /撤回/);
  const fruit = fruitGame({ ...r, level: 11 }, ["look"]);
  assert.match(fruit.guide!, /^leaf/);
});

test("playing games out of order skips completed stages and ignores malformed history", () => {
  const s = load(
    storage({
      version: 2,
      active: 5,
      done: [5],
      history: [{ skill: "sub", time: 1 }],
    }),
  );
  assert.equal(s.history.length, 0);
  assert.equal(nextLevel(s), 4);
  assert.equal(nextChallenge({ ...s, active: 4, done: [4, 5] }), 6);
  assert.equal(nextChallenge({ ...s, active: 19, done: [16, 17, 18, 19] }), 0);
});
