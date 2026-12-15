// All distances are in layout pixels, including on a portrait screen.
// Each branch has the same length. Sample its arc length once per resize.
export function layoutRail(width: number, height: number) {
  const pitch = 0.44 * width,
    fork = 0.085 * width,
    flat = 0.37 * width;
  const rise = Math.min(0.246 * height, 0.145 * width);
  const curve = (t: number) => ({
    x: fork + (flat - fork) * t,
    y: rise * t * t * (3 - 2 * t),
  });
  const arc = [fork];
  const samples = 96;
  for (let i = 1; i <= samples; i++) {
    const a = curve((i - 1) / samples),
      b = curve(i / samples);
    arc.push(arc[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = arc[samples] + pitch - flat;
  function local(distance: number) {
    if (distance <= fork) return { x: distance, y: 0 };
    if (distance >= arc[samples])
      return { x: pitch + distance - length, y: rise };
    let lo = 0,
      hi = samples;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (arc[mid] < distance) lo = mid;
      else hi = mid;
    }
    return curve((lo + (distance - arc[lo]) / (arc[hi] - arc[lo])) / samples);
  }
  function branch(side: number, extension: number) {
    const y = direction(side) * rise,
      c = (flat - fork) / 3;
    return `M${fork} 0 C${fork + c} 0 ${flat - c} ${y} ${flat} ${y} H${pitch + extension}`;
  }
  return { width, height, pitch, fork, flat, rise, length, local, branch };
}
const direction = (side: number) => (side === 0 ? -1 : 1);
export type Rail = ReturnType<typeof layoutRail>;
export function routeFrame(
  rail: Rail,
  route: number[],
  leg: number,
  progress: number,
  final: boolean,
) {
  const { width, height, pitch, rise, length } = rail;
  const heights = [0];
  for (const side of route)
    heights.push(heights.at(-1)! + direction(side) * rise);
  function point(distance: number) {
    if (distance <= 0) return { x: distance, y: 0 };
    const i = Math.min(route.length - 1, Math.floor(distance / length));
    const p = rail.local(distance - i * length);
    return { x: i * pitch + p.x, y: heights[i] + direction(route[i]) * p.y };
  }
  // Position both wheel contacts on the same curve as the rails. Use the
  // chord between them for the body's rotation, including across a switch.
  function vehicle(distance: number, wheelbase: number) {
    const rear = point(distance - wheelbase / 2),
      front = point(distance + wheelbase / 2);
    const dx = front.x - rear.x,
      dy = front.y - rear.y;
    return {
      x: (rear.x + front.x) / 2,
      y: (rear.y + front.y) / 2,
      angle: Math.atan2(dy, dx),
      scale: Math.hypot(dx, dy) / wheelbase,
    };
  }
  const distance = (leg + progress) * length;
  const origin = (0.415 + 0.014 * leg) * width;
  const destination = final ? 0.727 * width : origin + 0.014 * width;
  // Scroll the entire world. Reversing visits exactly the same camera poses.
  const left = origin - leg * pitch + (destination - origin - pitch) * progress;
  const top =
    0.53 * height -
    heights[leg] -
    direction(route[leg]) * rise * progress * (final ? 0.6 : 1);
  return { heights, point, vehicle, left, top, distance };
}
