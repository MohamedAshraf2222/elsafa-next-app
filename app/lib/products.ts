import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicClient, supabaseConfigured } from "./supabase-server";
import type { Product } from "./types";
import { norm, titleOf } from "./utils";
import { reportError } from "./error-report";

// الأعمدة المسموح بقراءتها في أي مكان. التكلفة مش منهم — بتتقرا بس من fetchCosts في الأدمن.
const PUBLIC_COLS = "id, category, description, price, images, created_at, old_price, tags, available, sort_order, home_order";

type Row = { id: number; category: string; description: string; price: number | string; images: string[] | null; created_at: string | null; old_price?: number | null; tags?: string[] | null; available?: boolean | null; sort_order?: number | null; home_order?: number | null };

export function mapRow(r: Row): Product {
  return {
    id: r.id,
    category: (r.category || "غير مصنف").trim(),
    description: r.description,
    price: String(r.price),
    images: r.images ?? [],
    created_at: r.created_at,
    old_price: r.old_price ?? null,
    tags: r.tags ?? [],
    available: r.available !== false,
    sort_order: r.sort_order ?? null,
    home_order: r.home_order ?? null,
  };
}

// آخر قراءة ناجحة، محفوظة في الذاكرة. لو Supabase وقع لحظة، الصفحة بتكمل بالنسخة دي
// بدل ما ترجع 500 أو شاشة بيضا. (الذاكرة بتتبني تاني مع أول قراءة بعد أي نشر.)
let lastGood: Product[] | null = null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// شبكة أو قاعدة بيانات بترفض لحظة: محاولة تانية وتالتة قبل ما نستسلم
async function withRetry<T>(fn: () => PromiseLike<T>, tries = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < tries - 1) await sleep(250 * (i + 1));
    }
  }
  throw lastErr;
}

// Supabase بيرجّع 1000 صف بس في الطلب الواحد، فبنجيب على دفعات
export async function fetchAllRows(client: SupabaseClient): Promise<Product[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    // بنسمّي الأعمدة بالاسم (مش *) عشان عمود التكلفة مايتسحبش أبداً في أي قراءة عامة.
    const { data, error } = await withRetry(() => client
      .from("products")
      .select(PUBLIC_COLS)
      // الترتيب اللي بيديره من صفحة «ترتيب المنتجات» في الأدمن هو الأول،
      // وبعده الأحدث، وبعده كود المنتج. المنتج اللي لسه مالهوش رقم (sort_order = null) بييجي بعد المرتّبين.
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: true })
      .range(from, from + 999));
    if (error) {
      // لو عمود من الأعمدة دي لسه مش موجود في قاعدة البيانات (نسخة قديمة)، بنرجع لـ * والسايت بيفضل شغال
      const fb = await withRetry(() => client.from("products").select("*").order("created_at", { ascending: false, nullsFirst: false }).order("id", { ascending: true }).range(from, from + 999));
      if (fb.error) throw new Error(fb.error.message);
      rows.push(...((fb.data ?? []) as Row[]));
      if (!fb.data || fb.data.length < 1000) break;
      continue;
    }
    rows.push(...(data as Row[]));
    if (!data || data.length < 1000) break;
  }
  return rows.map(mapRow);
}

// مخزّنة (cache) وبتتحدث فوراً لما الأدمن يضيف أو يعدّل أو يحذف (tag: products)
// cache(): كل نداء في نفس الريكوست بيرجّع نفس النتيجة من غير قراءة تانية،
// و"use cache" + cacheTag("products") هي كاش الداتا اللي بيتفضّى لما الأدمن يحفظ.
export const getProducts = cache(async (): Promise<Product[]> => {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  if (!supabaseConfigured) return []; // كل البيانات من Supabase بس، لو المتغيرات مش متضبطة الموقع بيظهر فاضي بدل ما يقع
  // المنتجات اللي مش متاحة بتتشال من كل الموقع (الرئيسية، الأقسام، البحث)
  try {
    const rows = await fetchAllRows(publicClient());
    lastGood = rows; // نسخة سليمة للطوارئ
    return rows.filter((p) => p.available !== false);
  } catch (e) {
    // قاعدة البيانات رفضت بعد كل المحاولات: بنكمل بآخر نسخة سليمة عندنا بدل 500.
    // ولو مفيش أي نسخة (أول تشغيل بعد نشر)، بنرمي الخطأ عشان تظهر صفحة خطأ حقيقية مش شاشة بيضا.
    await reportError(e, { where: "getProducts", note: "قراءة المنتجات فشلت" });
    if (lastGood) return lastGood.filter((p) => p.available !== false);
    throw e;
  }
});

// أسماء المنتجات المطبّعة → عدد المنتجات اللي بنفس الاسم.
// بتتحسب مرة واحدة جوه الكاش، بدل ما كل صفحة منتج تعيد المرور على ٨٥٠ منتج في الـmetadata
// عشان تعرف إذا كان اسمها مكرر (ودي كانت نقطة مشتركة بين كل صفحات المنتجات).
export const getTitleCounts = cache(async (): Promise<Record<string, number>> => {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  const rows = await getProducts();
  const out: Record<string, number> = {};
  for (const p of rows) {
    const k = norm(titleOf(p.description));
    if (!k) continue;
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
});

// نفس القراءة بس من غير فلتر — بتستخدمها صفحة المنتج عشان تقول "غير متاح" بدل 404
export async function getAllProductsIncludingHidden(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  if (!supabaseConfigured) return [];
  try {
    return await fetchAllRows(publicClient());
  } catch (e) {
    await reportError(e, { where: "getAllProductsIncludingHidden" });
    if (lastGood) return lastGood;
    throw e;
  }
}

// تكلفة المنتجات — للأدمن بس. لو العمود لسه مش موجود (السكربت ماتشغّلش) بترجّع {} والسايت بيفضل شغال.
export async function fetchCosts(client: SupabaseClient): Promise<Record<number, number | null>> {
  const out: Record<number, number | null> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("products").select("id, cost").order("id").range(from, from + 999);
    if (error) return {};
    for (const r of (data ?? []) as { id: number; cost: number | string | null }[]) {
      out[Number(r.id)] = r.cost === null || r.cost === undefined ? null : Number(r.cost);
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

// «لون كل صورة» — عمود اختياري في products اسمه image_colors: مصفوفة بنفس ترتيب صور المنتج،
// كل عنصر فيه اسم اللون اللي في الصورة (أو نص فاضي لو الصورة مش متحدد لها لون).
// لو الـSQL بتاعه لسه ماشتغلش والعمود مش موجود، بنرجّع [] والسايت بيفضل شغال من غير تبديل صور.
export async function fetchImageColors(client: SupabaseClient, id: number): Promise<string[]> {
  // لو الشبكة وقعت هنا، الصفحة كلها مينفعش تقع عشان ألوان الصور: بنرجّع [] ونكمل
  const { data, error } = await client.from("products").select("image_colors").eq("id", id).maybeSingle().then(
    (r) => r,
    () => ({ data: null, error: { message: "network" } as { message: string } })
  );
  if (error || !data) return [];
  const raw = (data as { image_colors?: unknown }).image_colors;
  return Array.isArray(raw) ? raw.map((v) => (typeof v === "string" ? v : "")) : [];
}

// نفس العمود بس لكل المنتجات مرة واحدة — للأدمن عشان يعرض اللون المحفوظ لكل صورة.
export async function fetchAllImageColors(client: SupabaseClient): Promise<Record<number, string[]>> {
  const out: Record<number, string[]> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("products").select("id, image_colors").order("id").range(from, from + 999);
    if (error) return {};
    for (const r of (data ?? []) as { id: number; image_colors?: unknown }[]) {
      const raw = r.image_colors;
      if (Array.isArray(raw)) out[Number(r.id)] = raw.map((v) => (typeof v === "string" ? v : ""));
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

// «الموديل» عمود اختياري في products، وبيتقرا للأدمن بس (مش داخل PUBLIC_COLS عشان واجهة العميل ما تتأثرش).
// لو العمود لسه مش موجود في الداتابيز (الـSQL ماشتغلش) بنرجّع map فاضي بدل ما نوقع الصفحة.
export async function fetchModels(client: SupabaseClient): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("products").select("id, model").order("id").range(from, from + 999);
    if (error) return {};
    for (const r of (data ?? []) as { id: number; model: string | null }[]) {
      if (r.model) out[r.id] = String(r.model);
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}
