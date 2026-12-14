import { Application, Graphics, Sprite, Texture } from "pixi.js";
import { art } from "./catalog";

// A single animated world behind the interactive layer. The static backdrop
// stays visible until the texture has decoded and on devices without WebGL.
export async function scenery(
  host: HTMLDivElement,
  name: string,
  zone: number,
  signal: AbortSignal,
  travel: { current: number },
) {
  const image = new Image();
  image.src = art("scene" + zone);
  await image.decode();
  if (signal.aborted) return;
  const app = new Application();
  await app.init({
    resizeTo: host,
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(1.5, devicePixelRatio),
    autoDensity: true,
    preference: "webgl",
  });
  // The island's sparkle overlay is still drawing from Pixi's shared pools.
  // Passing true to destroy would invalidate those pools for every renderer.
  const dispose = () =>
    app.destroy(
      { removeView: true, releaseGlobalResources: false },
      { children: true },
    );
  if (signal.aborted) {
    dispose();
    return;
  }
  host.appendChild(app.canvas);
  app.ticker.maxFPS = 30;
  const texture = Texture.from(image);
  const terrain = [0, 1, 2].map(() => app.stage.addChild(new Sprite(texture)));
  const cloudLayer = Array.from({ length: 4 }, (_, i) => {
    const g = new Graphics()
      .moveTo(14, 22)
      .bezierCurveTo(-10, 19, -3, -8, 19, -7)
      .bezierCurveTo(20, -25, 38, -34, 49, -26)
      .bezierCurveTo(72, -70, 114, -37, 109, -12)
      .bezierCurveTo(146, -20, 148, 23, 123, 22)
      .closePath()
      .fill(0xfffefa);
    g.alpha = 0.22 + i * 0.045;
    return app.stage.addChild(g);
  });
  const flock = Array.from({ length: 4 }, () =>
    app.stage.addChild(
      new Graphics()
        .moveTo(-14, 0)
        .quadraticCurveTo(-8, -7, 0, 0)
        .quadraticCurveTo(8, -7, 14, 0)
        .stroke({ color: 0xffffff, width: 2.7, cap: "round" }),
    ),
  );
  const particles = Array.from({ length: 36 }, (_, i) => {
    const g = new Graphics();
    if (zone === 3) g.ellipse(0, 0, 18, 1.6).fill(0xffffec);
    else if (zone === 1) g.ellipse(0, 0, 2.2, 6).fill(0xf3feff);
    else if (zone === 4)
      g.circle(0, 0, 6)
        .fill({ color: 0xffcc54, alpha: 0.35 })
        .circle(0, 0, 2.6)
        .fill(0xfff895);
    else
      g.moveTo(-6, 0)
        .quadraticCurveTo(-3, -7, 7, 0)
        .quadraticCurveTo(2, 5, -6, 0)
        .fill([0xffdf39, 0xacd92d, 0x85df61][i % 3]);
    return app.stage.addChild(g);
  });
  const near =
    name === "train"
      ? Array.from({ length: 6 }, (_, i) => {
          const g = new Graphics();
          for (let n = 0; n < 17; n++) {
            const x = n * 12,
              y = 8 + Math.cos(n * 4 + i) * 11;
            g.ellipse(x, y, 27, 34).fill(n % 2 ? 0x439637 : 0x7bbd24);
            g.ellipse(x - 6, y + 12, 24, 33).fill(n % 2 ? 0x27773b : 0x4e9b27);
            g.ellipse(x - 13, y - 9, 4, 6).fill(0xa0d731);
          }
          return app.stage.addChild(g);
        })
      : [];
  let t = 0,
    camera = Number(host.dataset.distance);
  app.ticker.add((ticker) => {
    if (document.hidden || host.dataset.paused === "true") return;
    const dt = Math.min(0.08, ticker.deltaMS / 1000);
    t += dt;
    const { width: w, height: h } = app.screen;
    const zoom = Math.max(w / texture.width, h / texture.height) * 1.04;
    const width = texture.width * zoom,
      height = texture.height * zoom;
    const train = name === "train";
    const distance = train ? Number(host.dataset.distance) + travel.current : 0;
    camera += (distance - camera) * Math.min(1, dt * 3.8);
    const view = train ? camera * w * 0.49 : Math.sin(t * 0.23) * w * 0.014;
    const center = (w - width) / 2 - view;
    terrain.forEach((g, i) => {
      const turn = Math.floor(-center / width) + i;
      g.scale.set(turn % 2 !== 0 ? -zoom : zoom, zoom);
      g.position.set(
        center + (turn + (turn % 2 !== 0 ? 1 : 0)) * width,
        (h - height) / 2,
      );
    });
    cloudLayer.forEach((g, i) => {
      g.visible = zone !== 4 && name !== "dig";
      g.scale.set((w / 1140) * (1 + i * 0.25));
      g.position.set(
        ((((t * (10 + i * 3) + w * i * 0.39 - view * 0.35) % (w * 1.42)) +
          w * 1.42) %
          (w * 1.42)) -
          w * 0.32,
        h * (0.14 + i * 0.049),
      );
    });
    flock.forEach((g, i) => {
      g.visible = zone < 4 && name !== "dig";
      g.position.set(
        ((t * 36 + w * 0.65 - i * 45) % (w * 1.4)) - w * 0.15,
        h * 0.24 + Math.sin(t * 0.9 + i * 0.6) * 12 + i * 7,
      );
      g.scale.set(0.54 + i * 0.09, 0.77 * Math.sin(t * 5 + i));
      g.alpha = 0.8;
    });
    particles.forEach((g, i) => {
      const k = (t * (0.084 + (i % 4) * 0.016) + i * 0.75487766) % 1;
      const p = (i * 0.618034) % 1;
      g.scale.set(0.58 + p * 0.65);
      g.alpha = 0.6 * Math.sin(Math.PI * k);
      if (zone === 1) {
        g.position.set(w * (0.12 + p * 0.74), h * (0.3 + ((k * 4) % 1) * 0.45));
        g.alpha *= 0.54;
      } else if (zone === 3) {
        g.position.set(
          p * w + Math.sin(i + t) * 25,
          h * (0.58 + (i % 11) * 0.04) + Math.cos(t * 1.5 + i) * 6,
        );
      } else if (zone === 4 || name === "dig") {
        g.position.set(p * w + Math.sin(t * 1.3 + i) * 18, h * (1 - k));
      } else {
        g.position.set(p * w + Math.sin(t + i) * 48 + k * 86 - 45, h * k);
        g.rotation = t + i;
        g.visible = i < 15;
      }
    });
    near.forEach((g, i) => {
      g.scale.set(w / 1000);
      g.position.set(
        ((((w * i * 0.37 - view * 2.8) % (w * 2.22)) + 2.22 * w) % (w * 2.22)) -
          w * 0.22,
        h * 0.997,
      );
    });
  });
  signal.addEventListener(
    "abort",
    () => {
      dispose();
      texture.destroy(true);
    },
    { once: true },
  );
}
