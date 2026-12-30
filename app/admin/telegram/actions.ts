"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { getSession, requirePerm } from "../../lib/admin-auth";
import { logAudit } from "../../lib/audit";
import { adminClient, BUCKET } from "../../lib/supabase-server";
import { cleanTitle, tgCall, tgDownload } from "../../lib/telegram";
import { parsePrice } from "../../lib/utils";

type Approve = { ids: number[]; dropIds?: number[]; category?: string; description?: string; price?: string };

// الموافقة: بنحمّل الصور من تليجرام ونرفعها لـ Supabase، وننشئ المنتج، ونعلّم البوست إنه اتنشر
export async function approvePost(input: Approve) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const category = String(input.category ?? "").trim();
  const description = cleanTitle(String(input.description ?? "")); // العنوان بيتنضف من الإيموشن حتى لو اتكتب بإيدك
  const price = parsePrice(String(input.price ?? ""));
  if (!category || category.length > 60) return { ok: false as const, error: "القسم مطلوب" };
  if (!description || description.length > 2000) return { ok: false as const, error: "الاسم مطلوب" };
  if (!Number.isFinite(price) || price < 0) return { ok: false as const, error: "السعر غير صحيح" };

  const sb = adminClient();
  const { data: rows, error: e0 } = await sb.from("tg_posts").select("id, file_id, message_id").in("id", input.ids.slice(0, 10)).eq("status", "pending").order("message_id");
  if (e0) return { ok: false as const, error: e0.message };
  if (!rows?.length) return { ok: false as const, error: "المنشور ده اتعالج قبل كده" };

  const paths: string[] = [];
  try {
    const urls = await Promise.all(
      rows.map(async (r, i) => {
        const img = await tgDownload(r.file_id);
        const path = `products/tg-${Date.now()}-${i}-${crypto.randomUUID().slice(0, 8)}.jpg`;
        const { error } = await sb.storage.from(BUCKET).upload(path, img.data, { contentType: img.type, cacheControl: "31536000" });
        if (error) throw new Error(error.message);
        paths.push(path);
        return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      })
    );
    const { data: prod, error } = await sb.from("products").insert({ category, description, price, images: urls, tags: [] }).select("id").single();
    if (error || !prod) throw new Error(error?.message ?? "فشل الحفظ");
    // المنتج اتحفظ في جدول products، فنمسح المنشور (وأي صور استبعدتها) من tg_posts
    const drop = (input.dropIds ?? []).filter((n) => Number.isInteger(n)).slice(0, 10);
    const all = [...rows.map((r) => r.id), ...drop];
    const { error: delErr } = await sb.from("tg_posts").delete().in("id", all);
    if (delErr) await sb.from("tg_posts").update({ status: "approved", product_id: prod.id }).in("id", all); // احتياط: لو المسح فشل منظهرهوش تاني
    await logAudit(session, {
      action: "telegram.approve", entity: "product", entityId: prod.id,
      summary: description + " — من منشورات تليجرام",
      after: { category, description, price, images: urls, posts: all.length },
    });
    // revalidateTag مش updateTag: الكاش بيعلّم قديم والنسخة القديمة بتفضل شغالة لحد ما الجديدة تجهز،
    // فأي فشل في إعادة البناء ميوصّلش الزائر لصفحة 500.
    try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش النشر */ }
    return { ok: true as const };
  } catch (e) {
    if (paths.length) await sb.storage.from(BUCKET).remove(paths); // نمسح اللي اترفع لو حصل خطأ
    return { ok: false as const, error: (e as Error).message };
  }
}

export async function rejectPost(ids: number[]) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const clean = ids.slice(0, 10);
  const { error } = await adminClient().from("tg_posts").delete().in("id", clean).eq("status", "pending"); // الرفض = مسح نهائي من الجدول
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, { action: "telegram.reject", entity: "telegram_post", summary: "رفض " + clean.length + " منشور", before: { posts: clean } });
  return { ok: true as const };
}

// تصليح الويب هوك: تليجرام ممكن يفضل مسجل على دومين قديم (مثلاً دومين Vercel)، فالتحديثات تروح
// لمكان مش موجود ومحدش يشوف حاجة. الزرار ده بيسجل الويب هوك من جديد على الدومين اللي الصفحة مفتوحة عليه.
// ملاحظة: قائمة allowed_updates فيها أنواع القناة بس. لو عايزين رسايل الجروبات توصل كمان،
// لازم يتضاف "message" للقائمة دي، وإلا تليجرام مش هيبعتها خالص.
export async function fixWebhook(): Promise<{ ok: boolean; message: string }> {
  if (!(await requirePerm("owner"))) return { ok: false, message: "غير مصرح" };
  const session = await getSession();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return { ok: false, message: "TELEGRAM_WEBHOOK_SECRET مش متظبط في الاستضافة" };

  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host) return { ok: false, message: "مش قادر أقرأ دومين الموقع من الطلب" };
  const url = `https://${host}/api/telegram`;

  try {
    const res = await tgCall<boolean>("setWebhook", {
      url,
      secret_token: secret,
      allowed_updates: ["channel_post", "edited_channel_post"],
    });
    if (!res.ok) return { ok: false, message: res.description ?? "تليجرام رفض تسجيل الويب هوك" };
    await logAudit(session, { action: "telegram.webhook", entity: "telegram_post", summary: "تسجيل الويب هوك على " + url });
    revalidatePath("/admin/telegram");
    return { ok: true, message: `تم تسجيل الويب هوك على ${url}` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
