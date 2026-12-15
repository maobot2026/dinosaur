import type { Entry, Skill } from "../gameLogic";
import type { Journal } from "../journal";
import type { Board, Round } from "./types";
import { lightGame, timeGame } from "./MysteryLogic";

export const names = [
  "train",
  "dig",
  "bridge",
  "jump",
  "balance",
  "fruit",
  "crane",
  "water",
  "light",
  "time",
] as const;
export type ToyName = (typeof names)[number];
export function toyAt(level: number): ToyName {
  return names[Math.floor(level / 4) * 2 + (level % 2)];
}
const subjects: Record<ToyName, Skill> = {
  train: "rail",
  dig: "sub",
  bridge: "bridge",
  jump: "rail",
  balance: "missing",
  fruit: "add",
  crane: "add",
  water: "share",
  light: "chain",
  time: "reverse",
};
function skillFor(name: ToyName, r: Round): Skill {
  if (name === "crane" && r.advanced) return "sub";
  if (name === "water" && !(r.advanced && r.step === 2)) return "bridge";
  if (name === "light" && !r.advanced) return r.step === 0 ? "add" : "rail";
  if (name === "time" && !r.advanced) return "missing";
  if (name === "train" && r.advanced) return "chain";
  return subjects[name];
}
export type Session = Round & {
  moves: string[];
  hint: number;
  attempts: number;
  solved: boolean;
  restarts: number;
};
export function validSession(run: Session | undefined, level: number) {
  return (
    !!run &&
    run.level === level &&
    [0, 1, 2].includes(run.step) &&
    run.advanced === level % 4 >= 2 &&
    [0, 1, 2].includes(run.difficulty) &&
    Number.isSafeInteger(run.seed) &&
    Array.isArray(run.moves) &&
    run.moves.every((x) => typeof x === "string") &&
    typeof run.solved === "boolean" &&
    Number.isInteger(run.hint) &&
    Number.isInteger(run.attempts) &&
    Number.isInteger(run.restarts)
  );
}

export function unlocked(s: Journal, level: number) {
  return (
    Number.isInteger(level) &&
    level >= 0 &&
    level < 20 &&
    (s.trial ||
      level % 4 < 2 ||
      s.done.includes(level - 2) ||
      s.done.includes(level) ||
      !!s.runs[level] ||
      !!s.sessions[level])
  );
}
export function startStage(s: Journal, level: number, step = 0): Journal {
  const name = toyAt(level);
  const last = s.history
    .filter((row) => row.key.startsWith(name + "/"))
    .slice(-5);
  const support =
    last.length >= 2 &&
    last
      .slice(-2)
      .every((row) => row.result === "demo" || row.result === "hint");
  const difficulty = support
    ? 0
    : last.length === 5 &&
        last.filter((row) => row.result === "solo").length >= 4
      ? 2
      : 1;
  const session: Session = {
    level,
    step,
    advanced: level % 4 >= 2,
    difficulty,
    seed: 1 + Math.floor(Math.random() * 0x7ffffffe),
    solved: false,
    attempts: 0,
    hint: 0,
    restarts: 0,
    moves: [],
  };
  return { ...s, active: level, sessions: { ...s.sessions, [level]: session } };
}
export function enterToy(s: Journal, level: number): Journal {
  if (!unlocked(s, level)) return s;
  const r = s.sessions[level];
  // Before automatic validation a child could save a correct clue or beam
  // while still waiting for the final button or the second mirror.
  if (
    r &&
    !r.solved &&
    r.moves.length &&
    (level === 16 || toyAt(level) === "time")
  ) {
    const board = level === 16 ? lightGame(r, r.moves) : timeGame(r, r.moves);
    if (board.solved) return applyMove({ ...s, active: level }, r.moves, board);
  }
  if (s.runs[level] || r) return { ...s, active: level };
  return startStage(s, level);
}
export function changeSession(s: Journal, patch: Partial<Session>): Journal {
  const r = s.sessions[s.active];
  if (!r || r.solved) return s;
  return { ...s, sessions: { ...s.sessions, [s.active]: { ...r, ...patch } } };
}
export function applyMove(s: Journal, moves: string[], board: Board): Journal {
  const level = s.active,
    r = s.sessions[level];
  if (!r || r.solved) return s;
  const next = changeSession(s, {
    moves,
    attempts: r.attempts + Number(!!board.mistake),
    solved: board.solved,
  });
  if (!board.solved) return next;
  const name = toyAt(level);
  const entry: Entry = {
    skill: skillFor(name, r),
    level,
    time: Date.now(),
    key: [name, level, r.step, r.seed].join("/"),
    extra: false,
    result:
      r.hint >= 2 ? "demo" : r.hint ? "hint" : r.attempts ? "retry" : "solo",
  };
  const gems =
    r.step === 2 ? Array.from(new Set([...s.gems, "toy-" + level])) : s.gems;
  return { ...next, history: [...s.history, entry].slice(-2000), gems };
}
export function advanceToy(s: Journal): Journal {
  const level = s.active,
    r = s.sessions[level];
  if (!r?.solved) return s;
  if (r.step < 2) return startStage(s, level, r.step + 1);
  const sessions = { ...s.sessions };
  delete sessions[level];
  return { ...s, sessions, done: Array.from(new Set([...s.done, level])) };
}
export function toyReport(s: Journal, now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  return names
    .map((name, i) => {
      const rows = s.history.filter(
        (e) => e.time >= start.getTime() && e.key.startsWith(name + "/"),
      );
      return {
        name,
        level: Math.floor(i / 2) * 4 + (i % 2),
        total: rows.length,
        independent: rows.filter(
          (e) => e.result === "solo" || e.result === "retry",
        ).length,
        improved: rows.some(
          (e, j) =>
            e.result === "solo" &&
            rows
              .slice(0, j)
              .some((x) => x.result === "hint" || x.result === "demo"),
        ),
      };
    })
    .filter((x) => x.total);
}
