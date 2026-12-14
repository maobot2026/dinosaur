import { test, expect } from "@playwright/test";
import { saveOf, solveToy } from "./toys";

test("a child can switch tracks, pause, correct a route and resume", async ({
  page,
}, info) => {
  const tap = (s: string) =>
    page.getByRole("button", { name: s, exact: true }).tap();
  const shot = (name: string) =>
    page.screenshot({ path: info.outputPath(name + ".png") });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await page
    .locator(".island")
    .evaluate((img) => (img as HTMLImageElement).decode());
  await shot("map");
  await page.setViewportSize({ width: 768, height: 1024 });
  await tap("彩虹矿山");
  await expect(page.locator(".stops button:enabled")).toHaveCount(2);
  await shot("area");
  await tap("关闭");
  await tap("开始冒险");
  await expect(page.locator(".rr-stop")).toHaveCount(2);
  await tap("鸣笛");
  await tap("切换道岔");
  await tap("开车");
  await tap("停车");
  await expect(
    page.getByRole("button", { name: "继续", exact: true }),
  ).toBeVisible();
  await tap("继续");
  await expect(page.locator(".rr-arrival")).toBeVisible();
  await expect
    .poll(async () => (await saveOf(page)).sessions[0].attempts)
    .toBe(1);
  await tap("返回地图");
  await page.reload();
  await tap("继续冒险");
  await expect(page.locator(".rr-arrival")).toBeVisible();
  await tap("倒车");
  await expect(page.locator(".rr-stop")).toHaveCount(2);
  await tap("重新开始");
  await page.setViewportSize({ width: 1024, height: 768 });
  await tap("爸爸对讲机");
  await tap("带我做");
  await expect(page.locator('[data-move="up"]')).toHaveAttribute(
    "data-glow",
    "",
  );
  await shot("direction");
  await solveToy(page, 0, 0);
  await expect(page.locator(".rr-car b")).toHaveText("10");
  await shot("won");
  await tap("下一步");
  await tap("返回地图");
  await tap("恐龙图鉴");
  await shot("dex");
  await tap("关闭");
  expect(errors).toEqual([]);
});

test("memory leaves start face down and can be revisited without scoring", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "恐龙孵化谷" }).tap();
  await page.locator(".stops button").nth(1).tap();
  await solveToy(page, 9, 0);
  await page.getByText("下一步", { exact: true }).tap();
  const leaf = page.locator('[data-move="leaf0"]');
  await expect(leaf).toContainText("?");
  await leaf.tap();
  await expect(leaf).not.toContainText("?");
  await page.getByRole("button", { name: "后退一步" }).tap();
  await expect(leaf).toContainText("?");
  expect((await saveOf(page)).history).toHaveLength(1);
  await page.locator('[data-move="look"]').tap();
  await page.getByRole("button", { name: "爸爸对讲机" }).tap();
  await page.getByRole("button", { name: "带我做" }).tap();
  for (let i = 0; i < 6; i++) {
    const target = page.locator(".arena [data-glow]");
    await expect(target).toHaveAttribute("data-move", /^leaf/);
    await target.tap();
  }
  await expect(page.locator(".toy-win")).toBeVisible();
  expect((await saveOf(page)).history.at(-1)?.result).toBe("demo");
});

test("the island keeps animating after switching between all ten games", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("设置");
  for (const sw of await page.getByRole("switch").all()) await sw.tap();
  await tap("关闭");
  const frames = async () =>
    page.evaluate(async () => {
      for (let i = 0; i < 7; i++) await new Promise(requestAnimationFrame);
    });
  const webgl = await page.evaluate(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  if (webgl) await expect(page.locator(".effects canvas")).toHaveCount(1);
  for (const [index, zone] of [
    "彩虹矿山",
    "瀑布峡谷",
    "恐龙孵化谷",
    "水晶港口",
    "火山遗迹",
  ].entries()) {
    for (const i of [0, 1]) {
      await tap(zone);
      await page.locator(".stops button").nth(i).tap();
      await expect(page.locator(".arena")).toBeVisible();
      if (webgl) await expect(page.locator(".toy-land canvas")).toHaveCount(1);
      await frames();
      const level = index * 4 + i;
      if ([0, 5, 12, 13].includes(level)) {
        await solveToy(page, level, 0);
        await tap("下一步");
        await frames();
      }
      await tap("返回地图");
      await frames();
      expect(errors, zone + " " + i).toEqual([]);
    }
  }
});
