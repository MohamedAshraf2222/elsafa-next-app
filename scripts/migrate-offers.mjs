import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("ناقص المفاتيح في .env.local");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

async function migrateOffers() {
  try {
    const filePath = "public/data/offers.json";
    if (!fs.existsSync(filePath)) {
      console.error(`❌ ملف العروض مش موجود في المسار: ${filePath}`);
      return;
    }

    const rawData = fs.readFileSync(filePath, "utf8");
    const offers = JSON.parse(rawData);

    console.log(`⏳ بنجيب المنتجات من قاعدة البيانات عشان نربطها بالعروض...`);

    // 1. بنجيب كل المنتجات من Supabase
    const { data: products, error: pError } = await sb
      .from("products")
      .select("id, description"); // أو name حسب اللي موجود في جدولك

    if (pError) {
      console.error("❌ مشكلة في جلب المنتجات:", pError.message);
      return;
    }

    // 2. بنعمل خريطة (Map) تربط اسم المنتج بالـ ID بتاعه في قاعدة البيانات
    const productMap = new Map(
      products.map((p) => [p.description?.trim(), p.id]),
    );
    // ملاحظة: لو اسم المنتج في جدول products اسمه name مش description، غير الكلمة دي

    console.log(`⏳ بدء نقل ${offers.length} عرض إلى قاعدة البيانات...`);

    const rows = [];
    for (const o of offers) {
      // بنجيب اسم المنتج من ملف العروض (سواء كان اسمه name أو title)
      const prodName = o.name || o.title;
      const pId = productMap.get(prodName?.trim());

      if (!pId) {
        console.warn(
          `⚠️ المنتج "${prodName}" مش موجود في جدول المنتجات، هيتخطى.`,
        );
        continue;
      }

      rows.push({
        product_id: pId,
        quantity: o.quantity || 1, // لو مفيش كمية بنحط 1
      });
    }

    if (rows.length === 0) {
      console.log(
        "❌ مفيش عروض اتطابقت مع المنتجات، تأكد إن أسماء المنتجات متطابقة.",
      );
      return;
    }

    // 3. بنرفع العروض
    const { error } = await sb.from("offers").insert(rows);

    if (error) {
      console.error("❌ فشل الإدخال:", error.message);
    } else {
      console.log(`✅ تم نقل ${rows.length} عرض بنجاح!`);
    }
  } catch (err) {
    console.error("❌ حصل خطأ:", err);
  }
}

migrateOffers();
