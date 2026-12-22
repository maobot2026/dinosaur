// Editable source for the two one-page A4 handouts. Run on a machine with Chinese fonts.
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const art = async (key) =>
  "data:image/webp;base64," +
  (await readFile("public/art/" + key + ".webp")).toString("base64");
const questions = [
  [
    "8＋3＋6＋2＋5＋7＋4",
    "35",
    "8＋2、3＋7、6＋4 各凑成 10，还剩 5。",
    "找完三对，谁还没上车？",
  ],
  [
    "16＋3＋12＋7＋4＋8＋1",
    "51",
    "16＋4＝20，12＋8＝20，3＋7＝10，最后加 1。",
    "能不能凑出两个 20？",
  ],
  [
    "34＋46＋26＋54",
    "160",
    "34＋26＝60，46＋54＝100。",
    "先看看个位，凑成十后多了几根十格条？",
  ],
  [
    "76＋39－36",
    "79",
    "先算 76－36＝40，再算 40＋39。",
    "减号带着谁？哪个加数也以 6 结尾？",
  ],
  ["83－26－34", "23", "83－(26＋34)＝83－60。", "两次一共拿走了多少？"],
  [
    "29－(9＋3)",
    "17",
    "先算 9＋3＝12，再从 29 里减 12。",
    "手指先盖住括号外面的数。",
  ],
  [
    "29－(9－3)",
    "23",
    "先算 9－3＝6，再算 29－6。",
    "和上一题比，括号里哪个符号变了？",
  ],
  [
    "27＋18＋13－18",
    "40",
    "加 18 又减 18，抵消后还剩 27＋13。",
    "哪两次改变刚好能抵消？",
  ],
  [
    "巴士上要有不少于 6 只、不多于 9 只恐龙。",
    "6、7、8、9",
    "两个条件要同时满足，6 和 9 都要圈。",
    "刚好 6 只或刚好 9 只，能发车吗？",
  ],
  [
    "船上有 7 颗蛋，需要至少 12 颗。",
    "5 颗",
    "12－7＝5，7＋5 刚好达到要求。",
    "如果只添 4 颗，够不够？",
  ],
];
const browser = await chromium.launch();
const page = await browser.newPage();
const styles = `@page{size:A4;margin:0} *{box-sizing:border-box} body{margin:0;font-family:"PingFang SC","Noto Sans CJK SC",sans-serif;color:#153747}main{padding:11mm 14mm 8mm;height:297mm;display:flex;flex-direction:column}
header,footer{display:flex;align-items:center;gap:5mm}header{padding-bottom:4mm;border-bottom:1mm solid #0b706e}
header img{width:21mm;height:22mm;object-fit:contain}header span{font-size:10pt;letter-spacing:1pt;color:#116362;font-weight:bold}
h1{font-size:21pt;margin:1mm 0 0}header aside{margin-left:auto;font-size:11pt;line-height:2.2}
h2{font-size:13pt;margin:5mm 0 2mm;color:#12655b}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:2.7mm 4mm}
section{border:.32mm solid #94b2b6;border-radius:3mm;position:relative;padding:3mm}
i{font-size:10pt;font-weight:800;font-style:normal;display:inline-flex;align-items:center;justify-content:center;background:#e2f2ed;border:.23mm solid #8bb4a9;width:7mm;height:7mm;vertical-align:middle;border-radius:50%;margin-right:2.6mm;color:#074c46}
.math{font-size:14.5pt;font-weight:650;line-height:1.5}
.math section{height:31.4mm}
.math section:nth-child(-n+2){grid-column:span 2;height:28mm}
.math section:after{content:"";position:absolute;bottom:6.5mm;left:12mm;right:5mm;border-bottom:.27mm dashed #bdcbcf}
.word{font-size:12pt;font-weight:bold;line-height:1.6;margin-bottom:3mm}
.word div{padding-top:2.5mm;margin-left:10mm}
.word strong{letter-spacing:2pt;font-size:14pt}
footer{margin-top:auto;border-top:.4mm solid #0b706e;padding-top:3mm;color:#42636a;font-size:10pt;justify-content:space-between}
article{display:grid;grid-template-columns:39mm 1fr;align-items:center;gap:3mm;border-bottom:.27mm solid #bdd4d7;min-height:17mm;font-size:10.5pt;line-height:1.52}
article b{font-size:11.5pt;color:#0b615c}
article em{display:block;font-style:normal;color:#754416}
.note{font-size:10.6pt;line-height:1.7;margin:1mm 0 2mm} .audio{padding:3mm 4mm;background:#edf7f4;border-radius:2mm;line-height:1.85;font-size:11pt}`;
try {
  for (const name of ["practice", "parent"]) {
    const kid = name === "practice";
    const content = kid
      ? `<h2>先看一看，圈出想先算的数，再写答案。</h2>
 <div class="grid math">${questions
   .slice(0, 8)
   .map(([q], i) => `<section><i>${i + 1}</i>${q}＝</section>`)
   .join("")}</div>
 <h2>想一想，再圈一圈、填一填。</h2>
 <section class="word"><i>9</i>${questions[8][0]}<div>圈出能发车的数量　 <strong>5　6　7　8　9　10</strong></div></section>
 <section class="word"><i>10</i>${questions[9][0]}<div>最少还要装上 __________ 颗蛋。</div></section>`
      : `<h2>先听小宝讲，再给一句提示</h2>
 <p class="note">先问“你想先算哪一步？”他能自己找到一条正确的路就让他继续。卡住时只读棕色的提示。算完后请他指一指，看看每个数是不是都用过一次。</p>
 ${questions.map(([, answer, step, hint], i) => `<article><b><i>${i + 1}</i>${answer}</b><div>${step}<em>${hint}</em></div></article>`).join("")}
 <h2>加练听算 · 只念算式，不读答案</h2>
 <div class="audio">每项间隔约一秒。先听完再写，可以重听。<br>① 八，加七。　　　　② 十六，减九。<br>③ 九，加六，减五。　④ 十八，减七，加四。<br><b>答案　① 15　　 ② 7　　 ③ 10　　 ④ 15</b></div>`;
    await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${styles}</style><main>
 <header><img src="${await art(kid ? "dino0" : "dino1")}"><div><span>小宝的恐龙岛　/　决赛训练营</span><h1>${kid ? "巧算小挑战" : "陪练讲解卡"}</h1></div>
 <aside>${kid ? "姓名　____________<br>日期　____________" : "对应《巧算小挑战》<br>家长留存"}</aside></header>
 ${content}<footer><span>${kid ? "完成后，挑一道题讲讲你是怎么算的吧！" : "下一轮换一组数，让小宝自己选方法。"}</span><b>恐龙岛　·　${kid ? "练习卷" : "家长版"}</b></footer></main></html>`);
    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
    });
    for (const dir of ["output/pdf", "public/camp"]) {
      await mkdir(dir, { recursive: true });
      await writeFile(dir + "/" + name + ".pdf", pdf);
    }
  }
} finally {
  await browser.close();
}
