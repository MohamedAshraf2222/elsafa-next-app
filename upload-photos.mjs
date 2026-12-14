// رفع فولدر public/photos لـ Supabase Storage والتأكد إن كل صورة مستخدمة في الموقع موجودة.
// الاستخدام (من فولدر المشروع):
//   node scripts/upload-photos.mjs            رفع الصور + فحص قاعدة البيانات
//   node scripts/upload-photos.mjs --check    فحص بس من غير رفع (اعمله قبل ما تمسح الفولدر)
//   node scripts/upload-photos.mjs --rewrite  بعد الرفع: يحوّل مسارات photos/x.jpg في الجداول لروابط Supabase كاملة
// لازم في .env.local: NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "@supabase/supabase-js";
import {
  readFileSync,
  readdirSync,
  existsSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, extname } from "node:path";

const BUCKET = "product-images";
const args = new Set(process.argv.slice(2));
if (existsSync(".env.local"))
  for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]])
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, ""),
  key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error(
    "ناقص NEXT_PUBLIC_SUPABASE_URL أو SUPABASE_SERVICE_ROLE_KEY في .env.local",
  );
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const pub = (p) =>
  `${url}/storage/v1/object/public/${BUCKET}/${p.split("/").map(encodeURIComponent).join("/")}`;
const TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < list.length) {
        const x = list[i++];
        await fn(x);
      }
    }),
  );
}

if (!args.has("--check")) {
  const dir = "public/photos";
  if (!existsSync(dir)) {
    console.error(
      "مفيش فولدر public/photos هنا. شغّل السكريبت من فولدر المشروع.",
    );
    process.exit(1);
  }
  const KEEP_LOCAL = new Set(["logo.png", "logo.jpg", "hero.jpg"]); // دول فاضلين محليين ومش بيترفعوا
  const files = readdirSync(dir).filter(
    (f) => TYPES[extname(f).toLowerCase()] && !KEEP_LOCAL.has(f),
  );
  // اللي اترفع قبل كده (بنفس الحجم) بيتخطّاه، فتقدر تشغّل السكريبت تاني وهو يكمّل من حيث وقف
  const have = new Map();
  for (let off = 0; ; off += 1000) {
    const { data, error } = await sb.storage
      .from(BUCKET)
      .list("photos", { limit: 1000, offset: off });
    if (error || !data) break;
    for (const o of data) have.set(o.name, o.metadata?.size);
    if (data.length < 1000) break;
  }
  const todo = files.filter((f) => have.get(f) !== statSync(join(dir, f)).size);
  console.log(
    `في ${files.length} صورة محليّة، منهم ${files.length - todo.length} مرفوعين قبل كده، والباقي ${todo.length} هيترفع.`,
  );
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let ok = 0;
  const bad = [];
  await pool(todo, 3, async (f) => {
    const body = readFileSync(join(dir, f));
    let err;
    for (let t = 0; t < 6; t++) {
      try {
        const { error } = await sb.storage
          .from(BUCKET)
          .upload(`photos/${f}`, body, {
            contentType: TYPES[extname(f).toLowerCase()],
            upsert: true,
            cacheControl: "31536000",
          });
        if (!error) {
          err = null;
          break;
        }
        err = error.message;
      } catch (e) {
        err = String(e.cause?.code || e.message);
      }
      await sleep(1000 * 2 ** t); // 1ث، 2ث، 4ث... وبعدين يحاول تاني
    }
    if (err) bad.push(`${f}: ${err}`);
    else process.stdout.write(`\rاترفع ${++ok} / ${todo.length}   `);
  });
  console.log(`\nاترفع ${ok} من ${todo.length}.`);
  if (bad.length) {
    writeFileSync("upload-failed.txt", bad.join("\n"));
    console.log(
      `فشل ${bad.length} صورة (اتسجلوا في upload-failed.txt). شغّل السكريبت تاني وهيحاول فيهم بس.`,
    );
  }
}

// فحص كل صورة مستخدمة في المنتجات والعروض
const refs = new Set();
const tables = [
  ["products", "images"],
  ["bundles", "images"],
];
const rows = {};
for (const [t, c] of tables) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb
      .from(t)
      .select(`id, ${c}`)
      .range(from, from + 999);
    if (error) {
      console.log(`تخطيت ${t}: ${error.message}`);
      break;
    }
    all.push(...data);
    if (data.length < 1000) break;
  }
  rows[t] = all;
  for (const r of all)
    for (const p of r[c] || [])
      if (p && !/^https?:\/\//.test(p)) refs.add(p.replace(/^\/+/, ""));
}
for (const k of ["photos/logo.png", "photos/logo.jpg", "photos/hero.jpg"])
  refs.delete(k);
const missing = [];
await pool([...refs], 8, async (p) => {
  try {
    const r = await fetch(pub(p), { method: "HEAD" });
    if (!r.ok) missing.push(p);
  } catch {
    missing.push(p);
  }
});
console.log(`\nفحصت ${refs.size} صورة نسبية مستخدمة في الموقع.`);
if (missing.length)
  console.log(
    `⚠ ناقصة في Supabase (${missing.length}). متمسحش الفولدر المحلي قبل ما تتعالج:\n` +
      missing.join("\n"),
  );
else
  console.log(
    "✔ كل الصور موجودة في Supabase. تقدر تمسح باقي صور photos بأمان (غير logo.png و logo.jpg و hero.jpg) (بعد Deploy الكود الجديد).",
  );

if (args.has("--rewrite") && !missing.length) {
  for (const [t, c] of tables)
    for (const r of rows[t] || []) {
      const next = (r[c] || []).map((p) =>
        p && !/^https?:\/\//.test(p) ? pub(p.replace(/^\/+/, "")) : p,
      );
      if (JSON.stringify(next) !== JSON.stringify(r[c])) {
        const { error } = await sb
          .from(t)
          .update({ [c]: next })
          .eq("id", r.id);
        if (error) console.log(`${t} #${r.id}: ${error.message}`);
      }
    }
  console.log(
    "تم تحويل المسارات لروابط Supabase كاملة. أعمل Deploy أو حدّث الـ cache من لوحة التحكم.",
  );
}
