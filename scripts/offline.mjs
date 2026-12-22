// Self-contained desktop preview. The usual Pages build stays code-split.
import { build } from "vite";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const result = await build({
  base: "./",
  logLevel: "warn",
  build: {
    write: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const output = result.output;
const script = output.find(
  (item) => item.type === "chunk" && item.isEntry,
).code;
const style = output.find((item) => item.fileName.endsWith(".css")).source;
const files = {};
const artwork = (await readdir("public/art"))
  .filter((name) => name.endsWith(".webp"))
  .map((name) => "art/" + name);
const voicePack = JSON.parse(await readFile("src/voicePack.json", "utf8"));
const sounds = voicePack.files.map((name) => "voices/" + name);
for (const path of [...artwork, ...sounds]) {
  const data = await readFile("public/" + path);
  const mime = path.endsWith(".mp3") ? "audio/mpeg" : "image/webp";
  files[path] = "data:" + mime + ";base64," + data.toString("base64");
}
for (const name of ["practice", "parent"]) {
  const path = "camp/" + name + ".pdf";
  files[path] =
    "data:application/pdf;base64," +
    (await readFile("public/" + path)).toString("base64");
}
const html = output
  .find((item) => item.fileName === "index.html")
  .source.replace(/<script[^>]+><\/script>/g, "")
  .replace(/<link rel="stylesheet"[^>]+>/g, "")
  .replace("./art/dino0.webp", files["art/dino0.webp"])
  .replace("</head>", () => "<style>" + style + "</style></head>")
  .replace(
    "</body>",
    () =>
      "<script>window.islandFiles=" +
      JSON.stringify(files) +
      '</script><script type="module">' +
      script.replace(/<\/script/gi, "<\\/script") +
      "</script></body>",
  );
await mkdir("play", { recursive: true });
await writeFile("play/小宝的恐龙岛.html", html);
console.log("Saved play/小宝的恐龙岛.html");
