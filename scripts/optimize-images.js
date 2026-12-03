// Makes smaller WebP copies of everything in public/images so pages don't
// ship 4 MB phone photos to a 300px box. Originals are never touched (the
// CMS points at them), the copies go to public/_img and a list of what got
// made goes to app/data/images.json. app/components/Img.tsx reads that list
// to build srcsets, and anything not in it just uses the original file.
//
// Runs before `next dev` and `next build`. Only redoes an image when the
// source is newer than its copies, so it's quick after the first run.

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// widths each image gets copies at (only the ones smaller than the original)
const WIDTHS = [128, 256, 384, 640, 1080, 1920];

const root = process.cwd();
const srcDir = path.join(root, 'public', 'images');
const outDir = path.join(root, 'public', '_img');
const manifestFile = path.join(root, 'app', 'data', 'images.json');
const raster = /\.(png|jpe?g|webp)$/i;
const maxWidth = WIDTHS[WIDTHS.length - 1];

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

// public/images/gallery/a b.JPEG -> { url: /images/gallery/a b.JPEG, out: public/_img/gallery/a b.JPEG.640.webp }
const toUrl = (file) => '/images/' + path.relative(srcDir, file).split(path.sep).join('/');
const outFile = (file, width) => path.join(outDir, path.relative(srcDir, file) + `.${width}.webp`);

const isFresh = (src, outs) => {
  const srcTime = fs.statSync(src).mtimeMs;
  return outs.every((out) => fs.existsSync(out) && fs.statSync(out).mtimeMs >= srcTime);
};

async function main() {
  const started = Date.now();
  const sources = fs.existsSync(srcDir) ? walk(srcDir).filter((f) => raster.test(f)) : [];
  const manifest = {};
  const expected = new Set();
  let made = 0;
  let skipped = 0;

  for (const src of sources) {
    try {
      const meta = await sharp(src).metadata();
      // EXIF orientation 5-8 means the photo is stored sideways
      const rotated = (meta.orientation ?? 1) >= 5;
      const width = rotated ? meta.height : meta.width;

      // every standard width smaller than the original, plus the original
      // size itself when it's not huge (so small images still get a WebP)
      const widths = WIDTHS.filter((w) => w < width);
      if (width <= maxWidth) widths.push(width);

      const outs = widths.map((w) => outFile(src, w));
      outs.forEach((o) => expected.add(o));
      manifest[toUrl(src)] = widths;

      if (isFresh(src, outs)) {
        skipped++;
        continue;
      }

      fs.mkdirSync(path.dirname(outs[0]), { recursive: true });
      // .rotate() bakes the EXIF orientation in, since the copies don't keep EXIF
      const base = sharp(src).rotate();
      await Promise.all(
        widths.map((w, i) =>
          base
            .clone()
            .resize({ width: w, withoutEnlargement: true })
            .webp({ quality: 80, smartSubsample: true })
            .toFile(outs[i]),
        ),
      );
      made++;
    } catch (err) {
      // leave it out of the manifest so the site falls back to the original
      console.warn(`optimize-images: skipped ${toUrl(src)} (${err.message})`);
    }
  }

  // clear out copies of images that were deleted or renamed
  let removed = 0;
  if (fs.existsSync(outDir)) {
    for (const file of walk(outDir)) {
      if (!expected.has(file)) {
        fs.unlinkSync(file);
        removed++;
      }
    }
  }

  fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
  fs.writeFileSync(manifestFile, JSON.stringify(manifest) + '\n');

  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`optimize-images: ${made} resized, ${skipped} up to date, ${removed} stale copies removed (${secs}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
