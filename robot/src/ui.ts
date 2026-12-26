import { colors, eyes } from "./parts";
import { drawing } from "./paper";
import { steps, names, order, tools } from "./robot";
import type { Save } from "./state";
import { destinations } from "./world";
export const paths: Record<string, string> = {
  sound: "M11 4 5 9H2v6h3l6 5zM15 8Q19 12 15 16M18 4Q26 12 18 20",
  muted: "M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6",
  home: "M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9",
  go: "M4 12h15M12 4l8 8-8 8",
  back: "M20 12H4M12 4l-8 8 8 8",
  close: "M5 5l14 14M19 5 5 19",
  left: "M18 3 6 12l12 9Z",
  right: "M6 3l12 9-12 9Z",
  jump: "M3 15 12 5l9 10M3 20l9-9 9 9",
  arm: "M10 21v-6l-6-4V6l4-3v6l4 2 4-2V3l4 3v5l-6 4v6z",
  grab: "M4 4v6l8 5 8-5V4M10 21v-6h4v6M10 4h4v4h-4z",
  drop: "M4 3v6l4 2M20 3v6l-4 2M8 16l4 4 4-4M12 19V7",
  spring: "M4 4h16L4 9l16 3L4 16l16 4H4",
  reach: "M2 4v16m3-8h17l-6-6m0 12 6-6M8 8v8m3-8v8",
  magnet: "M3 4v9a9 9 0 0 0 18 0V4h-5v9a4 4 0 0 1-8 0V4zM3 8h5m8 0h5",
  pause: "M6 5h3v14H6zm9 0h3v14h-3z",
  reset: "M3 11a9 9 0 1 1 2 7M3 3v8h8",
  ok: "M3 12l6 6L21 5",
  star: "M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z",
  play: "M6 3v18l15-9z",
  draw: "M3 21l1-6L17 2l5 5L9 20zM14 5l5 5M4 15l5 5",
  map: "M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15",
  build: "M2 8l10-5 10 5-10 5zM2 8v9l10 5 10-5V8M12 13v9M7 6l10 5",
  toy: "M4 7h16q2 0 2 2v9H2V9q0-2 2-2zM12 7V2m-2 0h4M7 11v2m10-2v2M9 15h6",
  fun: "M3 10q2-5 9-5t9 5l1 9q-1 3-6-2H8q-5 5-6 2zM8 9v5m-2-2h4m5-1h.1m2 2h.1",
  bolt: "M13 2 4 14h7l-1 8 10-13h-8z",
};
export const icon = (s: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[s]}" fill="${["left", "right", "play", "star", "pause"].includes(s) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
export const button = (
  id: string,
  title: string,
  i: string,
  cls = "round",
  text = false,
) =>
  `<button data-do="${id}" aria-label="${title}" class="${cls}">${i ? icon(i) : ""}${text ? title : ""}</button>`;
export const action = (id: string, title: string, i: string, cls = "") =>
  button(id, title, i, "pill " + cls, true);
export const soundButton = (s: Save) =>
  button(
    "sound",
    s.sound ? "关闭声音" : "打开声音",
    s.sound ? "sound" : "muted",
  );
export const paper = document.querySelector<HTMLElement>("#paper")!,
  ui = document.querySelector<HTMLElement>("#ui")!,
  dialog = document.querySelector<HTMLElement>("#dialog")!;
const tape = '<i class="tape"></i>';
export function deskPage(
  save: Save,
  mode: string,
  list: boolean,
  fromGame = false,
) {
  const done = save.parts === order.length;
  const top = (id: string) =>
    "<nav>" + button(id, "返回", "back") + soundButton(save) + "</nav>";
  const title = "<h1>小宝的<span>机器人</span></h1>";
  if (mode === "home") {
    paper.innerHTML = `<section class="book ${list ? "list" : ""}">${tape}${title}<div class="scrawl"></div>${drawing(-1, list)}<button data-do="list" aria-label="${list ? "拼装图" : "零件图"}" class="tab">${icon(list ? "draw" : "build")}${list ? "拼装图" : "零件图"}</button></section>`;
    ui.innerHTML = `<nav class="right">${soundButton(save)}</nav><div class="hero">${action(done ? "hub" : "build", done ? "进入工坊" : save.parts ? "继续拼装" : "开始拼装", done ? "go" : "arm", "main")}</div>`;
  } else if (mode === "build") {
    const step = steps.findIndex((s) =>
      s.ids.some((id) => id === order[save.parts]),
    );
    paper.innerHTML = `<section class="guide">${tape}<h2><b>${step + 1}</b>${steps[step].label}</h2><div class="progress">${steps.map((_, i) => '<i class="' + (i <= step ? "inked" : "") + '"></i>').join("")}</div><div class="mini">${drawing(step)}</div><div class="dock"></div></section>`;
    ui.innerHTML =
      top("home") +
      `<button id="loose" class="hot" aria-label="拿起${names[save.parts]}">${save.parts === 8 ? '<span class="parcel" aria-hidden="true">?</span>' : ""}</button><button id="socket" class="hot" aria-label="安装${names[save.parts]}"></button><div class="hintPath">${icon("go")}</div><i id="finger"></i>`;
  } else if (mode === "hub") {
    paper.innerHTML = "";
    ui.innerHTML =
      top("home") +
      `<section class="note hub">${tape}<h2>机器人工坊</h2>${action("map", "出发冒险", "play", "main")}${action("edit", "改装机器人", "arm", "teal")}${action("game4", "自由试验场", "fun", "teal")}${action("rebuild", "重新拼装", "reset", "flat")}</section>`;
  } else if (mode === "edit") {
    paper.innerHTML = "";
    const swatch = (type: string, arr: number[], v: number) =>
      arr
        .map(
          (c, i) =>
            `<button aria-label="${type === "color" ? "外壳" : "眼睛"}${i + 1}" aria-pressed="${i === v}" data-do="${type}${i}" style="--paint:#${c.toString(16).padStart(6, "0")}">${v === i ? icon("ok") : ""}</button>`,
        )
        .join("");
    ui.innerHTML =
      top(fromGame ? "backToGame" : "hub") +
      `<section class="note workshop">${tape}<h2>改装机器人</h2>
  <label>外壳</label><div class="swatches">${swatch("color", colors, save.look.color)}</div>
  <label>眼睛</label><div class="swatches">${swatch("eye", eyes, save.look.eye)}</div>
  <div class="tools">${tools.map((t, i) => `<button data-do="${t}" aria-pressed="${save.look[t]}">${icon(t)}${["弹簧腿", "伸缩臂", "磁力手套"][i]}</button>`).join("")}</div>
  ${action("antenna", "换天线", "toy", "flat")}</section><div class="hero">${action("resume", "改装完成", "ok", "main")}</div>`;
  }
}
const shade = ["#0e9981", "#356dd4", "#9154c9", "#d75d3f"];
function scene(i: number) {
  const sky = ["#76e0f8", "#9fb5ff", "#68d8d2", "#fda87f"][i];
  const art = [
    '<path d="M60 179v-55h58v55" fill="#f57639"/><path d="M47 124 88 79l43 45" fill="#fca316"/><rect x="128" y="143" width="52" height="37" rx="5" fill="#12b8ad"/><circle cx="89" cy="145" r="10" fill="#ffeaae"/>',
    '<path d="M25 163h171v20H25z" fill="#876a4f"/><path d="M36 145V94q67 86 138 1v49" fill="none" stroke="#6c4028" stroke-width="6"/><path d="M31 98h15v82H31zM168 98h15v82h-15z" fill="#e8aa42"/>',
    '<path d="M48 97v24a55 55 0 0 0 110 0V97h-30v24a25 25 0 0 1-50 0V97z" fill="#f94935"/><path d="M48 77h30v26H48zM128 77h30v26h-30z" fill="#fbf5d3"/>',
    '<path d="M30 179V108h36v24h68v-24h36v71" fill="#fff2c5"/><path d="M23 108 48 65l25 43M127 108l25-43 25 43" fill="#ff5d3b"/><path d="M84 179v-24a16 16 0 0 1 32 0v24" fill="#71465c"/>',
  ][i];
  return `<svg viewBox="0 0 200 205" class="postcard"><path fill="${sky}" d="M0 0h200v205H0z"/><circle cx="145" cy="58" r="31" fill="#fff6a3"/><ellipse cx="50" cy="60" rx="64" ry="15" fill="white" opacity=".8"/><path d="M0 150Q80 108 200 152V205H0Z" fill="${shade[i]}"/>${art}<path d="M0 178H200V205H0Z" fill="#ffe9ad"/></svg>`;
}
export function map(save: Save) {
  paper.innerHTML = "";
  ui.innerHTML =
    "<nav>" +
    button("hub", "回工坊", "back") +
    soundButton(save) +
    '</nav><h2 class="map-title">玩具大冒险</h2><div class="levels">' +
    destinations
      .slice(0, 4)
      .map(
        (s, i) =>
          `<button data-do="game${i}" style="--shade:${shade[i]};--i:${i}" aria-label="${s}">${scene(i)}<b>${i + 1}</b>${save.complete[i] ? icon("ok") : ""}${save.stars[i] ? icon("star") : ""}<span>${s}</span></button>`,
      )
      .join("") +
    "</div>" +
    action("game4", "自由试验场", "fun", "main sand");
}
export function controls(id: number, save: Save) {
  paper.innerHTML = "";
  ui.innerHTML = `<nav>${button("hub", "回工坊", "home")}<b class="badge">${destinations[id]}${id === 4 ? "" : `<i class="award ${save.stars[id] ? "lit" : ""}">${icon("star")}</i>`}</b><div class="grow"></div>${button("edit", "改装机器人", "arm")}${button("pause", "暂停", "pause")}</nav>
 <div class="controls">${["left", "right", "jump", "arm"].map((v, i) => `<button data-key="${v}" aria-label="${["向左", "向右", "跳跃", "机械臂"][i]}">${icon(v)}</button>`).join("")}</div><div id="cue"></div><div id="return"></div>`;
}
export function modal(title: string, content: string) {
  dialog.innerHTML = `<div class="shade"><section class="note modal" role="dialog" aria-label="${title}">${tape}<h2>${title}</h2>${content}</section></div>`;
}
