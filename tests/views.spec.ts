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
