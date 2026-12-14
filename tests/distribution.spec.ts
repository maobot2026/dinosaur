import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const file = resolve("play/小宝的恐龙岛.html");
test("packaged file plays offline without any network requests", async ({
  page,
  context,
}) => {
  test.skip(!existsSync(file), "npm run offline to test exported game");
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) issues.push(req.url());
  });
  // WebKit's offline switch also disables file:// navigations. Block network protocols only.
  await context.route(/^https?:/, (route) =>
    route.abort("internetdisconnected"),
  );
  await page.goto(pathToFileURL(file).href);
  await expect(page.locator(".island")).toBeVisible();
  await page.getByText("开始冒险").tap();
  await page.locator('[data-move="up"]').tap();
  await expect(page.getByText("下一步")).toBeVisible();
  await page.getByRole("button", { name: "返回地图" }).tap();
  await page.getByRole("button", { name: "瀑布峡谷" }).tap();
  await page.locator(".stops button").first().tap();
  const plank = page.locator(".ct-spare").first();
  await plank.dragTo(page.locator(".ct-stage"), {
    targetPosition: { x: 310, y: 170 },
  });
  await expect(page.locator(".ct-laid")).toHaveCount(1);
  await page
    .locator("img")
    .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  expect(issues).toEqual([]);
});

test("compact devices keep the prompt, mirror controls, help and reset separate", async ({
  page,
}, info) => {
  await page.goto("./");
  await page.getByRole("button", { name: "火山遗迹" }).tap();
  await page.locator(".stops button").first().tap();
  for (const [width, height] of [
    [820, 1180],
    [1180, 820],
    [375, 667],
    [667, 375],
    [390, 844],
    [1024, 680],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator(".mz-portal").waitFor();
    const collisions = await page.evaluate(() => {
      const rect = (s: string) =>
        document.querySelector(s)!.getBoundingClientRect();
      const header = rect(".playbar"),
        task = rect(".toy-task"),
        errors: string[] = [];
      for (const control of document.querySelectorAll(
        ".arena button,.playbar button",
      )) {
        const box = control.getBoundingClientRect();
        if (
          box.left < -0.5 ||
          box.right > innerWidth + 0.5 ||
          box.top < 0 ||
          box.bottom > innerHeight + 0.5
        )
          errors.push("screen " + control.getAttribute("aria-label"));
        if (control.closest(".arena") && box.top < header.bottom - 0.5)
          errors.push("header");
        if (
          control.closest(".toy-tools") &&
          box.left < task.right &&
          box.bottom > task.top &&
          box.top < task.bottom
        )
          errors.push("task");
        if (
          !control.contains(
            document.elementFromPoint(
              box.x + box.width / 2,
              box.y + box.height / 2,
            ),
          )
        )
          errors.push("covered " + control.getAttribute("aria-label"));
      }
      return errors;
    });
    expect.soft(collisions, width + "x" + height).toEqual([]);
    await page.screenshot({ path: info.outputPath("screen" + width + ".png") });
    expect.soft(collisions, width + "x" + height).toEqual([]);
  }
});
