import { test, expect, type Page } from "@playwright/test";
import { KEY } from "../src/journal";
import {
  answer,
  busSet,
  pairResult,
  solution,
  topics,
  type Topic,
  expr,
} from "../src/camp/math";
import { emptyCamp, route, startRun, type CampSave } from "../src/camp/course";
import { saveOf } from "./toys";

const tap = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).tap();
async function loadCamp(p: Page, c: CampSave, voice = false) {
  await p.addInitScript(
    ({ c, voice, key }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ version: 2, camp: c, voice, music: false }),
        );
    },
    { c, voice, key: KEY },
  );
  await p.goto("./");
  await tap(p, "决赛训练营");
}
async function typeAnswer(p: Page, n: number, exam = false) {
  for (const d of String(n)) await p.locator(`[data-key="${d}"]`).tap();
  await tap(p, exam ? "交答案" : "确认");
}
const enter = (p: Page, t: Topic) =>
  p.locator(".cc-grid button").nth(topics.indexOf(t)).tap();
const runOf = async (p: Page, t: Topic) => (await saveOf(p)).camp!.runs[t]!;
test("six toys let children try the method, undo and resume without touching adventure progress", async ({
  page: p,
}) => {
  test.setTimeout(120000);
  p.setDefaultTimeout(6500);
  const c = emptyCamp();
  const lessons = ["train", "factory", "bus", "cave", "park", "ship"] as const;
  for (const k of lessons) {
    const tasks = route(k, c);
    c.runs[k] = startRun(
      c,
      k === "bus"
        ? tasks.slice(1)
        : k === "cave"
          ? tasks.slice(-1)
          : [tasks[2]],
      24575363,
    );
  }
  await loadCamp(p, c);
  for (const t of lessons) {
    await enter(p, t);
    const r = c.runs[t]!;
    for (let i = 0; i < r.list.length; i++) {
      await expect(p.locator(".cc-room")).toHaveAttribute("data-kind", t);
      const { q } = (await runOf(p, t)).work;
      if (q.bus) {
        const b = q.bus;
        if (b.task === "select") {
          for (const n of busSet(b)) await p.locator(`[data-num="${n}"]`).tap();
          await tap(p, "选好啦");
        } else if (b.task === "ride") {
          for (let n = 0; n < Math.abs(b.start - b.rules[0][1]); n++)
            await tap(p, b.start > b.rules[0][1] ? "下车" : "上车");
          await tap(p, "发车");
        } else await typeAnswer(p, answer(q));
      } else {
        for (const pair of solution(q)) {
          const pick = (n: number) => p.locator(`[data-piece="${n}"]`).tap();
          await pick(pair[0]);
          if (t === "train" && !(await runOf(p, t)).work.pairs.length) {
            await tap(p, "退一步");
            await pick(pair[0]);
            await p.reload();
            await tap(p, "决赛训练营");
            await enter(p, t);
            expect((await runOf(p, t)).work.selected).toEqual([pair[0]]);
          }
          await pick(pair[1]);
          if (t === "factory") await tap(p, "拼成一根");
          await typeAnswer(p, pairResult(q, pair));
        }
        if (t === "ship") {
          await p.locator(".cc-dock button").tap();
          await expect(p.locator(".cc-dock")).toHaveClass(/lifted/);
        }
        if (q.place === undefined) await typeAnswer(p, answer(q));
      }
      await expect(p.locator(".cc-result")).toBeVisible();
      await tap(p, i === r.list.length - 1 ? "完成挑战" : "下一题");
    }
    await p
      .locator(".cc-panel")
      .getByRole("button", { name: "回训练营" })
      .tap();
  }
  const save = await saveOf(p);
  expect(save.camp!.history.every((a) => a.method && a.correct)).toBeTruthy();
  expect(save.history).toHaveLength(0);
  expect(save.done).toHaveLength(0);
});
test("narrated demo and audio-only signal finish, replay and pause on a phone", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await loadCamp(p, emptyCamp(), true);
  await p.locator(".cc-day").tap();
  await expect(p.locator(".cc-demo")).toBeVisible();
  for (let i = 0; i < 3; i++) await tap(p, "接着看");
  await tap(p, "我来试试");
  await expect(p.locator(".cc-wave.playing")).toBeVisible();
  await expect(p.locator(".cc-pad")).toBeVisible({ timeout: 16000 });
  const { q } = (await saveOf(p)).camp!.runs.daily!.work;
  expect(q.nums.length).toBe(2);
  await expect(p.locator(".cc-radio")).not.toContainText(expr(q.nums));
  await tap(p, "再听一次");
  await expect(p.locator(".cc-wave.playing")).toBeVisible();
  await expect(p.locator(".cc-pad")).toBeVisible({ timeout: 16000 });
  await typeAnswer(p, answer(q));
  expect((await saveOf(p)).camp!.history.at(-1)?.repeats).toBe(1);
  await tap(p, "下一题");
  await expect(p.locator(".cc-digits")).toBeVisible();
  await expect(p.locator(".cc-pad")).toBeVisible({ timeout: 8000 });
  await expect(p.locator(".cc-digits")).toHaveText("？");
});
test("the ten-question final keeps answers hidden and allows erasable handwriting", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await loadCamp(p, emptyCamp(), true);
  await enter(p, "cup");
  for (let i = 0; i < 10; i++) {
    await expect(p.locator(".cc-room")).toHaveAttribute("data-phase", "test");
    const run = await runOf(p, "cup");
    expect(run.index).toBe(i);
    const { q } = run.work;
    await expect(
      p.locator(".cc-hint,.cc-result,.cc-review,.cc-lines"),
    ).toHaveCount(0);
    if (q.bus) {
      for (const n of busSet(q.bus)) await p.locator(`[data-num="${n}"]`).tap();
      await tap(p, "交答案");
    } else {
      if (i === 4) {
        const paper = p.locator(".cc-paper svg[aria-label=草稿纸]");
        const box = (await paper.boundingBox())!;
        await p.mouse.move(box.x + 20, box.y + 35);
        await p.mouse.down();
        await p.mouse.move(box.x + 60, box.y + 80, { steps: 8 });
        await p.mouse.up();
        await expect(paper.locator("path")).toHaveCount(1);
        await tap(p, "撤回一笔");
        await expect(paper.locator("path")).toHaveCount(0);
      }
      await typeAnswer(p, i === 0 ? 0 : answer(q), true);
    }
  }
  await expect(p.locator(".cc-review h2")).toContainText("9 / 10");
  await tap(p, "回看第5题");
  await expect(p.locator(".cc-review .cc-lines span").first()).toBeVisible();
  expect((await saveOf(p)).camp!.earned).not.toContain("cup");
  await p.reload();
  expect((await saveOf(p)).camp!.lastTest).toHaveLength(10);
});
test("dad can download both sheets, adjust a setting and try a later stage in isolation", async ({
  page: p,
}) => {
  await p.goto("./");
  const parent = async () => {
    await tap(p, "设置");
    await p.locator(".hold").press("Enter", { delay: 1100 });
  };
  await parent();
  await tap(p, "决赛训练报告与设置");
  await tap(p, "50 以内");
  for (const a of await p.locator(".cc-files a").all()) {
    const response = await p.request.get((await a.getAttribute("href"))!);
    expect((await response.body()).subarray(0, 4).toString()).toBe("%PDF");
  }
  const save = await saveOf(p);
  expect(save.camp?.prefs.limit).toBe(50);
  await p.reload();
  await parent();
  await tap(p, "爸爸试玩 · 解锁全部关卡");
  await tap(p, "试玩决赛训练营");
  await enter(p, "ship");
  await tap(p, "3 · 自己做");
  await tap(p, "爸爸提示");
  await expect(p.locator(".cc-tip")).toBeVisible();
  expect(await saveOf(p)).toEqual(save);
});
