// Each cue is a spoken phrase. Keep whole numbers with their unit and verb.
import { dinos, regions } from "../src/catalog";
type Role = "guide" | "dad";
const packs: [Role, Record<string, string>][] = [];
function group(role: Role, lines: Record<string, string>) {
  const entries = Object.entries(lines);
  for (let i = 0; i < entries.length; i += 16) {
    packs.push([role, Object.fromEntries(entries.slice(i, i + 16))]);
  }
}
function chinese(n: number): string {
  const digit = "零一二三四五六七八九";
  if (n < 10) return digit[n];
  if (n === 100) return "一百";
  return (
    (n < 20 ? "" : digit[Math.floor(n / 10)]) +
    "十" +
    (n % 10 ? digit[n % 10] : "")
  );
}
function series(
  role: Role,
  key: string,
  lo: number,
  hi: number,
  pattern: string,
  count = false,
) {
  const lines: Record<string, string> = {};
  for (let i = lo; i <= hi; i++) {
    lines[key + i] = pattern.replace("#", count && i === 2 ? "两" : chinese(i));
  }
  group(role, lines);
}

group("guide", {
  welcome: "小宝，帮我开火车去接恐龙蛋吧！",
  firstRide: "小火车停在三十八号站，咱们要去六十五号站。",
  tickets: "你想用哪两张车票呀？",
  cross: "恐龙宝宝想过河，我们来帮帮它吧！",
  firstBridge: "小桥全长七十二米，已经铺好了四十六米。",
  planks: "选哪两块木板，就能把桥铺好呢？",
  hatch: "我们一起孵一颗恐龙蛋吧！",
  sail: "小船要出发啦！",
  gate: "咱们打开石门，找找藏起来的小恐龙吧！",
  another: "换个组合试试，还有别的办法吗？",
  bonus: "再找一种走法，就能收集到水晶啦！",
  "我们出发吧！": "我们出发吧！",
  "挑战成功！": "挑战成功啦！",
  won0: "答对啦，小宝！",
  won1: "嗯，你找到办法啦！",
  won2: "太好啦，这一关我们闯过去了！",
});
group("guide", {
  "水晶不够啦，每箱少放一点。": "水晶好像不够了，每箱少放一点试试吧。",
  "还有水晶没分完，再分一轮试试。": "还有水晶没分完，咱们再分一轮吧。",
  "个位对啦！检查一下十位。": "个位已经对啦，再看一眼十位吧。",
  "把你填的数放回算式，两边一样多吗？": "把你填的数放回去看看，两边一样多吗？",
  "可以点「分步算」，把任务分成两步。": "咱们点一下分步算，一步一步来吧。",
  "拿走了一些，剩下的应该更少。": "拿走了一些，剩下的应该更少，对吗？",
  "又添了一些，合起来应该更多。": "又添了一些，合起来应该更多，对吗？",
  "再想一想，也可以呼叫爸爸。": "没关系，慢慢想，也可以呼叫爸爸哦。",
  "开出轨道啦，换个顺序试试。": "开出轨道啦，换个顺序试试看。",
  "这两张用过啦，试试另外一对！": "这两张刚才用过啦，咱们换一对吧。",
  "桥太长啦，换块短木板。": "小桥有点长，换块短一点的木板试试。",
  "桥还差一点，试试长木板。": "小桥还差一点，换块长一点的木板试试。",
  right: "我们走到目标右边啦。",
  left: "我们还在目标左边呢。",
});
group("guide", {
  sum: "现在一共有多少呢？",
  remains: "现在还剩多少呢？",
  missing0: "还要装上多少箱呢？",
  missing1: "还要运来多少根木头呢？",
  missing2: "还要充入多少点能量呢？",
  missing3: "还要装上多少颗水晶呢？",
  missing4: "还要注入多少点能量呢？",
  start0: "车上原来有多少箱货物呢？",
  start1: "工地上原来有多少根木头呢？",
  start2: "孵化器里原来有多少点能量呢？",
  start3: "船上原来有多少颗水晶呢？",
  start4: "石门原来有多少点能量呢？",
  share: "每个宝箱里能放几颗呢？",
});
group("guide", {
  more0: "后来又装上了一些货物。",
  more1: "后来又运来了一些木头。",
  more2: "后来又充入了一些能量。",
  more3: "后来又装上了一些水晶。",
  more4: "后来又注入了一些能量。",
  find0: "刚才装上了多少箱货物呀？",
  find1: "刚才运来了多少根木头呀？",
  find2: "刚才充入了多少点能量呀？",
  find3: "刚才装上了多少颗水晶呀？",
  find4: "刚才注入了多少点能量呀？",
  stepWon: "第一步算对啦！",
  firstPlus: "第一步，我们先把前两份合起来。",
  firstUndo: "第一步，倒着想，把最后拿走的补回来。",
  thenMinus: "第二步，再减去用掉的。",
  thenUndo: "第二步，减去原来的，就知道加进来多少了。",
});
group("dad", {
  forward: "咱们一起想一想，小火车要往前走多少格呢？",
  back: "这次咱们得往回走，哪张车票能让小火车倒车呢？",
  bridge: "试着用小桥的总长度，减去已经铺好的长度吧。",
  again: "把刚才那两张放在一边，咱们试试新的组合吧。",
  distance: "看看离终点还有多远呢？",
  remaining: "想想看，现在还差多少呢？",
  undo: "想一想，拿走之前有多少呢？",
  putBack: "要不，我们把拿走的放回去试试？",
  undoLast: "咱们倒着想，先把最后用掉的补回来。",
  difference: "从小的数走到大的数，还要走几步呢？",
  steps: "别着急，咱们按顺序，分成两步来算。",
  count: "咱们先走一格，再接着数，好吗？",
  shareOne: "给每个宝箱先放一颗，再轮流放。",
  splitAdd: "先把前两份合起来，看看有多少。",
  splitSub: "接下来，再减去用掉的。",
  splitUndo: "再减去原来的，就知道加进来多少了。",
});
group("dad", {
  first: "咱们先算这一步。",
  try: "第一步，可以这样试试看。",
  backTo: "往回走，会到几呢？",
  separate: "试着把十位和个位分开算一算。",
  railExample: "从三十八往前走二十格，就到了五十八。",
  bridgeExample: "先铺上二十米，这样就有六十六米啦。",
});
for (let n = 10; n <= 60; n += 10) {
  group("dad", {
    ["ahead" + n]: `先往前走${chinese(n)}格，看看离终点还有多远。`,
    ["behind" + n]: `先往回走${chinese(n)}格，看看离终点还有多远。`,
    ["lay" + n]: `先铺上${chinese(n)}米，看看还差多少米。`,
  });
}
series("guide", "train", 0, 100, "小火车停在#号站。");
series("guide", "station", 10, 88, "咱们要去#号站。");
series("guide", "length", 21, 88, "小桥全长#米。");
series("guide", "built", 10, 62, "已经铺好了#米。");
series("guide", "crystals", 4, 72, "这里有#颗水晶。");
series("guide", "boxes", 2, 8, "把它们平均放进#个宝箱。", true);
for (const [i, [what, plus, minus]] of [
  ["车上有#箱货物。", "又装上了#箱。", "卸下了#箱。"],
  ["工地上有#根木头。", "又运来了#根。", "用掉了#根。"],
  ["孵化器里有#点能量。", "又充入了#点能量。", "用掉了#点能量。"],
  ["船上有#颗水晶。", "又装上了#颗。", "卸下了#颗。"],
  ["石门有#点能量。", "又注入了#点能量。", "接着用掉了#点。"],
].entries()) {
  series("guide", "has" + i + "-", 11, 98, what);
  series("guide", "plus" + i + "-", 3, 39, plus);
  if (i !== 4) series("guide", "minus" + i + "-", 3, 39, minus);
}
series("guide", "goal", 14, 98, "要凑到#。");
series("guide", "leftOver", 2, 95, "最后剩下了#。");
series("dad", "near", 3, 39, "想一想，#离哪个整十数更近呢？");
series("dad", "round", 2, 8, "每一轮会用掉#颗水晶。", true);
series("dad", "each", 2, 8, "每次减去#，你能减几次呢？");
series("dad", "divide", 2, 8, "除以#。");
series("dad", "from", 0, 100, "从#开始。");
series("dad", "add", 1, 70, "加上#。");
series("dad", "sub", 1, 70, "减去#。");
series("dad", "equals", 0, 100, "等于#。");
group(
  "guide",
  Object.fromEntries(
    dinos.map(([name, , , fact]) => [
      name + "，" + fact,
      name === "金宝"
        ? "金宝是岛上的幻想伙伴，真正的霸王龙能长到大约十二米呢！"
        : name + "，" + fact,
    ]),
  ),
);
series("guide", "riders", 10, 30, "到终点时，车上要有#只小恐龙。");
series("guide", "battery", 0, 50, "挖掘机一开始有#点电。", true);
series("guide", "length", 11, 20, "小桥全长#米。");
series("guide", "island", 13, 90, "恐龙蛋在#号岛上。");
series("guide", "goal", 5, 13, "要凑到#。");
series("guide", "load", 1, 17, "请给小船装上#颗水晶。", true);
series("guide", "unload", 5, 18, "请从船上卸下#颗水晶。", true);
series("guide", "litres", 8, 21, "一共有#升水。");
group("guide", {
  pair10: "翻开两片叶子，凑齐十个水果吧！",
  pair20: "翻开两片叶子，凑齐二十个水果吧！",
  three10: "翻开三片叶子，凑齐十个水果吧！",
  three20: "翻开三片叶子，凑齐二十个水果吧！",
});
const toyLines = {
  train: [
    "小宝，点一下车站的牌子，开着小火车去接小伙伴吧！",
    "注意上下车的小伙伴，到了终点要刚好够数哦！",
    "看看车上有几只，还差几只，走哪条路才能接到呢？",
  ],
  dig: [
    "点旁边的泥块，开着挖掘机去找化石吧！",
    "把化石都找出来，记得捡电池补充能量哦。",
    "泥块上的数字就是要用的能量，试试更省力的路。",
  ],
  bridge: [
    "把木板拖到河上，帮小恐龙过桥吧！",
    "小桥要经过桥墩，太长的木板可以锯开哦。",
    "数一数到桥墩或对岸还差几米，挑块合适的木板吧。",
  ],
  jump: [
    "拉下蹦床选好力气，再点起跳，去接恐龙蛋吧！",
    "先跳到中间的小岛，再跳到恐龙蛋那儿吧！",
    "看看脚下和前面岛上的数字，相差几就用几格力。",
  ],
  balance: [
    "把水晶放上去，让天平两边一样重吧！",
    "蛋里藏着秘密，先把两边一样的水晶拿走吧。",
    "哪边翘起来了，就给那边加点重量吧。",
  ],
  fruit: [
    "翻开树叶，找到加起来刚好够数的水果，喂给小恐龙吧！",
    "记住树叶下的水果，看看哪些能凑成一组呢？",
    "看一看小恐龙想吃多少，先算算还差几个吧。",
  ],
  crane: [
    "点一点码头的货物，再用吊钩送上船吧。",
    "这回要从小船上卸货，水晶不够时可以拆箱哦。",
    "一箱有十颗水晶，看看该搬整箱还是搬几颗呢？",
  ],
  water: [
    "先点有水的罐子，再点要接水的罐子吧。",
    "试试把水分到几个罐子里，让水面都对准小旗子吧。",
    "看看哪里水多了，哪里还没到小旗子呢？",
  ],
  light: [
    "点一点圆镜，让光穿过水晶，带着刚好的能量打开石门吧！",
    "让光线转个弯，找到刚好能打开石门的那条路吧。",
    "先看看石门要多少能量，再沿着光线转动圆镜。",
  ],
  time: [
    "拖动时光轴，看看水果怎么变了，再补上丢失的故事吧！",
    "倒回去看一看，还有哪一段故事不见了呢？",
    "看看开始和最后的水果，想想中间是收到了，还是送出去了。",
  ],
};
for (const [i, prefix] of ["play", "plus", "dad"].entries()) {
  group(
    i === 2 ? "dad" : "guide",
    Object.fromEntries(
      Object.entries(toyLines).map(([key, lines]) => [
        prefix + "-" + key,
        lines[i],
      ]),
    ),
  );
}
group("guide", {
  "yay-train": "到站啦，小伙伴们一个都不少！",
  "yay-dig": "哇，你找到化石啦！",
  "yay-bridge": "桥搭好了，大家可以过河啦！",
  "yay-jump": "稳稳地落地啦！",
  "yay-balance": "看，两边一样重了！",
  "yay-fruit": "水果都凑好啦，谢谢你！",
  "yay-crane": "货物刚刚好，小船出发喽！",
  "yay-water": "水面到达小旗子啦！",
  "yay-light": "光线接通了，石门打开啦！",
  "yay-time": "你把故事拼好啦，小侦探！",
  selfCorrect: "你试了新办法，这次成功啦！",
});
group("dad", {
  toyDemo: "看一看这一步，接下来换你来试试。",
  toyUndo: "试着退回一步，换个办法看看。",
});
const announcements = [
  "宝箱打开啦！",
  "恐龙岛大团圆！",
  ...dinos.map(([name]) => `新朋友${name}来啦！`),
  ...regions.flatMap((region) =>
    region.levels.map((title) => `${title}，挑战成功！`),
  ),
];
group("guide", Object.fromEntries(announcements.map((text) => [text, text])));
console.log(JSON.stringify(packs));
