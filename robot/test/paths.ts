import { Playfield, freshMark } from "../src/world";
import { initial } from "../src/robot";
import { strict as assert } from "node:assert";
export function driver(id: number, boost = false, fps = 60, trace = false) {
  const w = new Playfield(id, freshMark(), {
    ...initial,
    spring: boost,
    reach: boost,
    magnet: boost,
  });
  const log = () => {
    if (trace)
      console.log(
        w.id,
        w.time.toFixed(2),
        w.x.toFixed(1),
        w.y.toFixed(1),
        w.liftY.toFixed(1),
        w.mark,
        w.carried?.kind,
        w.target?.kind,
      );
  };
  const step = (dir: number, jump = false, arm = false) =>
    w.update(1 / fps, { dir, jump, arm });
  const until = (pred: () => boolean, dir = 0, max = 6) => {
    for (let i = 0; i < max * fps && !pred(); i++) step(dir);
    log();
    assert.ok(
      pred(),
      id +
        " timed out at x=" +
        w.x.toFixed(1) +
        " y=" +
        w.y.toFixed(1) +
        " " +
        JSON.stringify(w.mark),
    );
  };
  const forward = (x: number) => until(() => w.x >= x, 1);
  const jump = () => step(1, true);
  const wait = (seconds: number) => {
    for (let i = 0; i < seconds * fps; i++) step(0);
  };
  const tapArm = () => {
    step(0, false, true);
    wait(1.12);
    log();
  };
  return { w, step, until, forward, jump, wait, tapArm };
}
export function finish(id: number, boost = false, fps = 60, trace = false) {
  const { w, until, forward, jump, wait, tapArm } = driver(
    id,
    boost,
    fps,
    trace,
  );
  if (id === 1 || id === 3) {
    forward(5.27);
    jump();
    forward(8.82);
  }
  if (id === 2) {
    forward(4.42);
    wait(0.13);
    tapArm();
    assert.ok(w.carried);
    forward(8.75);
    jump();
    forward(11.9);
    until(() => w.grounded);
    tapArm();
  }
  if (id === 0 || id === 3) forward(w.m.plate! + 0.35);
  if (w.m.lift) {
    forward(w.m.lift[0] - 0.72);
    wait(0.2);
    until(() => w.liftY < 0.46);
    forward(w.m.lift[0] + 1.1);
    until(() => w.liftY > w.m.lift![2] - 0.17);
    forward(w.m.lever! - 1.55);
    wait(0.22);
    tapArm();
  }
  forward(w.m.friend! - 1.85);
  wait(0.21);
  tapArm();
  assert.ok(w.mark.saved);
  forward(w.m.end - 0.45);
  assert.ok(w.won);
  return w;
}
