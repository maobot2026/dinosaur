import { expect, test } from "@playwright/test";
import { KEY, type Journal } from "../src/journal";
import { solutions } from "../src/gameLogic";

test("a fresh game reaches all 60 stars, the finale and 12 friends", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("设置");
  for (const sw of await page.getByRole("switch").all()) await sw.tap();
  await tap("关闭");
  await tap("开始冒险");
  for (let level = 0; level < 20; level++) {
    for (let step = 0; step < 3; step++) {
      await page.locator(".commit").waitFor();
      const state = await page.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!) as Journal,
        KEY,
      );
      const run = state.runs[level];
      expect(run.step).toBe(step);
      if (run.q.cards.length) {
        for (const id of solutions(run.q)[0])
          await page.locator(".tile").nth(id).tap();
      } else {
        for (const digit of String(run.q.answer))
          await page.locator(".keys").getByText(digit, { exact: true }).tap();
      }
      await page.locator(".commit .primary").tap();
      await tap(step === 2 ? "领取奖励" : "下一题");
    }
    if (level < 19) await tap("下一关");
  }
  await expect(page.locator(".family img")).toHaveCount(12);
  await page
    .locator(".family img")
    .evaluateAll((images) => Promise.all(images.map((i) => (i as HTMLImageElement).decode())));
  await page.screenshot({ path: info.outputPath("finale.png") });
  await tap("回到岛上");
  await page.reload();
  await expect(page.locator(".counter").first()).toHaveText("60/60");
  await expect(page.locator(".flag")).toHaveCount(5);
  await page.screenshot({ path: info.outputPath("completed.png") });
  await tap("恐龙图鉴");
  await expect(page.locator(".shelf button:enabled")).toHaveCount(12);
  expect(errors).toEqual([]);
});
