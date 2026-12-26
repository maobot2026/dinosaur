// Traced by hand from the two worksheets. Keep the uneven lines, arrows,
// changed quantities and mystery part. No photograph or metadata is served.
const head =
  '<path d="M-37 -15 L34 -18 37 15 -35 18Z M-6 -16 Q-4 -30 1 -36 M2 -36 C-8 -37 -5 -47 3 -46 C11 -45 12 -34 2 -36Z"/>';
const face =
  '<path d="M-25 -6C-27 -13 -15 -15 -14 -7C-13 -1 -23 -1 -25 -6ZM7 -6C5 -13 17 -15 18 -7C19 -1 9 1 7 -6Z M-19 14L-18 5Q-15 0 14 2L18 14M-13 4L-13 13M-8 4L-8 15M-3 4L-2 15M2 3L4 13M9 2L11 15"/>';
const full = head + face;
const arrow = '<path d="M0 0 Q35 -4 73 -2M50 -16L74 -2 55 14"/>';
const down = '<path d="M0 0L2 23M-5 15L2 24 9 14"/>';
const legs =
  '<path d="M-56 24L-45 23 -44 88 -57 89Z M28 20L42 21 47 80 29 84Z M-78 88L-27 86 -26 113 -79 117Z M14 83L64 80 69 111 16 111Z"/>';
const body = '<path d="M-70 -26L66 -29 69 22Q20 21 -69 26Z"/>';
const arms =
  '<path d="M-88 -4L-100 -4 -101 8 -88 8M-101 -14L-126 -15 -127 15 -100 14Z M-87 3L-71 2 -80 -5 M-71 2L-77 11 M86 -4L102 -6 103 7 86 6Z M102 -16L127 -15 130 16 102 16Z M87 -9L73 0 82 10 M74 0L94 0"/>';
const mouth =
  '<path d="M-25 8L-24 -5Q-15 -9 22 -8L26 6M-19 -5L-18 6M-12 -5L-11 7M-6 -6L-4 7M1 -6L3 6M9 -7L10 6M16 -7L18 6"/>';
const place = (v: string, x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${v}</g>`;
const tags = [
  "M0 2L2 35",
  "M-11 6Q5 -11 13 4Q17 11 -11 31L18 29",
  "M-9 0Q20 -2 -2 13Q20 11 8 26L-8 31",
  "M-7 1L-17 21 13 20 M0 2L2 34",
  "M10 -2L-12 2 -11 15C12 1 21 35 -7 32",
  "M11 -5Q-19 10 -6 29C0 40 18 19 4 15L-7 16",
];
const title = (i: number, x: number, y: number) =>
  place('<path d="' + tags[i] + '"/>', x, y);
const times = (n: number, x: number, y: number) =>
  place(
    '<path d="M0 0L12 18M11 1L-1 18"/>' +
      place('<path d="' + tags[n - 1] + '"/>', 24, 0, 0.52),
    x,
    y,
  );
const drawings = [
  title(0, 97, 6) +
    '<path d="M10 52L191 41 199 123 14 129Z M48 80L72 79 73 95 49 96Z M113 64L127 64 128 96 114 96Z M55 143L86 142 87 206 53 207Z M129 140L157 136 160 202 131 204Z M55 227L85 226 87 252 53 253Z M135 222L161 221 162 247 134 249Z M15 229L41 226 43 240 13 243Z M43 232L55 235 45 239"/>' +
    times(2, 73, 67) +
    times(2, 138, 68) +
    place(down, 68, 205, 0.86) +
    place(down, 142, 201, 0.78),
  title(1, 351, 3) +
    '<path d="M259 57Q321 42 449 51L453 118 261 124Z M288 69L319 67 320 110 286 108Z M306 124L401 120 403 144 308 146Z"/>' +
    times(1, 330, 79) +
    place(legs, 357, 152, 0.87) +
    place(down, 316, 147, 0.92) +
    place(down, 391, 146, 0.87),
  title(2, 585, 6) +
    '<path d="M533 57L683 50 679 120 530 124Z M551 88L565 86 565 111 552 110Z M559 134L659 130 664 176 568 180Z"/>' +
    place(head, 637, 85, 0.71) +
    times(1, 573, 89) +
    times(1, 641, 99) +
    place(legs, 612, 161, 0.82),
  title(3, 131, 306) +
    place(full, 87, 374, 1.14) +
    '<path d="M6 417L180 407 177 477 11 493Z M39 436C31 416 61 416 61 433C62 446 42 447 39 436Z M76 433C65 417 95 410 98 430C101 440 79 443 76 433Z M80 418L79 397 72 406M79 397L87 405"/>' +
    place(mouth, 73, 459, 1.2) +
    times(2, 110, 419) +
    times(1, 116, 448),
  title(4, 320, 321) +
    '<path d="M231 398L373 391 370 488 234 492Z M245 311L313 309 317 368 282 367 269 384 270 369 248 371Z M269 326Q296 312 285 334L276 345 M276 355L276 356 M284 398L276 378 305 370 319 396M286 373L288 360 309 356 314 379 292 381Z" class="mystery"/>',
  title(5, 467, 305) +
    '<path d="M408 352L505 346 506 416 406 421Z M417 366L430 365 432 383 419 385Z M426 398L471 391 474 399 428 406Z M444 422L468 422 467 436 449 437Z M454 439L453 485 470 489 461 438Z"/>' +
    times(1, 443, 358) +
    times(2, 478, 381) +
    place(full, 616, 313, 0.9) +
    place(down, 614, 337) +
    place(body, 617, 390, 0.8) +
    place(legs, 617, 390, 0.8) +
    place(arms, 617, 390, 0.8),
];
const inventory =
  `<path d="M177 119L525 108 508 370 178 376Z M38 55L156 38 162 54 42 68Z M61 225L86 219 92 320 73 320Z M566 139L615 142 612 160 568 158Z M588 232L624 233 626 337 592 336Z M559 417L589 417 589 441 557 443Z M437 406L452 405 457 443 439 442Z M283 61L295 40 308 63 319 46 M335 46Q358 30 365 57Q360 83 340 64Z M372 64L393 35M375 36L394 67M649 285L684 243M652 256L680 283"/>` +
  times(1, 170, 46) +
  times(1, 25, 237) +
  times(1, 523, 202) +
  times(2, 627, 150) +
  times(4, 547, 289) +
  times(2, 604, 427) +
  times(1, 464, 422) +
  place(head, 300, 450, 1.65) +
  times(1, 388, 432) +
  place(mouth, 506, 47, 1.6) +
  times(1, 558, 43);
export function drawing(step = -1, list = false) {
  const inner = drawings
    .map(
      (d, i) => `<g opacity="${step === -1 || step === i ? 1 : 0.24}">${d}</g>`,
    )
    .join("");
  const src = list
    ? inventory
    : inner + place(arrow, 205, 83, 0.6) + place(arrow, 462, 79, 0.74);
  return `<svg class="sketch" viewBox="-6 -10 737 515" stroke="#373e43" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${src}</svg>`;
}
export function paintDesk() {
  const el = document.querySelector<HTMLElement>("#desk")!;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 768;
  const g = c.getContext("2d")!;
  // Fine wood grain, ruler grid and a little wear around the work mat.
  let seed = 373;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let p = 0; p < 6; p++) {
    const y = 128 * p;
    g.fillStyle =
      "hsl(" + (31 + rand() * 4) + " 68% " + (61 + rand() * 7) + "%)";
    g.fillRect(0, y, 1024, 128);
    for (let n = 0; n < 108; n++) {
      g.beginPath();
      const h = rand() * 126 + y;
      g.moveTo(0, h);
      g.bezierCurveTo(
        rand() * 640,
        h + rand() * 15 - 7,
        rand() * 300 + 730,
        h - 10 * rand(),
        1024,
        h,
      );
      g.strokeStyle = rand() > 0.48 ? "#69360918" : "#fff5b720";
      g.lineWidth = 0.4 + rand() * 2;
      g.stroke();
    }
    g.fillStyle = "#8f471b";
    g.fillRect(0, y, 1024, 2);
    g.fillStyle = "#ffcf79";
    g.fillRect(0, y + 2, 1024, 2);
  }
  const grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const ctx = grain.getContext("2d")!;
  for (let k = 0; k < 20000; k++) {
    ctx.fillStyle = rand() > 0.54 ? "#01292d18" : "#fffbc619";
    ctx.fillRect(rand() * 256, rand() * 256, 1, 1);
  }
  el.style.backgroundImage = "url(" + c.toDataURL() + ")";
  document.documentElement.style.setProperty(
    "--noise",
    "url(" + grain.toDataURL() + ")",
  );
  el.innerHTML =
    '<div class="mat"></div><i class="pencil"></i><i class="pencil blue"></i><i class="bolt"></i><i class="bolt second"></i><i class="bolt third"></i><i class="washer"></i><i class="washer small"></i>';
}

// The little figure from the last panel lifts off the paper on first launch.
export const imprint = `<svg id="imprint" aria-hidden="true" viewBox="-135 -155 270 280">
 <g fill="#fff8df" stroke="#223343" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
 <path d="M-14 -23L-19 -66 10 -67 14 -24Z" />${legs}${arms}${body}${place(full, 0, -87, 1.4)}
 </g></svg>`;
