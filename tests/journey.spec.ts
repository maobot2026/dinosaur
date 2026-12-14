import { test, expect } from "@playwright/test";
import { KEY, currentPuzzle, openLevel, type Journal } from "../src/journal";
import { regions } from "../src/catalog";
import { solutions } from "../src/gameLogic";

test("touch play, recovery, split calculations, legacy progress and parent report", async ({
  page,
}, info) => {
  test.setTimeout(95000);
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const snapshot = async (name: string) => {
    await page
      .locator("img")
      .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
    await page.screenshot({ path: info.outputPath(name + ".png") });
  };
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.url());
  });
  const state = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)!) as Journal, KEY);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem(
      "dino-rescue-math-save",
      JSON.stringify({
        roundsPlayed: 6,
        unlockedIds: ["raptor"],
        baseRewardIds: ["bridge"],
      }),
    );
  });
  await page.goto("./");
  await btn("设置").tap();
  for (const sw of await page.getByRole("switch").all()) await sw.tap();
  await btn("关闭").tap();
  expect((await state()).old.buddies).toContain(4);
  // Simulate returning with four in-flight v2 games. Finish those in place.
  let previous = await state();
  for (const level of [4, 8, 12, 16]) previous = openLevel(previous, level);
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, data),
    [KEY, JSON.stringify(previous)],
  );
  await page.reload();
  async function solve() {
    const s = await state(),
      r = s.runs[s.active],
      q = currentPuzzle(r);
    if (q.cards.length) {
      for (const i of solutions(q)[0]) await page.locator(".tile").nth(i).tap();
    } else {
      for (const digit of String(q.answer))
        await page
          .locator(".keys")
          .getByRole("button", { name: digit, exact: true })
          .tap();
    }
    await page.locator(".commit .primary").tap();
    if (r.split !== 1) await page.locator(".results").waitFor();
    else await page.getByText("第二步，", { exact: false }).waitFor();
  }
  for (const i of [1, 2, 3, 4]) {
    await btn(regions[i].name).tap();
    await page.locator(".stops button").first().tap();
    for (let step = 0; step < 3; step++) {
      if (i === 2 && step === 0) {
        await btn("+10").tap();
        await btn("+1").tap();
        await expect(btn("输入的数字")).toHaveText("11");
        await btn("清空").tap();
        for (let j = 0; j < 2; j++) {
          await btn("0").tap();
          await btn("充能").tap();
          if (!j) await expect(page.locator(".math")).toContainText("≠");
        }
        await btn("再提示").tap();
        await btn("再提示").tap();
        await btn("看演示").tap();
        await snapshot("demo");
        await btn("我来试试").tap();
        await btn("清空").tap();
      }
      if (i === 3 && step === 0) {
        await btn("9").tap();
        await btn("6").tap();
        await snapshot("cargo");
        await btn("清空").tap();
      }
      if (i === 4 && step === 2) {
        await snapshot("reverse");
        await btn("分步算").tap();
        await solve();
        await page.reload();
        await btn("继续冒险").tap();
        expect((await state()).runs[16].split).toBe(2);
        await snapshot("split");
      }
      await solve();
      if (i === 1 && step === 0) await snapshot("cross");
      if (i === 2 && step === 2) await snapshot("baby");
      await page.locator(".results .primary").tap();
    }
    await btn("回到岛上").waitFor();
    if (i === 1) await snapshot("finish");
    await btn("回到岛上").tap();
  }
  await btn("宝藏").tap();
  await btn("挑战水晶宝箱").tap();
  await page.locator(".chests button").first().tap();
  await expect(btn("输入的数字")).toHaveText("1");
  await snapshot("share");
  await btn("返回地图").tap();
  await btn("设置").tap();
  await page.locator(".hold").press("Enter", { delay: 1100 });
  await expect(page.getByRole("dialog")).toHaveAccessibleName("爸爸观察站");
  await snapshot("report");
  const final = await state();
  expect(final.history).toHaveLength(12);
  expect(final.history.at(-1)?.result).toBe("hint");
  expect(final.history.filter((e) => e.result === "demo")).toHaveLength(1);
  expect(issues).toEqual([]);
});

test("blocked storage does not prevent play", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("unavailable");
      },
    }),
  );
  await page.goto("./");
  await page.getByText("开始冒险").tap();
  await expect(page.locator(".toy-task")).toContainText("10");
  await expect(page.locator(".warning")).toBeVisible();
});
