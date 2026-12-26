import test from "node:test";
import { strict as assert } from "node:assert";
import { driver, finish } from "./paths";
import { initial, order, steps } from "../src/robot";
import { blank, restore } from "../src/state";
import {
  destinations,
  Playfield,
  freshMark,
  starX,
  noInput,
} from "../src/world";

test("six panels install each of Xiaobao's parts once, with the core at step five", () => {
  assert.equal(order.length, 11);
  assert.equal(new Set(order).size, order.length);
  assert.deepEqual(steps[4].ids, ["core"]);
});
for (let id = 0; id < 4; id++) {
  test(
    destinations[id] +
      " can be finished with or without upgrades at different frame rates",
    () => {
      for (const boost of [false, true])
        for (const fps of [24, 30, 60, 120]) {
          const w = finish(id, boost, fps);
          assert.ok(w.won && w.mark.saved);
          if (w.m.plate) assert.ok(w.mark.pressed);
          if (w.m.lever) assert.ok(w.mark.switched);
        }
    },
  );
}
test("wait safely at both gaps, then hop with one tap even after releasing Right", () => {
  for (const id of [1, 3]) {
    const { w, step, wait } = driver(id);
    for (let i = 0; i < 185; i++) step(1);
    assert.ok(w.x > 5 && w.x < 6 && w.grounded);
    wait(0.5);
    step(0, true);
    wait(1.25);
    assert.ok(w.grounded && w.x > 8);
  }
});
test("falling returns the driver to the last safe checkpoint without losing the star", () => {
  const { w, wait } = driver(3);
  w.x = 6.5;
  w.grounded = false;
  w.starred = true;
  wait(0.6);
  assert.ok(w.returning);
  wait(1.3);
  assert.ok(w.grounded && w.starred);
  assert.equal(w.x, w.mark.x);
});
test("a rescued friend can finish after a reload, and the gate stays open", () => {
  const { w, forward, tapArm } = driver(0);
  forward(14.8);
  tapArm();
  assert.ok(w.mark.saved);
  const again = new Playfield(0, w.mark, initial);
  assert.equal(again.gate, 1);
  for (let i = 0; i < 120; i++) again.update(1 / 60, { ...noInput(), dir: 1 });
  assert.ok(again.won);
});
test("the gripper travels out, connects, then returns smoothly with its load", () => {
  const { w, step } = driver(2, true);
  const crate = w.items[0];
  assert.equal(w.target?.obj, crate);
  step(0, false, true);
  const track: number[] = [];
  for (let i = 0; i < 65; i++) {
    track.push(w.hand!.x);
    if (i < 24) assert.ok(!w.carried);
    step(0);
  }
  assert.equal(w.carried, crate);
  assert.ok(Math.max(...track) > 4.7);
  assert.ok(track.at(-1)! < 3.36);
  assert.ok(track.slice(1).every((v, i) => Math.abs(v - track[i]) < 0.16));
  assert.ok(crate.y > 1.32);
});
test("the optional stars can be reached with standard legs and persist independently", () => {
  const save = blank();
  for (const [id, x] of starX.entries()) {
    const { w, step, wait } = driver(id);
    if (w.m.plate) {
      w.mark.pressed = true;
      w.bridge = w.gate = 1;
    }
    w.x = x;
    w.y = w.ground(x);
    step(0, true);
    wait(1.15);
    assert.ok(w.starred);
    save.stars[id] = w.starred;
  }
  assert.deepEqual(restore(JSON.stringify(save)).stars, [
    true,
    true,
    true,
    true,
  ]);
  assert.equal(save.parts, 0);
});
test("sandbox trampoline launches and the ball can be picked up, thrown and played again", () => {
  const { w, forward, wait, tapArm } = driver(4);
  forward(10.32);
  assert.ok(!w.grounded && w.vy > 8);
  forward(22.6);
  wait(0.38);
  tapArm();
  assert.equal(w.carried?.kind, "ball");
  assert.equal(w.target?.kind, "throw");
  tapArm();
  wait(2.3);
  assert.equal(w.dunks, 1);
  assert.ok(w.items[2].y < 0.4);
  assert.equal(w.projectile, undefined);
  assert.equal(w.won, false);
});
test("save loader ignores invalid data, positions over gaps and out-of-range parts", () => {
  assert.deepEqual(restore("bad json"), blank());
  const save = blank();
  save.parts = -1;
  save.marks[1].x = 7;
  save.look.color = 99;
  save.look.spring = true;
  save.sound = false;
  const loaded = restore(JSON.stringify(save));
  assert.equal(loaded.parts, 0);
  assert.equal(loaded.look.color, 0);
  assert.equal(loaded.look.spring, true);
  assert.equal(loaded.sound, false);
  assert.deepEqual(loaded.marks[1], freshMark());
});
