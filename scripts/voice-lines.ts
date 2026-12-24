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
  if (n >= 100) {
    const rest = n % 100;
    return (
      digit[Math.floor(n / 100)] +
      "百" +
      (rest ? (rest < 10 ? "零" : rest < 20 ? "一" : "") + chinese(rest) : "")
    );
  }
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
// Keep complete number phrases and operators together for listening practice.
group(
  "guide",
  Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [
      "campN" + i,
      "数字" + chinese(i) + "。",
    ]),
  ),
);
series("guide", "campN", 10, 15, "#。");
series("guide", "campN", 16, 200, "#。");
series("guide", "campP", 1, 99, "加#。");
series("guide", "campM", 1, 99, "减#。");
const lessons = {
  train: [
    "小宝，咱们开一趟数字火车，先找能凑成整十的车厢。",
    "九还差一就到十，找找看，一藏在哪里呢？",
    "九和一变成十，二和八也能变成十，车厢换个顺序，总数没有变。",
    "两节十，加上剩下的五，一共二十五，别落下最后一节哦。",
    "点两节车厢，让它们凑成整十，也可以从一节划到另一节。",
    "先选一个数，再找它的好朋友，凑成十，或者二十。",
  ],
  factory: [
    "欢迎来积木工厂，一颗是一，一根是十，一整板是一百。",
    "三十六有三根和六颗，二十四有两根和四颗，先看零散的小积木。",
    "六颗和四颗刚好拼成一根，加上原来的五根，一共六根，就是六十。",
    "四十七和五十三正好凑成一百，一百加六十，读作一百六十。",
    "找一找，哪两个数的个位相加，正好是十？",
    "先把个位凑成一根，再算十位，记得加上刚拼好的一根。",
  ],
  bus: [
    "我们来开恐龙巴士，不多于，就是最多能有这么多。",
    "不多于八只，七只可以，刚好八只也可以，九只就太多啦。",
    "不少于六只，就是至少要有六只，六只可以，七只也可以。",
    "不少于六只，又不多于八只，六只，七只，八只，都能发车。",
    "听听发车条件，让小恐龙上车或者下车，再按发车。",
    "不多于是最多，不少于是最少，这两种说法，刚好相等都可以。",
  ],
  cave: [
    "看见小括号了吗，像两扇山洞门，我们要先算里面的。",
    "二十四减八加二，没有小括号，从左往右算，先减八，再加二，得到十八。",
    "二十四减去括号里的八加二，要先把八和二加成十。",
    "现在才轮到外面的减号，二十四减十，得十四。",
    "点一下山洞里的两个数，先算小括号里面的。",
    "先算小括号里面，再把结果放回原来的位置，看看山洞外面是什么符号。",
  ],
  park: [
    "欢迎来到停车场，加号是开进来，减号是开出去。",
    "六十七加三十五减二十七，要开出去的二十七，最后一位是七。",
    "先从六十七里面开走二十七，两边的七正好减完，还剩四十。",
    "最后加上三十五，就是七十五，记得带着每个数前面的符号一起移动。",
    "找两个个位一样的数，一个开进来，一个开出去。",
    "看清减号，找一个个位和它相同的加数，先把它们相减。",
  ],
  ship: [
    "货船有八十六颗水晶，两个码头都要卸货。",
    "第一次卸三十七颗，第二次卸二十三颗，一共要卸多少呢？",
    "两张都是卸货单，合起来要用加法，三十七加二十三，正好是六十。",
    "把这六十颗一起卸下，八十六减六十，还剩二十六颗。",
    "把两张卸货单拖到一起，先算一共要卸多少。",
    "两次都在拿走，先把拿走的数加起来，再从原来的数量里减掉。",
  ],
  radio: [
    "收到指挥中心的信号，有时用眼睛看，有时只用耳朵听。",
    "先听第一个数，八，把它放在心里。",
    "听到加五，就把心里的八，变成十三。",
    "再听到减三，十三减三，答案就是十。",
    "记住心里的数，最后把答案填进去。",
    "不用一次记住所有数字，每听到一个，就把心里的答案更新一下。",
  ],
  cup: [
    "运动会开始啦，有看算式的，有听算式的，还有可以在纸上圈一圈的题。",
    "看算式时，先找能凑整的数字。",
    "听算时，先听完再填答案，笔算时，可以用手指圈数，连线，写草稿。",
    "准备好了，就来试试吧，做完一起回看。",
    "把答案填好，再去下一题。",
    "再读一遍题，看看能不能把它变成一道更简单的算式。",
  ],
};
for (const [i, part] of ["intro", "why", "how", "end", "task", "dad"].entries())
  group(
    i === 5 ? "dad" : "guide",
    Object.fromEntries(
      Object.entries(lessons).map(([name, list]) => [
        "camp-" + part + "-" + name,
        list[i],
      ]),
    ),
  );
group("guide", {
  cHello: "小宝，欢迎参加决赛训练营，点今天的挑战就能出发啦！",
  cPair: "先算这一对，结果是多少呢？",
  cLeft: "把剩下的数也算进去，一共有多少？",
  cTotal: "现在把算式算完吧。",
  cBox: "先算一共要拿走多少吧。",
  cGap: "这两个还没凑整，看看个位，再找找吧。",
  cSign: "看清楚，有一个数的前面应该是减号哦。",
  cShip: "两张卸货单要合起来算，试试加法吧。",
  cInside: "小括号里面的先算哦。",
  cCancel: "加上和减去同一个数，刚好抵消，就像车开进来，又开出去。",
  cPut: "点两个挨着的数，让小括号把它们包起来，得到目标数。",
  cGo: "看看这次，哪些数字都符合条件，把它们全选出来吧。",
  cMore: "最少还要上车几只才够呢？",
  cSmall: "数量还不够，再多一点试试。",
  cLarge: "超过要求啦，少一点试试。",
  cEqual: "刚刚好也可以哦，检查一下边上的数字。",
  cStrict: "这次要比它多，或者比它少，刚好一样可不行。",
  cWrong: "这一步再想一想，可以点爸爸听提示。",
  cTen: "数一数，新拼出来的那一根，算进去了吗？",
  cForgot: "检查一下，有没有落下还没算的数字？",
  cWait: "仔细听，听完再填答案。",
  cSee: "看一看，算一算，填上你的答案。",
  cFlash: "看清每一次变化，记住心里的数。",
  cOpen: "左括号。",
  cClose: "右括号。",
  cMinus: "减去。",
  cPlus: "加上。",
  cRight: "等于。",
  cGood: "你找到好办法啦！",
  cRetry: "换个办法就成功了，真棒！",
  cAnswer: "算对啦，再看看更方便的算法吧。",
  cReplay: "跟我一起，再走一遍。",
  cComplete: "这一轮完成啦，点一点你的运动装备吧！",
  cRead: "按一下喇叭，就能再听一遍。",
  cCount: "先算这一步，选好数字，点对勾。",
  cMix: "先想一想，从哪里开始算最方便呢？",
  cLower: "不少于，就是至少要有。",
  cUpper: "不多于，就是最多只能有。",
  cGT: "要比这个数多。",
  cLT: "要比这个数少。",
  cAnd: "同时还要满足。",
  cHas: "车上已经有。",
  cSeat: "只小恐龙。",
  cMin: "至少要有。",
  cMax: "最多只能有。",
  cEgg: "请选出符合条件的恐龙蛋数量。",
  cFruit: "请选出符合条件的水果数量。",
  cChoose: "点一点发亮的数字，下一步你来试一试。",
  cCarry: "十根长条，可以拼成一整板，也就是一百。",
});
for (const [id, prompt] of Object.entries({
  le: "不多于#只。",
  ge: "不少于#只。",
  gt: "比#只多。",
  lt: "比#只少。",
  at: "车上有#只。",
  least: "至少#只。",
  most: "最多#只。",
  few: "最少#只。",
  max: "至多#只。",
}))
  series("guide", "cb" + id, 0, 14, prompt);
group("dad", {
  cFirst: "先从这个数开始，看看它的个位。",
  cDemo: "看这两个数，先算这一步，再自己试一次。",
  cBus: "点亮的数字也符合条件哦。",
  cPutHelp: "想想要先算哪一步，再把小括号套在它的两边。",
  cHear: "咱们放慢一点，一步一步算，算出一个数后，就记住新的数。",
  cExtra: "看看离目标还差多少，已经坐在车上的不用再数一次。",
});
for (const [id, prompt] of Object.entries({
  le: "不多于#个。",
  ge: "不少于#个。",
  gt: "比#个多。",
  lt: "比#个少。",
}))
  series("guide", "cf" + id, 4, 13, prompt);
group("guide", {
  cLift:
    "每箱十颗，按一下吊钩，把这些整箱的水晶一起卸下，再数一数船上还剩多少。",
  cRod: "把两边的小方块拼起来，看看多出了几根长条。",
  cMove: "这里的括号可以挪一挪，试试另一边。",
  cReview: "做完啦，点上面的题号，看看每一步怎么算吧。",
  cBusOK: "符合条件，可以出发！",
  cTens: "先把整十合起来，再加剩下的个位。",
});
// The number train uses the same two voices as the rest of the island.
group("guide", {
  railStart: "小宝，车厢能装十颗水晶，先点九，装上九颗吧！",
  railNine: "还空一格，九加几，正好是十呢？",
  railNext: "又来了一节空车厢，这次点二试试。",
  railTwo: "已经有两颗了，再放几颗就满啦？",
  railTap: "点一个数，把水晶装进车厢吧！",
  railSpace: "数一数，还空几格，点一个数把它填满吧！",
  railChoose: "看看哪两个数能凑成十，点一点，把它们装在一起。",
  railMixed: "先看看个位，谁和谁加起来，正好是十呢？",
  railFourteen: "这次有两位数，点十四，看看它怎么装。",
  railSplit: "十四里有一个十，还有四颗，四和几能凑成十呢？",
  railOnes: "整十已经装好了，再看看，个位还差几颗？",
  railFull: "装满了，正好是十！",
  railTwenties: "两个十，合起来是二十！",
  railThirty: "三个十，合起来是三十！",
  railLater: "这里没有能跟它凑十的朋友，先留着，换一个数试试。",
  railLoose: "还有没上车的数，点一下，把它也带上吧！",
  railLastFive: "还剩一个五，别落下它，点五上车吧！",
  railCount: "先数整十，点一点车厢上的数，听听一共有几个十。",
  railAddTens: "先算装满的车厢，一共有多少呢，用下面的数字填一填。",
  railLast: "现在，加上最后剩下的数，一共有多少颗呢？",
  railPlusFive: "两个十是二十，再加上五，是多少呢，点数字，填好后按对勾。",
  railRight: "都装好啦，点发车，让小火车开起来吧！",
  railShort: "还没装满，看看空格，换一个数试一试。",
  railOver: "装不下啦，换一个小一点的数试试。",
  railCheck: "看一看车厢里的数，再算一次吧。",
  railAll: "每个数只用一次，看看还有哪两个数能凑成十。",
  railAgain: "按刚才的顺序，再看一遍吧！",
  railTry: "轮到你啦，先找能凑成十的两个数。",
  railIntroEnd: "先凑十，再加剩下的数，算起来就快啦，点发车吧！",
});
group("dad", {
  railDadFirst: "先找一个大一点的数，想一想，它还差几才到十？",
  railDadHoles: "一个空格，放一颗水晶，数数有几个空格，再去找那个数。",
  railDadPair: "看发光的两个数，中间隔得再远，也可以先把它们加起来。",
  railDadSingle: "车票上还没打勾的数，也要算进去哦。",
  railDadCount: "从有十的车厢开始，十，二十，这样十个十个地数。",
  railDadLast: "把整十的结果记在心里，再把橙色车厢里的数加上去。",
  railDadTens: "先把个位拼成一个十，别忘了加上原来就有的十。",
  railDadShow: "跟我一起看一遍，再自己试一试。",
});
for (let n = 1; n <= 9; n++)
  group("guide", {
    ["railNeed" + n]: `看看空格，还差${n === 2 ? "两" : chinese(n)}颗。`,
    ["railMake" + n]: `${chinese(n)}加${chinese(10 - n)}，正好是十！`,
  });
group("guide", {
  railAcross: "隔着几个数，也可以先加，接着点二试试吧！",
  railOrder: "连加可以换顺序，先凑十，再加剩下的，点发车吧！",
  railRemain: "还有两个数，点一个，再点另一个，别漏掉它们哦！",
  railNextTen: "把刚才的结果留下，再加橙色车厢里的数。",
  railCountMore: "数得好，点下一节车厢，把它也加进来。",
  railTensFirst: "先看发光的车厢，十个十个地数一数。",
});
group("guide", {
  brickStart: "小宝，点三十六，看看它里面藏着什么。",
  brickSix: "三十六，有三根十，还有六小块，谁的个位是四呢？",
  brickNext: "六十先放在这里，再点四十七试试。",
  brickSeven: "四十七的个位是七，再来几块，正好拼成十呢？",
  brickTry: "这次你来，先点一个两位数吧。",
  brickPick: "看看个位，先找能凑成十的两个数。",
  brickGap: "一根代表十，看看中间的小方块，还差几块能凑成十呢？",
  brickMore: "这组拼好啦，把剩下的两个数也拼一拼。",
  brickJoin: "正好十块，点一下，把它们拼成一根吧！",
  brickSixJoin: "六加四，正好是十，点一下，把十块拼成一根！",
  brickSevenJoin: "七加三又凑成了十，把它们也拼成一根吧！",
  brickSixCount: "原来有五根，又拼出一根，点数一数，听听一共有多少。",
  brickTenCount: "九根添上新的一根，变成十根，一起来数数吧！",
  brickCount: "金色的是新拼的一根，点数一数，十个十个地数吧。",
  brickPair: "别忘了新拼的一根，这一组是多少呢？",
  brickWrite: "把刚才数到的数，填进问号里吧。",
});
group("guide", {
  brickPlate: "十个十就是一百，填好数字，再按对勾。",
  brickPack: "两组都拼好啦，点合起来，看看能不能拼出一整板。",
  brickPackSmall: "两组都拼好啦，点合起来，把长条放到一起吧。",
  brickBoard: "十根拼成一百，旁边还有几根十，一共是多少呢？",
  brickHundred: "十根正好拼成一整板，一整板是多少呢？",
  brickFinal: "一根是十，这些长条合起来是多少呢？",
  brickAdd: "一整板是一百，六根是六十，一百加六十，是多少呢？",
  brickTotal: "把两组的数加起来，算一算，一共是多少呢？",
  brickHundredMore: "记得把这一整板的一百也加进去哦。",
  brickOnes: "每根都有十块，十个十个地数一数。",
  brickRetry: "看看长条和算式，再算一遍吧。",
  brickShort: "还有空格，换一个个位更大的数试试。",
  brickOver: "小方块装不下啦，找一个个位更小的数吧。",
  brickWin: "先看个位，凑十拼成一根，再算整十，点出货吧！",
  brickShow: "再看一遍，你是怎么把个位拼成十的。",
  brickNote: "看，隔着别的数，也能把它们加在一起。",
});
group("dad", {
  brickDadPick: "只看每个数最右边的数字，哪两个加起来是十呢？",
  brickDadGap: "中间还空着几格，就去找个位是几的数。",
  brickDadJoin: "十个小方块可以换一根，点中间的按钮，把它们拼起来。",
  brickDadCount: "先数蓝绿色的长条，再加上金色的一根，一根要算十哦。",
  brickDadAdd: "先看有没有一整板，一板是一百，一根是十。",
  brickDadHelp: "跟爸爸一起数一遍，再自己填一填。",
});
// A single pack keeps the counting beats together even on a slow connection.
group(
  "guide",
  Object.fromEntries(
    Array.from({ length: 16 }, (_, i) => {
      const value = (i + 1) * 10;
      return ["brickN" + value, chinese(value) + "。"];
    }),
  ),
);
console.log(JSON.stringify(packs));
