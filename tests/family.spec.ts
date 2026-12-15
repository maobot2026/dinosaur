import { test, expect, type Page } from "@playwright/test";
import { saveOf } from "./toys";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function parents(p: Page) {
  await button(p, "设置").tap();
  await p.locator(".hold").press("Enter", { delay: 1050 });
  await expect(p.getByRole("dialog")).toHaveAccessibleName("爸爸观察站");
}
async function openTrial(p: Page) {
  await parents(p);
  await button(p, "爸爸试玩 · 解锁全部关卡").tap();
}
async function choose(p: Page, level: number, step = 0) {
  await button(p, "第 " + (step + 1) + " 个挑战").tap();
  await p.locator(".trial-menu section button").nth(level).tap();
  await expect(p.locator(".arcade")).toHaveAttribute(
    "data-stage",
    String(step),
  );
}
test("trial activates every game and the hidden challenge without overwriting an ongoing session", async ({
  page: p,
}) => {
  await p.goto("./");
  await button(p, "开始冒险").tap();
  const original = await saveOf(p);
  await openTrial(p);
  await expect(p.locator(".trial-menu section button:enabled")).toHaveCount(20);
  await choose(p, 18, 2);
  await p.locator(".mz-source").tap();
  await p.locator(".mz-mirror:not(.mz-fixed)").first().tap();
  await button(p, "试玩选关").tap();
  await choose(p, 16);
  await expect(p.locator("button.mz-mirror")).toHaveCount(1);
  await p.locator(".mz-source").tap();
  await expect(p.locator(".mz-pulse")).toBeVisible();
  await p.locator("button.mz-mirror").tap();
  await expect(p.locator(".toy-win")).toBeVisible();
  await button(p, "返回地图").tap();
  await button(p, "火山遗迹").tap();
  await expect(p.locator(".stops button:enabled")).toHaveCount(4);
  await button(p, "关闭").tap();
  await button(p, "试玩选关").tap();
  await button(p, "第 3 个挑战").tap();
  await button(p, "水晶宝箱").tap();
  await expect(p.locator(".chests")).toBeVisible();
  await button(p, "返回地图").tap();
  await button(p, "退出试玩").tap();
  expect(await saveOf(p)).toEqual(original);
  await button(p, "继续冒险").tap();
  await expect(p.locator(".rr-engine")).toBeVisible();
  await openTrial(p);
  await choose(p, 19, 2);
  await p.reload();
  await expect(button(p, "继续冒险")).toBeVisible();
  expect(await saveOf(p)).toEqual(original);
});
test("progress management needs an uninterrupted hold, resets work from a paused game and survive reload", async ({
  page: p,
}) => {
  await p.goto("./");
  await button(p, "开始冒险").tap();
  const original = await saveOf(p);
  await parents(p);
  await button(p, "进度管理").tap();
  await button(p, "重置全部游戏进度").tap();
  await button(p, "长按 2 秒确认").tap();
  await button(p, "取消").tap();
  expect(await saveOf(p)).toEqual(original);
  await button(p, "重置全部游戏进度").tap();
  const box = await button(p, "长按 2 秒确认").boundingBox();
  await p.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await p.mouse.down();
  await expect(button(p, "回到岛上")).toBeVisible();
  await p.mouse.up();
  await p.reload();
  await expect(button(p, "开始冒险")).toBeVisible();
  expect((await saveOf(p)).sessions).toEqual({});
  await expect(p.locator(".counter").first()).toHaveText("0/60");
});
test("a clue runs the story immediately and an incorrect guess is replaceable", async ({
  page: p,
}) => {
  await p.goto("./");
  await button(p, "火山遗迹").tap();
  await p.locator(".stops button").nth(1).tap();
  await expect(button(p, "播放故事")).toHaveCount(0);
  await p.locator('[data-move="frame1"]').tap();
  const start = Number(
    (await p.locator(".mz-reel strong").first().innerText()).trim(),
  );
  const end = Number(
    (await p.locator(".mz-reel strong").last().innerText()).trim(),
  );
  await p.locator(".mz-clues button").filter({ hasText: "送出" }).tap();
  await expect(p.locator(".mz-storyline")).toBeVisible();
  await expect(p.locator(".mz-crop b")).toContainText("回放");
  await expect(p.locator(".mz-clues button").first()).toBeEnabled();
  await p
    .locator(".mz-clues button")
    .filter({ hasText: "收到" })
    .filter({ hasText: String(end - start) })
    .tap();
  await expect(p.locator(".toy-win")).toBeVisible();
  expect((await saveOf(p)).history.at(-1)?.result).toBe("retry");
});

test("the crane moves stock at contact, pauses in settings and can undo an unload", async ({
  page: p,
}) => {
  await p.goto("./");
  await button(p, "水晶港口").tap();
  await p.locator(".stops button").first().tap();
  const yard = p.locator(".hb-yard"),
    rows = p.locator(".hb-cargo-count b");
  await expect(rows).toHaveCount(2);
  const [dock, ship] = (await rows.allTextContents()).map(Number);
  await p.locator('[data-move="one0"]').tap();
  await expect(yard).toHaveAttribute("aria-busy", "true");
  await expect(rows.first()).toHaveText(String(dock));
  await button(p, "设置").tap();
  const atPause = await saveOf(p);
  await p.waitForTimeout(650);
  expect(await saveOf(p)).toEqual(atPause);
  await button(p, "关闭").tap();
  await expect(yard).toHaveAttribute("aria-busy", "false");
  await expect(p.locator(".hb-slung")).toBeVisible();
  await expect(rows.first()).toHaveText(String(dock - 1));
  await p.locator('[data-move="drop1"]').tap();
  await expect(yard).toHaveAttribute("aria-busy", "true");
  await expect(rows.last()).toHaveText(String(ship));
  await expect(yard).toHaveAttribute("aria-busy", "false");
  await expect(rows.last()).toHaveText(String(ship + 1));
  await expect(p.locator(".hb-slung")).toHaveCount(0);
  await button(p, "后退一步").tap();
  await expect(rows.last()).toHaveText(String(ship));
  await expect(p.locator(".hb-slung")).toBeVisible();
  // The ship bobs continuously. Aim at its current center without waiting for it to stop.
  const shipBox = await p.locator(".hb-vessel").boundingBox();
  await p.locator(".hb-slung").hover();
  await p.mouse.down();
  await p.mouse.move(
    shipBox!.x + shipBox!.width / 2,
    shipBox!.y + shipBox!.height / 2,
    { steps: 14 },
  );
  await p.mouse.up();
  await expect(yard).toHaveAttribute("aria-busy", "true");
  await expect(rows.last()).toHaveText(String(ship + 1));
  await button(p, "重新开始").tap();
  await expect(rows.first()).toHaveText(String(dock));
  await expect(p.locator(".hb-slung")).toHaveCount(0);
  const loose = p
    .locator(".hb-berth")
    .first()
    .locator(".hb-stack:not(.hb-projection) .hb-loose img");
  await p.locator('[data-move="split0"]').tap();
  await expect(yard).toHaveAttribute("data-phase", "split");
  await expect(loose).toHaveCount(19);
  await p.locator('[data-move="pack0"]').tap();
  await expect(yard).toHaveAttribute("data-phase", "pack");
  await expect(loose).toHaveCount(9);
  await expect(rows.first()).toHaveText(String(dock));
});

test("dragging chooses a branch, pours water, digs a path and selects a fruit pair", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  await button(p, "开始冒险").tap();
  await p.locator(".rr-engine").dragTo(p.locator('[data-move="up"]'));
  await expect(p.locator(".toy-win")).toBeVisible();
  await button(p, "返回地图").tap();
  await button(p, "水晶港口").tap();
  await p.locator(".stops button").nth(1).tap();
  await p
    .locator('[data-move="tank0"]')
    .dragTo(p.locator('[data-move="tank1"]'));
  await expect(p.locator(".toy-win")).toBeVisible();
  await button(p, "返回地图").tap();
  await button(p, "彩虹矿山").tap();
  await p.locator(".stops button").nth(1).tap();
  await p.locator('[data-move="dig0"]').dragTo(p.locator('[data-move="dig1"]'));
  expect((await saveOf(p)).sessions[1].moves).toEqual(["dig1"]);
  await button(p, "后退一步").tap();
  await p.locator('[data-move="dig1"]').dragTo(p.locator('[data-move="dig2"]'));
  expect((await saveOf(p)).sessions[1].moves).toEqual(["dig1", "dig2"]);
  await button(p, "返回地图").tap();
  await button(p, "恐龙孵化谷").tap();
  await p.locator(".stops button").nth(1).tap();
  await p
    .locator('[data-move="leaf0"]')
    .dragTo(p.locator('[data-move="leaf1"]'));
  expect((await saveOf(p)).sessions[9].moves).toEqual(["leaf0", "leaf1"]);
});
