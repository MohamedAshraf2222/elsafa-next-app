// بيضغط الصور القديمة في Supabase (بنفس الرابط) ويخليها تتكاش سنة، ويصغّر اللوجو والهيرو.
// من فولدر المشروع:
//   node --env-file=.env.local scripts/optimize-images.mjs           (تجربة: مبيغيرش حاجة)
//   node --env-file=.env.local scripts/optimize-images.mjs --apply   (ينفذ، بعد ما ياخد نسخة في image-backup/)
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const BUCKET = "product-images";
const BACKUP = "image-backup";
const CACHE = "31536000";
const MAX_SIDE = 1000;
const SKIP_UNDER = 150 * 1024;

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
if (!url || !key) throw new Error("محتاج NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY في .env.local");
const store = createClient(url, key, { auth: { persistSession: false } }).storage.from(BUCKET);

const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const kb = (n) => `${Math.round(n / 1024)}KB`;
const exists = (p) => access(p).then(() => true, () => false);

// النسخة الاحتياطية مبتتكتبش فوقها أبداً
async function backup(name, buf) {
  const dest = path.join(BACKUP, name);
  if (await exists(dest)) return;
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
}

async function shrink(buf, ext, max) {
  const img = sharp(buf).rotate().resize({ width: max, height: max, fit: "inside", withoutEnlargement: true });
  const out = ext === ".png" ? img.png({ palette: true, quality: 80, compressionLevel: 9 })
    : ext === ".webp" ? img.webp({ quality: 75 })
    : img.jpeg({ quality: 75, mozjpeg: true });
  const result = await out.toBuffer();
  return result.length < buf.length ? result : buf;
}

async function list(prefix = "") {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await store.list(prefix, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    for (const f of data) {
      const full = prefix ? `${prefix}/${f.name}` : f.name;
      if (f.id === null) all.push(...(await list(full)));
      else all.push({ name: full, size: f.metadata?.size ?? 0, cache: f.metadata?.cacheControl ?? "" });
    }
    if (data.length < 100) return all;
  }
}

let before = 0, after = 0, done = 0, failed = 0;

for (const f of await list()) {
  const ext = path.extname(f.name).toLowerCase();
  if (!TYPES[ext] || (f.size < SKIP_UNDER && f.cache.includes(CACHE))) continue;
  try {
    const { data, error } = await store.download(f.name);
    if (error) throw new Error(error.message);
    const original = Buffer.from(await data.arrayBuffer());
    const small = await shrink(original, ext, MAX_SIDE);
    before += original.length; after += small.length; done++;
    console.log(`${f.name}: ${kb(original.length)} -> ${kb(small.length)}`);
    if (!APPLY) continue;
    await backup(f.name, original);
    const up = await store.upload(f.name, small, { upsert: true, contentType: TYPES[ext], cacheControl: CACHE });
    if (up.error) throw new Error(up.error.message);
  } catch (e) {
    failed++;
    console.error(`فشل ${f.name}: ${e.message}`);
  }
}

for (const [file, max] of [["public/photos/logo.png", 256], ["public/photos/logo.jpg", 256], ["public/photos/hero.jpg", 1400]]) {
  if (!(await exists(file))) continue;
  const original = await readFile(file);
  const small = await shrink(original, path.extname(file), max);
  console.log(`${file}: ${kb(original.length)} -> ${kb(small.length)}`);
  if (APPLY && small !== original) {
    await backup(path.join("local", path.basename(file)), original);
    await writeFile(file, small);
  }
}

console.log(`\n${done} صورة: ${kb(before)} -> ${kb(after)} | فشل: ${failed}`);
if (!APPLY) console.log("دي تجربة بس. شغّل بـ --apply للتنفيذ.");
