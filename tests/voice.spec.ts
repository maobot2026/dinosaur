import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import voicePack from "../src/voicePack.json" with { type: "json" };
const { cues } = voicePack;

declare global {
  interface Window {
    speechEvents: number[];
    liveClips: Set<AudioBufferSourceNode>;
  }
}

// Observe real, decoded buffers on both engines without needing a speaker.
async function trackAudio(page: Page) {
  await page.addInitScript(() => {
    window.speechEvents = [];
    window.liveClips = new Set();
    const proto = AudioBufferSourceNode.prototype;
    // Disconnected nodes in WebKit may never fire "ended" when stopped
    // before their scheduled start. Observe the actual output connection.
    const disconnect = proto.disconnect;
    proto.disconnect = function (
      this: AudioBufferSourceNode,
      ...args: unknown[]
    ) {
      Reflect.apply(disconnect, this, args);
      window.liveClips.delete(this);
    };
    const start = proto.start;
    proto.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      if (
        !this.buffer ||
        this.context.state !== "running" ||
        duration === undefined
      )
        return;
      window.speechEvents.push(Math.round(duration * 1000));
      window.liveClips.add(this);
      this.addEventListener("ended", () => window.liveClips.delete(this));
    };
    if (window.speechSynthesis)
      window.speechSynthesis.speak = () => window.speechEvents.push(-1);
  });
}

for (const offline of [false, true]) {
  test(
    (offline ? "offline" : "Pages") +
      " plays recorded questions, switches to dad, and stops on close",
    async ({ page }) => {
      const path = resolve("play/小宝的恐龙岛.html");
      test.skip(
        offline && !existsSync(path),
        "Run npm run offline to test exported audio",
      );
      await trackAudio(page);
      if (offline)
        await page.route(/^https?:/, (route) =>
          route.abort("internetdisconnected"),
        );
      await page.goto(offline ? pathToFileURL(path).href : "./");
      const tap = (name: string) =>
        page.getByRole("button", { name, exact: true }).tap();
      const played = () => page.evaluate(() => window.speechEvents);
      const live = () => page.evaluate(() => window.liveClips.size);
      await tap("开始冒险");
      const intro = [cues["play-train"][2], cues["riders10"][2]];
      await expect.poll(played).toEqual(intro);
      await tap("爸爸对讲机");
      await expect.poll(played).toEqual([...intro, cues["dad-train"][2]]);
      await expect.poll(live).toBe(1);
      await tap("重听提示");
      await expect
        .poll(played)
        .toEqual([...intro, cues["dad-train"][2], cues["dad-train"][2]]);
      await tap("我来试试");
      await expect.poll(live).toBe(0);
      await tap("重听题目");
      await expect.poll(live).toBe(2);
      await tap("返回地图");
      await expect.poll(live).toBe(0);
      await tap("设置");
      await page.getByRole("switch", { name: /语音陪伴/ }).tap();
      await tap("关闭");
      const before = await played();
      await tap("继续冒险");
      await tap("爸爸对讲机");
      await expect(page.getByRole("button", { name: "重听提示" })).toHaveCount(
        0,
      );
      await tap("我来试试");
      expect(await played()).toEqual(before);
    },
  );
}
