import sharp from "sharp";
import fs from "fs";
import path from "path";

const [srcDir, outPng] = process.argv.slice(2);
if (!srcDir || !outPng) {
  console.error("usage: node montage.mjs <srcDir> <outPng>");
  process.exit(1);
}

const exts = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (exts.has(path.extname(e.name).toLowerCase())) out.push(p);
  }
  return out;
}

const files = walk(srcDir).sort();
const COLS = 5;
const CELL = 240;
const PAD = 6;
const LABEL = 22;
const cellH = CELL + LABEL;
const rows = Math.ceil(files.length / COLS);
const W = COLS * (CELL + PAD) + PAD;
const H = rows * (cellH + PAD) + PAD;

const legend = [];
const composites = [];

for (let i = 0; i < files.length; i++) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const x = PAD + col * (CELL + PAD);
  const y = PAD + row * (cellH + PAD);
  legend.push(`${i}\t${files[i]}`);
  try {
    const thumb = await sharp(files[i])
      .resize(CELL, CELL, { fit: "contain", background: "#222" })
      .toBuffer();
    composites.push({ input: thumb, left: x, top: y });
  } catch {
    // skip unreadable
  }
  const svg = Buffer.from(
    `<svg width="${CELL}" height="${LABEL}"><rect width="100%" height="100%" fill="#000"/><text x="6" y="16" font-family="sans-serif" font-size="14" fill="#fff">#${i}</text></svg>`
  );
  composites.push({ input: svg, left: x, top: y + CELL });
}

await sharp({
  create: { width: W, height: H, channels: 3, background: "#111" },
})
  .composite(composites)
  .png()
  .toFile(outPng);

console.log(legend.join("\n"));
console.log(`\n${files.length} images -> ${outPng}`);
