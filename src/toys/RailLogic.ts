import { random, type Round } from "./types";
const label = (n: number) => (n < 0 ? "−" + -n : "+" + n);

// Each platform has two sidings. Board the passengers on the chosen siding.
// Pick the destinations from one valid trip, accepting any equivalent trip.
export function playTrain(
  { advanced, step, difficulty, seed }: Round,
  moves: string[],
) {
  const roll = random(seed);
  const start = advanced
    ? roll(16, 19)
    : step === 0
      ? 8
      : step === 1
        ? roll(7, 9)
        : roll(16, 19);
  const toTen = 10 - (start % 10);
  const increments = advanced
    ? step === 0
      ? [toTen + 3, -roll(4, 6)]
      : [-roll(3, 5), roll(5, 6), step === 1 ? -roll(3, 5) : roll(2, 4)]
    : step === 0
      ? [2]
      : [toTen, roll(2, 3 + difficulty)];
  const solution: string[] = [];
  const routes = increments.map((v, i) => {
    const side = step === 0 && i === 0 ? 0 : roll(0, 1);
    const offset = roll(1, 2);
    const alternative = v < 0 ? v - offset : v + offset;
    solution.push(side === 0 ? "up" : "down");
    return side ? [alternative, v] : [v, alternative];
  });
  const target = increments.reduce((a, b) => a + b, start);
  const journey: number[] = [];
  for (const m of moves) {
    if (m === "back") journey.pop();
    else if ((m === "up" || m === "down") && journey.length < routes.length)
      journey.push(m === "up" ? 0 : 1);
  }
  const changes = journey.map((side, i) => routes[i][side]);
  const total = changes.reduce((a, b) => a + b, start);
  const end = journey.length === routes.length,
    solved = end && target === total;
  const diff = Math.abs(total - target);
  // A different track can still reach the target after a later stop.
  const canFinish = (n: number, i: number): boolean =>
    i === routes.length
      ? n === target
      : routes[i].some((delta) => canFinish(n + delta, i + 1));
  const solutionSide = end
    ? -1
    : routes[journey.length].findIndex((delta) =>
        canFinish(total + delta, journey.length + 1),
      );
  const change = routes[journey.length]?.[solutionSide];
  const hint = solved
    ? "到站了！"
    : solutionSide < 0
      ? "先倒车回到上一个岔口，换条路试试。"
      : `这站${change > 0 ? "接上" : "送下"} ${Math.abs(change)} 只，再看看车上的总数。`;
  const feedback =
    end && !solved
      ? `${total > target ? "多了" : "还差"} ${diff} 只，倒车换条路试试！`
      : undefined;
  return {
    guide: solutionSide < 0 ? "back" : solutionSide ? "down" : "up",
    speech: "riders" + target,
    start,
    target,
    total,
    journey,
    routes,
    solution,
    changes,
    solved,
    end,
    solutionSide,
    hint,
    feedback,
    mistake: !!feedback && moves.at(-1) !== "back",
    goal: solved
      ? "到站啦，乘客刚刚好！"
      : end
        ? "倒车，试试另一条路"
        : `开到终点，车上要有 ${target} 只`,
    math: end
      ? [start, ...changes.map(label), solved ? "=" : "≠", target].join(" ")
      : `车上 ${total} 只 · 还有 ${routes.length - journey.length} 站`,
  };
}
