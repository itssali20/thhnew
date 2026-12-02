import sharp from "sharp";

// usage: node crop.mjs <src> <out> <leftFrac> <topFrac> <wFrac> <hFrac>
// fractions are 0..1 of the source dimensions
const [src, out, l, t, w, h] = process.argv.slice(2);

const meta = await sharp(src).metadata();
const left = Math.round(Number(l) * meta.width);
const top = Math.round(Number(t) * meta.height);
const width = Math.round(Number(w) * meta.width);
const height = Math.round(Number(h) * meta.height);

await sharp(src)
  .extract({ left, top, width, height })
  .jpeg({ quality: 90 })
  .toFile(out);

console.log(`${out}  <- ${src}  [${left},${top} ${width}x${height}]`);
