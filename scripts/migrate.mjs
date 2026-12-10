// نقل المنتجات من public/data/all-products.json إلى Supabase
// التشغيل:  node --env-file=.env.local scripts/migrate-products.mjs
// اختياري:  --with-images  (يرفع الصور المحلية كمان على Supabase Storage)
//           --force        (يضيف حتى لو الجدول فيه منتجات)
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error(
    "ناقص NEXT_PUBLIC_SUPABASE_URL أو SUPABASE_SERVICE_ROLE_KEY في .env.local",
  );
  process.exit(1);
}
console.log("🔍 بنحاول نتصل بالرابط:", url);
console.log(
  "🔑 المفتاح بيبدأ بـ:",
  key ? key.substring(0, 15) + "..." : "مش موجود",
);
const sb = createClient(url, key, { auth: { persistSession: false } });
const withImages = process.argv.includes("--with-images");
const force = process.argv.includes("--force");
const BUCKET = "product-images";

const toLatin = (s) =>
  String(s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const parsePrice = (v) =>
  Number(
    toLatin(v)
      .replace(/[٬،,]/g, "")
      .replace(/[^\d.]/g, ""),
  );
const MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const { count, error: cErr } = await sb
  .from("products")
  .select("*", { count: "exact", head: true });
if (cErr) {
  console.error("مشكلة في الاتصال التفصيلية:", cErr);
  process.exit(1);

}
if (count > 0 && !force) {
  console.error(
    `الجدول فيه ${count} منتج بالفعل. استخدم --force لو عايز تضيف تاني (هيتكرروا).`,
  );
  process.exit(1);
}

const products = JSON.parse(
  fs.readFileSync("public/data/all-products.json", "utf8"),
);
console.log(`هننقل ${products.length} منتج...`);

const rows = [];
let uploaded = 0;
for (const [i, p] of products.entries()) {
  let images = p.images ?? [];
  if (withImages) {
    const out = [];
    for (const [j, img] of images.entries()) {
      const file = path.join("public", img);
      if (!fs.existsSync(file)) {
        out.push(img);
        continue;
      }
      const dest = `legacy/${i}-${j}-${path.basename(img)}`;
      const { error } = await sb.storage
        .from(BUCKET)
        .upload(dest, fs.readFileSync(file), {
          contentType:
            MIME[path.extname(file).toLowerCase()] ??
            "application/octet-stream",
          cacheControl: "31536000",
          upsert: true,
        });
      if (error) {
        console.warn("فشل رفع", img, error.message);
        out.push(img);
        continue;
      }
      out.push(sb.storage.from(BUCKET).getPublicUrl(dest).data.publicUrl);
      uploaded++;
    }
    images = out;
    if (i % 20 === 0) console.log(`  ${i}/${products.length}`);
  }
  rows.push({
    category: (p.category || "غير مصنف").trim(),
    description: p.description,
    price: parsePrice(p.price),
    images,
    created_at: null,
  });
}

for (let i = 0; i < rows.length; i += 200) {
  const { error } = await sb.from("products").insert(rows.slice(i, i + 200));
  if (error) {
    console.error("فشل الإدخال:", error.message);
    process.exit(1);
  }
}
console.log(
  `تم نقل ${rows.length} منتج${withImages ? ` ورفع ${uploaded} صورة` : ""}.`,
);
