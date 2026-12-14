import { type Page, expect } from "@playwright/test";
import { KEY, type Journal } from "../src/journal";
import { toyAt } from "../src/toys/adventure";
import { playTrain } from "../src/toys/RailLogic";
import { playBridge, playJump, playDig } from "../src/toys/ConstructionLogic";
import { balancePlay, cranePlay, waterPlay } from "../src/toys/HarborRules";
import { lightGame, fruitGame, timeGame } from "../src/toys/MysteryLogic";
export const games = {
  train: playTrain,
  bridge: playBridge,
  jump: playJump,
  dig: playDig,
  balance: balancePlay,
  crane: cranePlay,
  water: waterPlay,
  light: lightGame,
  fruit: fruitGame,
  time: timeGame,
};
export const saveOf = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!) as Journal, KEY);
export async function solveToy(page: Page, level: number, step: number) {
  const name = toyAt(level);
  await page.locator(`[data-game="${name}"][data-stage="${step}"]`).waitFor();
  const save = await saveOf(page);
  expect(save.active).toBe(level);
  const session = save.sessions[level];
  expect(session.step).toBe(step);
  const { solution } = games[name](session, []);
  for (const id of solution) {
    const control = page.locator(`.arena [data-move="${id}"]`);
    await control.tap({ timeout: 5000 });
  }
  await expect(page.locator(".toy-win")).toBeVisible();
  expect((await saveOf(page)).sessions[level].solved).toBeTruthy();
}
