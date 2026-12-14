import { Application, Graphics } from "pixi.js";

// One transparent overlay for the whole session. All game controls stay in the DOM.
export async function createEffects(host: HTMLDivElement, signal: AbortSignal) {
  const app = new Application();
  await app.init({
    backgroundAlpha: 0,
    resizeTo: host,
    antialias: true,
    resolution: Math.min(devicePixelRatio, 1.5),
    autoDensity: true,
  });
  const dispose = () =>
    app.destroy(
      { removeView: true, releaseGlobalResources: false },
      { children: true },
    );
  if (signal.aborted) {
    dispose();
    return;
  }
  app.ticker.maxFPS = 30;
  host.appendChild(app.canvas);
  const sparkles = Array.from({ length: 40 }, (_, i) => {
    const g = new Graphics();
    if (i < 18) g.star(0, 0, 4, 9, 2).fill(0xfffce2);
    else g.circle(0, 0, 1).fill(0xfffefa);
    app.stage.addChild(g);
    return {
      g,
      offset: Math.random(),
      dx: Math.random() - 0.5,
      dy: Math.random(),
    };
  });
  let t = 0;
  app.ticker.add((ticker) => {
    t += ticker.deltaMS / 1000;
    const { width: w, height: h } = app.screen;
    const map = host.dataset.where === "map",
      win = host.dataset.where === "win";
    const port = w <= h;
    sparkles.forEach(({ g, offset, dx, dy }, i) => {
      const f = (t * (i < 18 ? 0.47 : 0.77) + offset) % 1;
      g.visible = map || win || i < 12;
      if (!g.visible) return;
      g.alpha = Math.sin(f * Math.PI) ** 2;
      if (win) {
        g.x = w * (0.5 + dx) + Math.sin(t * 4 + i) * 28;
        g.y = h * f;
        g.tint = [0xffcf19, 0x54ffe1, 0xffffff, 0xff7e42][i % 4];
        g.rotation = t * dx * 9;
        g.scale.set(i < 18 ? 1.2 : 4);
      } else if (i < 18) {
        g.tint = 0xffffef;
        g.x = (0.5 + dx) * w + Math.sin(t + i) * 8;
        g.y =
          h *
            (map
              ? i % 2
                ? 0.87 + dy * 0.125
                : 0.025 + dy * 0.115
              : 0.24 + dy * 0.3) +
          8 * Math.cos(t + i);
        g.rotation = f;
        g.scale.set(g.alpha * (0.45 + dy * 0.55));
      } else {
        const steam = i < 27;
        g.tint = 0xffffff;
        g.x =
          w * (steam ? (port ? 0.27 : 0.243) : port ? 0.319 : 0.35) +
          w * (steam ? dx * f * 0.034 : dx * 0.116);
        g.y =
          h *
          (steam
            ? (port ? 0.6 : 0.54) - 0.1 * f
            : (port ? 0.224 : 0.19) + (port ? 0.147 : 0.2) * f * f);
        g.alpha *= steam ? 0.45 : 0.75;
        g.scale.set(steam ? (w / 155) * (0.25 + f) : 1.8);
      }
    });
  });
  signal.addEventListener("abort", dispose, { once: true });
}
