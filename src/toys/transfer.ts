// Use one notion of elapsed play time for moving objects and their outcomes.
// Stop advancing while a modal is open, or while the tab is out of view.
export function animateScene(
  root: Element,
  duration: number,
  render: (elapsed: number) => void,
) {
  let elapsed = 0,
    previous = performance.now(),
    frame = 0;
  function tick(now: number) {
    const dt = Math.max(0, Math.min(60, now - previous));
    previous = now;
    if (!document.hidden && !root.closest(".arcade-paused")) {
      elapsed = Math.min(duration, elapsed + dt);
      render(elapsed);
    }
    if (elapsed < duration) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// The item is already in its new slot. Animate from the saved screen
// position of the old slot, which may no longer be in the DOM.
export function landFrom(node: HTMLElement, source: DOMRect) {
  const dest = node.getBoundingClientRect();
  if (!dest.width || !dest.height) return;
  const x = source.left - dest.left + (source.width - dest.width) / 2;
  const y = source.top - dest.top + (source.height - dest.height) / 2;
  node.animate(
    [
      {
        translate: `${x}px ${y}px`,
        scale: `${source.width / dest.width} ${source.height / dest.height}`,
      },
      {
        translate: `${x * 0.32}px ${y * 0.24 - 20}px`,
        scale: "1.03",
        offset: 0.58,
      },
      { translate: "0 0", scale: "1.04 .94", offset: 0.87 },
      { translate: "0 0", scale: "1" },
    ],
    { duration: 430, easing: "cubic-bezier(.27,.04,.22,1)" },
  );
}
