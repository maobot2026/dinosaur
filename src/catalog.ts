export const regions = [
  {
    name: "彩虹矿山",
    icon: "train",
    verb: "发车",
    levels: ["小火车司机", "矿洞挖宝", "环山特快", "深洞寻宝"],
    x: 22,
    y: 71,
    px: 23,
    py: 70,
  },
  {
    name: "瀑布峡谷",
    icon: "bag",
    verb: "搭桥",
    levels: ["造桥工程师", "恐龙弹弹跳", "桥墩大挑战", "连跳彩虹岛"],
    x: 33,
    y: 35,
    px: 28,
    py: 37,
  },
  {
    name: "恐龙孵化谷",
    icon: "egg",
    verb: "充能",
    levels: ["神奇天平", "水果翻翻乐", "蛋里的秘密", "果园大丰收"],
    x: 51,
    y: 58,
    px: 51,
    py: 55,
  },
  {
    name: "水晶港口",
    icon: "boat",
    verb: "启航",
    levels: ["超级起重机", "水闸工程师", "码头卸货", "水库大调度"],
    x: 80,
    y: 79,
    px: 77,
    py: 77,
  },
  {
    name: "火山遗迹",
    icon: "diamond",
    verb: "开门",
    levels: ["水晶光线迷宫", "时光小侦探", "光之遗迹", "失落的时光"],
    x: 74,
    y: 33,
    px: 74,
    py: 32,
  },
];

export const dinos = [
  ["小橙", "霸王龙", "勇敢的领队", "霸王龙的前爪只有两根手指。"],
  ["蓝蓝", "三角龙", "爱搭桥的小工匠", "三角龙的大头上长着三只角。"],
  ["长脖", "腕龙", "温柔的瞭望员", "腕龙的前腿比后腿长，能吃到高处的树叶。"],
  ["团团", "剑龙", "喜欢晒太阳", "剑龙的背上有两排大骨板。"],
  ["紫点", "迅猛龙", "跑得飞快", "迅猛龙身上也长着羽毛。"],
  ["桃桃", "副栉龙", "岛上的小歌手", "副栉龙头上长长的冠里面有弯曲的气道。"],
  ["小风", "无齿翼龙", "好奇的飞行员", "翼龙是会飞的爬行动物，是恐龙的亲戚。"],
  ["坚果", "甲龙", "慢悠悠的护卫", "甲龙的尾巴末端像一个大锤子。"],
  ["红帆", "棘龙", "天生的游泳迷", "棘龙背上的高棘看起来像一面帆。"],
  ["泡泡", "肿头龙", "爱动脑筋", "肿头龙的头顶有一层很厚的骨头。"],
  [
    "雪团",
    "始祖鸟",
    "喜欢收集羽毛",
    "始祖鸟有翅膀，也有牙齿和长长的骨质尾巴。",
  ],
  [
    "金宝",
    "黄金霸王龙",
    "守护火山的岛主",
    "金宝是岛上的幻想伙伴。真正的霸王龙能长到约十二米长。",
  ],
];
export const legacyIds = ["rex", "trike", "brachio", "stego", "raptor"];
export const relics: Record<string, string> = {
  bridge: "山谷小桥",
  nest: "暖暖蛋窝",
  supply: "河边补给车",
};
declare global {
  interface Window {
    islandFiles?: Record<string, string>;
  }
}
export const asset = (path: string) =>
  window.islandFiles?.[path] ?? import.meta.env.BASE_URL + path;
export const art = (name: string) => asset("art/" + name + ".webp");
export const zoneOf = (level: number) => Math.floor(level / 4);
export const titleOf = (level: number) =>
  regions[zoneOf(level)].levels[level % 4];
