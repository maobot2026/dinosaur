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
  const tile = page.getByRole("button", { name: "车票 +20" });
  await tile.dragTo(page.getByRole("button", { name: "位置 1" }));
  await expect(page.getByRole("button", { name: "位置 1" })).toHaveText("+20");
  await page.getByRole("button", { name: "车票 +7" }).tap();
  await page.getByText("发车").tap();
  await expect(page.getByText("下一题")).toBeVisible();
  await page
    .locator("img")
    .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  expect(issues).toEqual([]);
});

test("compact devices keep the prompt, keyboard, help and reset separate", async ({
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
    await page.locator(".keys").waitFor();
    const collisions = await page.evaluate(() => {
      const rect = (s: string) =>
        document.querySelector(s)!.getBoundingClientRect();
      const pairs = [
        [".nav strong", ".mission"],
        [".progress", ".mission"],
        [".math", ".reset"],
        [".math", ".walkie"],
        [".mission", ".object"],
      ];
      const bad = pairs.filter(([a, b]) => {
        const x = rect(a),
          y = rect(b);
        return (
          x.left < y.right &&
          x.right > y.left &&
          x.top < y.bottom &&
          x.bottom > y.top
        );
      });
      if (
        rect(".commit").bottom > innerHeight ||
        rect(".keys").bottom > innerHeight
      )
        bad.push(["screen"]);
      return bad;
    });
    await page.screenshot({ path: info.outputPath("screen" + width + ".png") });
    expect.soft(collisions, width + "x" + height).toEqual([]);
  }
});
