import fs from "node:fs/promises";
import { build } from "esbuild";
const assets = {};
for (const dir of ["cmaps", "standard_fonts"]) {
  const base = "node_modules/pdfjs-dist/" + dir + "/";
  for (const name of await fs.readdir(base))
    if (/\.(bcmap|ttf|pfb)$/.test(name))
      assets[name] = (await fs.readFile(base + name)).toString("base64");
}
await fs.writeFile("src/assets.json", JSON.stringify(assets));
const names={write:"type",outline:"list-tree",savePdf:"save",exit:"minimize-2",sun:"sun",moon:"moon",search:"search",bubble:"message-square-text",trash:"trash-2",eye:"eye",book:"book-open",folder:"folder-open",file:"file-text",left:"chevron-left",right:"chevron-right",minus:"minus",plus:"plus",panel:"panel-right",marker:"highlighter",close:"x",disk:"hard-drive",check:"check",note:"bookmark",reader:"book-open",dash:"layout-dashboard",lib:"library",read:"timer",goals:"flag",stats:"chart-column",hist:"calendar-days",set:"settings",more:"ellipsis"};
const icons={};
for(const [key,name] of Object.entries(names)){
 const svg=await fs.readFile("node_modules/lucide-static/icons/"+name+".svg","utf8");
 icons[key]=svg.slice(svg.indexOf("<svg")).replace("<svg",'<svg aria-hidden="true"');
}
const js = (
  await build({
    define:{APP_ICONS:JSON.stringify(icons)},
    entryPoints: ["src/boot.ts"],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    loader: { ".pdf": "base64" },
    logLevel: "silent",
  })
).outputFiles[0].text;
const css = (await Promise.all(["style","design"].map(name=>fs.readFile("src/"+name+".css","utf8")))).join("\n");
let html = await fs.readFile("src/template.html", "utf8");
html = html
  .replace("/*STYLE*/", () => css)
  .replace("/*APP*/", () => js.replace(/<\/script/gi, "<\\/script"));
await fs.mkdir("dist", { recursive: true });
await fs.writeFile("dist/index.html", html);
await fs.mkdir('dist/ocr',{recursive:true});
for(const [source,name] of [['tesseract.js/dist/worker.min.js','worker.min.js'],['tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],['@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz','por.traineddata.gz']])await fs.copyFile('node_modules/'+source,'dist/ocr/'+name);
