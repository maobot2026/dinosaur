import type { Puzzle } from "./gameLogic";
import type { Run } from "./journal";

type Mode = Pick<Run, "split" | "seeking">;

export function questionCues(
  q: Puzzle,
  zone: number,
  mode: Mode,
  intro = false,
): string[] {
  const { skill, start, target, parts } = q;
  if (mode.seeking) return ["another"];
  if (mode.split) {
    const reverse = skill === "reverse";
    return [
      mode.split === 1
        ? reverse
          ? "firstUndo"
          : "firstPlus"
        : reverse
          ? "thenUndo"
          : "thenMinus",
    ];
  }
  if (skill === "rail") {
    return [
      ...(intro ? ["welcome"] : []),
      ...(start === 38 && target === 65
        ? ["firstRide"]
        : ["train" + start, "station" + target]),
      "tickets",
    ];
  }
  if (skill === "bridge") {
    return [
      ...(intro ? ["cross"] : []),
      ...(start === 46 && target === 72
        ? ["firstBridge"]
        : ["length" + target, "built" + start]),
      "planks",
    ];
  }
  if (skill === "share") return ["crystals" + start, "boxes" + target, "share"];
  const opener = ["", "", "hatch", "sail", "gate"][zone];
  const cues = intro && opener ? [opener] : [];
  const lose = "minus" + (zone === 4 ? 2 : zone) + "-";
  const gain = "plus" + zone + "-";
  if (skill === "missing" && q.equation.startsWith("□")) {
    return [...cues, lose + parts[0], "leftOver" + target, "start" + zone];
  }
  cues.push("has" + zone + "-" + start);
  switch (skill) {
    case "missing":
      return [...cues, "goal" + target, "missing" + zone];
    case "reverse":
      return [
        ...cues,
        "more" + zone,
        lose + parts[0],
        "leftOver" + target,
        "find" + zone,
      ];
    case "chain":
      return [...cues, gain + parts[0], lose + -parts[1], "remains"];
    case "add":
      return [...cues, gain + (parts[0] + parts[1]), "sum"];
    case "sub":
      return [...cues, lose + (-parts[0] - parts[1]), "remains"];
  }
}

const operation = (value: number) =>
  value < 0 ? "sub" + -value : "add" + value;

// The completed equation is the fourth hint on screen. Only read that
// equation when the child explicitly requests a demonstration.
function demonstration(q: Puzzle): string[] {
  const [start, ...steps] = q.hints[3].replaceAll(" ", "").split(/(?=[+−÷=])/);
  return [
    "from" + start,
    ...steps.map((s) => {
      const op =
        s[0] === "+"
          ? "add"
          : s[0] === "−"
            ? "sub"
            : s[0] === "÷"
              ? "divide"
              : "equals";
      return op + s.slice(1);
    }),
  ];
}

export function hintCues(q: Puzzle, stage: number, mode: Mode): string[] {
  const { skill, start, target, parts } = q;
  const [step, rest] = parts;
  if (stage === 4) return demonstration(q);
  if (q.cards.length) {
    const bridge = skill === "bridge";
    if (stage === 1)
      return [
        mode.seeking
          ? "again"
          : bridge
            ? "bridge"
            : target > start
              ? "forward"
              : "back",
      ];
    if (stage === 2) {
      if (mode.seeking) return ["try", operation(step)];
      return [
        (bridge ? "lay" : step < 0 ? "behind" : "ahead") + Math.abs(step),
      ];
    }
    if (!mode.seeking && !bridge && start === 38 && target === 65 && step === 20)
      return ["railExample", "distance"];
    if (!mode.seeking && bridge && start === 46 && target === 72 && step === 20)
      return ["bridgeExample", "remaining"];
    return [
      "from" + start,
      operation(step),
      "equals" + (start + step),
      "remaining",
    ];
  }
  if (skill === "share") {
    if (stage === 1) return ["shareOne"];
    if (stage === 2) return ["round" + target];
    return ["from" + start, "each" + target];
  }
  if (!mode.split && skill === "missing") {
    if (q.equation.startsWith("□")) {
      if (stage === 1) return ["undo"];
      if (stage === 2) return ["putBack"];
      return ["from" + target, operation(step)];
    }
    if (stage === 1) return ["difference"];
    return ["from" + target, "sub" + start, ...(stage === 3 ? ["backTo"] : [])];
  }
  if (!mode.split && (skill === "chain" || skill === "reverse")) {
    const reverse = skill === "reverse";
    const from = reverse ? target : start;
    if (stage === 1) return [reverse ? "undoLast" : "steps"];
    if (stage === 2) return ["first", "from" + from, operation(step)];
    if (!reverse) return ["from" + (from + step), operation(rest)];
    return [
      "from" + from,
      operation(step),
      "equals" + (from + step),
      operation(rest),
    ];
  }
  // Split problems have the same rounding steps as one-operation questions.
  if (stage === 1) {
    if (mode.split === 1)
      return [skill === "reverse" ? "undoLast" : "splitAdd"];
    if (mode.split === 2)
      return [skill === "reverse" ? "splitUndo" : "splitSub"];
    const amount = Math.abs(step + rest);
    return [amount <= 5 ? "count" : "near" + amount];
  }
  if (stage === 2) return ["first", "from" + start, operation(step)];
  if (!rest && !mode.split) return ["from" + start, "separate"];
  return [
    "from" + start,
    operation(step),
    "equals" + (start + step),
    ...(rest ? [operation(rest)] : []),
  ];
}

export function feedbackCues(text: string) {
  const train = text.match(/^到了 (\d+) 站，(.*)。$/);
  return train
    ? ["train" + train[1], train[2].includes("右") ? "right" : "left"]
    : [text];
}
