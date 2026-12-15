import type { ComponentType } from "react";
export type Round = {
  level: number;
  step: number; // 0,1,2
  advanced: boolean;
  seed: number; // positive integer
  difficulty: number; // 0,1,2
};
export type Board = {
  guide: string | undefined; // next usable control from here, or undo if trapped
  speech: string; // recorded numerical prompt for this challenge
  goal: string; // short current mission, shown in HUD, <=22 Chinese chars
  math: string; // current numerical relationship, shown under goal
  hint: string; // short, contextual clue for dad
  solved: boolean;
  solution: string[]; // actions to win from INITIAL state, for tests and demo
  feedback?: string; // optional brief corrective feedback after mistaken move
  mistake?: boolean; // true only when most recent move is a math mistake
};
export type ToyProps<T extends Board> = {
  round: Round;
  board: T;
  moves: string[];
  act: (move: string, ...more: string[]) => void;
  travel: { current: number }; // camera position in screen widths
  buddy: number;
  help: boolean; // contextual hint requested, highlight relevant object
  muted: boolean;
  reduced: boolean;
};
export type Toy<T extends Board = Board> = {
  play: (round: Round, moves: string[]) => T;
  Scene: ComponentType<ToyProps<T>>;
};
export function defineToy<T extends Board>(
  play: Toy<T>["play"],
  Scene: Toy<T>["Scene"],
): Toy {
  return { play, Scene: Scene as ComponentType<ToyProps<Board>> };
}
export function random(seed: number) {
  let x = seed;
  return (min: number, max: number) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return min + Math.floor((x / 4294967296) * (max - min + 1));
  };
}
