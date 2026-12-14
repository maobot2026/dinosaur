import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import {
  alternate,
  generate,
  lockPuzzle,
  solutions,
  skills,
  type Entry,
  type Puzzle,
  type Skill,
} from "../src/gameLogic";
import { dinos, regions, zoneOf } from "../src/catalog";
import { questionCues, hintCues, feedbackCues } from "../src/narration";
import voicePack from "../src/voicePack.json";

const cues: Record<string, number[]> = voicePack.cues;
function verify(keys: string[], voice = "guide") {
  assert.ok(keys.length > 0);
  for (const key of keys) {
    assert.ok(cues[key], "No speech for " + key);
    assert.ok(voicePack.files[cues[key][0]].startsWith(voice + "-"), key);
  }
}

test("every clip lies inside an existing mono 48kbps pack and avoids the next clip", () => {
  const lengths = voicePack.files.map(
    (file) => statSync("public/voices/" + file).size / 6,
  );
  const end = lengths.map(() => 0);
  for (const [key, [file, start, duration]] of Object.entries(cues)) {
    assert.ok(
      start >= end[file] && duration > 350 && start + duration <= lengths[file],
      key,
    );
    end[file] = start + duration;
  }
  assert.ok(end.every((n) => n > 0));
  for (const [name, , , fact] of dinos)
    verify([name + "，" + fact, `新朋友${name}来啦！`]);
  for (const { levels } of regions)
    for (const title of levels) verify([title + "，挑战成功！"]);
  for (const station of [0, 38, 100])
    verify(feedbackCues(`到了 ${station} 站，走到目标右边啦。`));
  verify([
    "恐龙岛大团圆！",
    "宝箱打开啦！",
    "我们出发吧！",
    "挑战成功！",
    "won0",
    "won1",
    "won2",
    "stepWon",
    "bonus",
  ]);
});

test("the opening ride asks a question and saves the answer for the demo", () => {
  const q = generate(0, 0, []);
  const mode = { seeking: false };
  assert.deepEqual(questionCues(q, 0, mode, true), [
    "welcome",
    "firstRide",
    "tickets",
  ]);
  assert.deepEqual(hintCues(q, 1, mode), ["forward"]);
  assert.deepEqual(hintCues(q, 2, mode), ["ahead20"]);
  assert.deepEqual(hintCues(q, 3, mode), ["railExample", "distance"]);
  assert.deepEqual(hintCues(q, 4, mode), [
    "from38",
    "add20",
    "add7",
    "equals65",
  ]);
});

test("all difficulty bands use guide questions and four dad hints, including alternate and split modes", () => {
  function checkVoice(
    q: Puzzle,
    zone: number,
    mode: { seeking: boolean; split?: 1 | 2 },
  ) {
    verify(questionCues(q, zone, mode, true));
    for (let stage = 1; stage <= 4; stage++)
      verify(hintCues(q, stage, mode), "dad");
    const spoken = hintCues(q, 4, mode).map((key) => key.replace(/^\D+/, ""));
    assert.deepEqual(spoken, q.hints[3].match(/\d+/g));
  }
  for (const skill of Object.keys(skills) as Skill[]) {
    const entry: Entry = {
      skill,
      level: 0,
      result: "solo",
      key: "previous",
      extra: false,
      time: 0,
    };
    for (const history of [
      [],
      Array(2).fill({ ...entry, result: "retry" }),
      Array(5).fill(entry),
    ]) {
      for (let i = 0; i < 200; i++) {
        const level =
          skill === "share"
            ? 20
            : skill === "rail"
              ? i % 4
              : skill === "bridge"
                ? 4 + (i % 4)
                : i % 20;
        const q = generate(level, 1, history, skill);
        const zone = zoneOf(level);
        checkVoice(q, zone, { seeking: false });
        if (q.cards.length)
          checkVoice(alternate(q, solutions(q)[0]), zone, { seeking: true });
        if (skill === "chain" || skill === "reverse") {
          checkVoice(lockPuzzle(q, false), zone, { seeking: false, split: 1 });
          checkVoice(lockPuzzle(q, true), zone, { seeking: false, split: 2 });
        }
      }
    }
  }
});
