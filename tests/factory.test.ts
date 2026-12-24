import { test } from "node:test";
import assert from "node:assert/strict";
import { answer, legalPair, pairResult, type Pair } from "../src/camp/math";
import {
  bench,
  factoryCue,
  factoryHint,
  layout,
  undoFactory,
  workshopReplay,
} from "../src/camp/factory";
import { emptyCamp, newWork, route, type Work } from "../src/camp/course";
import pack from "../src/voicePack.json";

test("the factory keeps every cube and rod when any valid first pair is chosen", () => {
  const camp = emptyCamp();
  const list = route("factory", camp);
  assert.equal(list.length, 5);
  const demo = newWork(camp, list[0], 2);
  assert.deepEqual(demo.q.nums, [36, 47, 24, 53]);
  assert.deepEqual(newWork(camp, list[3], 2).q.nums, [28, 39, 12, 61]);
  const cues = new Set<string>();
  const seen = new Set<number>();
  for (let i = 0; i < 250; i++) {
    const task = list[i % 5];
    const work = newWork(camp, task, Math.imul(i, 2654435761) >>> 0);
    const q = work.q;
    function verify(w: Work) {
      const b = bench(w, task.phase);
      const l = layout(w, b);
      const ids = [...w.pairs.flat(), ...w.selected];
      const amount = ids.reduce((s, id) => s + q.nums[id], 0);
      const keys = new Set(l.rods.map((r) => r.key));
      assert.equal(keys.size, l.rods.length);
      assert.equal(
        l.rods.reduce((s, r) => s + (r.unit === undefined ? 10 : 1), 0),
        amount,
      );
      const cue = factoryCue(w, b);
      cues.add(cue.voice);
      if (b.step !== "done") cues.add(factoryHint(b, 2).voice);
      if (cue.point !== undefined) assert.ok(b.remaining.includes(cue.point));
      if (b.packed) {
        assert.equal(
          l.targets.reduce((a, b) => a + b),
          answer(q) / 10,
        );
        assert.ok(l.targets.every((n) => n <= 10 && n >= 0));
        const counts = [0, 0];
        for (const r of l.rods) {
          assert.ok(r.row >= 0 && r.row < l.targets[r.side]);
          counts[r.side] += r.unit === undefined ? 10 : 1;
        }
        assert.deepEqual(
          counts,
          l.targets.map((n) => 10 * n),
        );
      }
      return keys;
    }
    verify(work);
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) {
        if (!legalPair(q, a, b)) continue;
        seen.add(pairResult(q, [a, b]));
        const pair: Pair = [a, b];
        const rest = [0, 1, 2, 3].filter((x) => !pair.includes(x)) as Pair;
        assert.ok(legalPair(q, ...rest));
        const split = { ...work, selected: [a] };
        assert.equal(bench(split, task.phase).gap, q.nums[b] % 10);
        verify(split);
        const loaded = { ...work, selected: pair };
        const joined: Work = { ...loaded, factory: "joined" };
        assert.deepEqual(verify(loaded), verify(joined));
        assert.deepEqual(undoFactory(joined), {
          ...loaded,
          factory: undefined,
        });
        const first = { ...work, pairs: [pair] };
        verify(first);
        const other = { ...first, selected: rest };
        assert.deepEqual(
          verify(other),
          verify({ ...other, factory: "counted" }),
        );
        const complete = { ...work, pairs: [pair, rest] };
        const packed: Work = { ...complete, factory: "packed" };
        assert.deepEqual(verify(complete), verify(packed));
        const done = { ...packed, done: true };
        verify(done);
        const replay = workshopReplay(done);
        assert.deepEqual(replay.at(-1)!.work.pairs, [pair, rest]);
        replay.forEach((f) => {
          if (f.voice) cues.add(f.voice);
        });
      }
  }
  assert.ok([...seen].some((n) => n > 100));
  for (let n = 10; n <= 160; n += 10) cues.add("brickN" + n);
  for (const cue of cues) assert.ok(Object.hasOwn(pack.cues, cue), cue);
});
