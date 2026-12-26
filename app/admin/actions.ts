"use server";
import { cookies } from "next/headers";
import { revalidateTag, updateTag } from "next/cache";
import { ADMIN_COOKIE, checkPassword, getSession, hashPassword, makeSessionValue, normId, requirePerm, sessionConfigured, verifyPassword, type Perm, type Session } from "../lib/admin-auth";
import { blocked, clearHits, hit } from "../lib/rate-limit";
import { allowAttempt, clearAttempts, clientIp } from "../lib/login-limit";
import { adminClient, BUCKET, serviceConfigured } from "../lib/supabase-server";
import { parsePrice } from "../lib/utils";
import { logAudit } from "../lib/audit";
import { COLLECTIONS } from "../lib/collections";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

// الدخول: سيب خانة البريد/الرقم فاضية لو أنت المالك (باسورد الموقع الرئيسي)، أو اكتب بريد/رقم المشرف وباسورده.
// كل الجلسات بقت مربوطة بصف في admin_users، ومفيش أي حساب بيعدّي من غير صف مفعّل.
export async function login(identifier: string, password: string) {
  if (!sessionConfigured()) return { ok: false as const, error: "ADMIN_SESSION_SECRET مش متظبط في Vercel (32 حرف على الأقل)." };

  const ip = await clientIp();
  const id = normId(identifier ?? "");
  const idKey = `login|${id || "owner"}`;
  // طبقتين: حد دايم لكل IP في قاعدة البيانات، وحد لكل حساب في نفس السيرفر (بيغطي المحاولات من IPs مختلفة)
  if (blocked(idKey, 5)) return { ok: false as const, error: "محاولات غلط كتير. جرّب تاني بعد 15 دقيقة." };
  if (!(await allowAttempt(ip))) return { ok: false as const, error: "محاولات كتير من الشبكة دي. جرّب تاني بعد 15 دقيقة." };

  let sess: Omit<Session, "exp"> | null = null;
  const sb = serviceConfigured ? adminClient() : null;

  if (!id) {
    // باسورد المالك اللي في متغيرات البيئة: بيدخل على حساب المالك المفعّل في قاعدة البيانات،
    // ولو جدول المشرفين فاضي خالص بيعمل حساب المالك أول مرة (عشان مايتقفلش بره لوحة التحكم).
    if (sb && checkPassword(password ?? "")) {
      const { count, error } = await sb.from("admin_users").select("id", { count: "exact", head: true });
      if (error) return { ok: false as const, error: "جدول المشرفين مش جاهز. شغّل supabase-orders.sql في Supabase الأول." };
      if (!count) {
        const { data: created } = await sb
          .from("admin_users")
          .insert({ identifier: "owner", name: "المالك", role: "owner", password_hash: hashPassword(password) })
          .select("id, name")
          .single();
        if (created) sess = { uid: String(created.id), role: "owner", name: String(created.name) };
      }
      if (!sess) {
        const { data: owner } = await sb.from("admin_users").select("id, name").eq("role", "owner").eq("active", true).limit(1).maybeSingle();
        if (owner) sess = { uid: String(owner.id), role: "owner", name: String(owner.name) };
      }
    }
  } else if (sb) {
    const { data } = await sb.from("admin_users").select("id, name, role, active, password_hash").eq("identifier", id).maybeSingle();
    const ok = verifyPassword(password ?? "", data?.password_hash ?? DUMMY_HASH);
    if (data && data.active && ok) {
      sess = { uid: data.id as string, role: data.role as "owner" | "editor", name: data.name as string };
      await sb.from("admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", data.id);
    }
  }

  if (!sess) {
    hit(idKey, 15 * 60_000);
    await sleep(800);
    return { ok: false as const, error: "البيانات غلط" };
  }
  clearHits(idKey);
  await clearAttempts(ip);
  (await cookies()).set(ADMIN_COOKIE, makeSessionValue(sess), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  await logAudit({ ...sess, exp: 0 }, { action: "auth.login", entity: "auth", entityId: sess.uid, summary: sess.name + " دخل لوحة التحكم" });
  return { ok: true as const, role: sess.role };
}

export async function logout() {
  const s = await getSession();
  if (s) await logAudit(s, { action: "auth.logout", entity: "auth", entityId: s.uid, summary: s.name + " خرج من لوحة التحكم" });
  (await cookies()).delete(ADMIN_COOKIE);
}

// تصريحات مؤقتة عشان المتصفح يرفع الصور مباشرة لـ Supabase (من غير ما تعدّي على سيرفر Vercel)
export async function createUploadUrls(count: number) {
  if (!(await requirePerm("products"))) throw new Error("unauthorized");
  const sb = adminClient();
  const out: { path: string; token: string; publicUrl: string }[] = [];
  for (let i = 0; i < Math.min(count, 10); i++) {
    const path = `products/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? "upload url failed");
    out.push({ path, token: data.token, publicUrl: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
  }
  return out;
}

type Input = { id?: number; category: string; description: string; price: string; images: string[]; oldPrice?: string; tags?: string[]; available?: boolean ; model?: string; imageColors?: string[] };

export async function saveProduct(input: Input) {
  if (!(await requirePerm("products"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const category = input.category.trim();
  const description = input.description.trim();
  const price = parsePrice(input.price);
  if (!category || category.length > 60) return { ok: false as const, error: "القسم مطلوب" };
  if (!description || description.length > 2000) return { ok: false as const, error: "الوصف مطلوب" };
  if (!Number.isFinite(price) || price < 0) return { ok: false as const, error: "السعر غير صحيح" };
  const images = input.images.filter((s) => typeof s === "string" && s.length < 600).slice(0, 10);

  const oldRaw = (input.oldPrice ?? "").trim();
  const old_price = oldRaw ? parsePrice(oldRaw) : null;
  if (old_price !== null && (!Number.isFinite(old_price) || old_price <= 0)) return { ok: false as const, error: "السعر قبل التخفيض غير صحيح" };
  const valid: string[] = COLLECTIONS.map((c) => c.key);
  const tags = (input.tags ?? []).filter((t) => valid.includes(t));

  const sb = adminClient();
  const model = (input.model ?? "").trim().slice(0, 120);
  // لون كل صورة: مصفوفة بنفس ترتيب الصور اللي بتتحفظ، كل عنصر اسم لون من ألوان المنتج أو نص فاضي.
  const image_colors = Array.isArray(input.imageColors)
    ? images.map((_, i) => {
        const v = input.imageColors?.[i];
        return typeof v === "string" ? v.trim().slice(0, 40) : "";
      })
    : null;
  const row: Record<string, unknown> = { category, description, price, images, old_price, tags, available: input.available !== false, model: model || null };
  if (image_colors) row.image_colors = image_colors;
  const hint = " (هل شغّلت supabase-collections.sql؟)";
  const name = description.split("|")[0].trim();
  // «الموديل» عمود اختياري: لو الـSQL بتاعه لسه ماشتغلش والعمود مش موجود، بنحفظ باقي البيانات
  // عادي وبنرجّع تحذير — الحفظ مايفشلش بسببه.
  const noModelCol = (e: { code?: string; message?: string } | null) =>
    !!e && /model/i.test(e.message ?? "") && (e.code === "42703" || e.code === "PGRST204" || /column/i.test(e.message ?? ""));
  // «لون كل صورة» عمود اختياري كمان (image_colors): لو الـSQL بتاعه لسه ماشتغلش، بنحفظ باقي البيانات
  // عادي وبنرجّع تحذير — الحفظ مايفشلش بسببه.
  const noImageColorsCol = (e: { code?: string; message?: string } | null) =>
    !!e && /image_colors/i.test(e.message ?? "") && (e.code === "42703" || e.code === "PGRST204" || /column/i.test(e.message ?? ""));
  const write = async (payload: Record<string, unknown>): Promise<{ error: { code?: string; message?: string } | null; data?: unknown }> => {
    if (input.id) {
      const { error } = await sb.from("products").update(payload).eq("id", input.id);
      return { error };
    }
    const { data, error } = await sb.from("products").insert(payload).select("id").single();
    return { error, data };
  };
  const payload: Record<string, unknown> = { ...row };
  let res = await write(payload);
  let droppedModel = false, droppedColors = false;
  for (let guard = 0; guard < 3 && res.error; guard++) {
    if (!droppedColors && "image_colors" in payload && noImageColorsCol(res.error)) {
      delete payload.image_colors; droppedColors = true;
    } else if (!droppedModel && "model" in payload && noModelCol(res.error)) {
      delete payload.model; droppedModel = true;
    } else break;
    res = await write(payload);
  }
  if (res.error) return { ok: false as const, error: (res.error.message ?? "فشل الحفظ") + hint };
  const savedRow: Record<string, unknown> = payload;
  const warnings: string[] = [];
  if (droppedModel) warnings.push("خانة «الموديل» مش متسجلة: عمود model لسه مش موجود في الداتابيز. شغّل supabase-product-model.sql مرة واحدة.");
  if (droppedColors) warnings.push("لون كل صورة مش متسجل: عمود image_colors لسه مش موجود في الداتابيز. شغّل supabase-image-colors.sql مرة واحدة.");
  const warning = warnings.length ? warnings.join(" ") : undefined;
  if (input.id) {
    const { data: beforeRow } = await sb.from("products").select("category, description, price, images, old_price, tags, available").eq("id", input.id).maybeSingle();
    await logAudit(session, { action: "product.update", entity: "product", entityId: input.id, summary: name, before: beforeRow ?? null, after: savedRow });
  } else {
    const newId = (res.data as { id?: number } | null | undefined)?.id;
    if (!newId) return { ok: false as const, error: "فشل الحفظ" + hint };
    await logAudit(session, { action: "product.create", entity: "product", entityId: newId, summary: name, after: savedRow });
  }
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return warning ? { ok: true as const, warning } : { ok: true as const };
}

export async function deleteProduct(id: number) {
  if (!(await requirePerm("products"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const sb = adminClient();
  const { data } = await sb.from("products").select("description, category, price, old_price, images, tags, available").eq("id", id).single();
  // نمسح الصور المرفوعة على Supabase بس (الصور اللي في public مش بنلمسها)
  const marker = `/object/public/${BUCKET}/`;
  const paths = ((data?.images as string[] | undefined) ?? [])
    .filter((u) => u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1]));
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, { action: "product.delete", entity: "product", entityId: id, summary: String(data?.description ?? "").split("|")[0].trim(), before: data ?? null });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const };
}

// ---------- تعديل كل الأسعار بنسبة (بدالة SQL في Supabase، مع نسخة احتياطية للتراجع) ----------
export async function adjustPrices(pct: number, roundTo: number) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  if (!Number.isFinite(pct) || pct <= -90 || pct > 500) return { ok: false as const, error: "النسبة غير صحيحة" };
  const round_to = [1, 5, 10].includes(roundTo) ? roundTo : 1;
  const { data, error } = await adminClient().rpc("adjust_prices", { pct, round_to }).abortSignal(AbortSignal.timeout(30000));
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-prices.sql؟)` };
  const count = Number(data);
  // الدفعة بتتسجل في السجل، واسم الفاعل بيتكتب على صفوف price_backup (الأسعار القديمة مش بنكرّرها في جدول تاني)
  let batchId: string | null = null;
  try {
    const { data: b } = await adminClient().from("price_backup").select("batch_id").order("created_at", { ascending: false }).limit(1).maybeSingle();
    batchId = (b?.batch_id as string | undefined) ?? null;
    if (batchId) {
      await adminClient().from("price_backup").update({ actor_uid: session?.uid ?? null, actor_name: session?.name ?? null, actor_role: session?.role ?? null }).eq("batch_id", batchId);
    }
  } catch (e) {
    console.error("price batch stamp failed:", (e as Error).message);
  }
  await logAudit(session, {
    action: "prices.adjust", entity: "price_batch", entityId: batchId,
    summary: `عدّل ${count} سعر بنسبة ${pct > 0 ? "+" : ""}${pct}% (تقريب لـ ${round_to})`,
    after: { count, pct, round_to },
  });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const, count };
}

export async function undoPriceChange() {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const sb = adminClient();
  // بنصوّر الدفعة قبل الرجوع لأن دالة الرجوع بتمسح صفوفها من price_backup
  let batchId: string | null = null;
  let lines: { id: number; desc: string; from: number; to: number }[] = [];
  try {
    const { data: b } = await sb.from("price_backup").select("batch_id").order("created_at", { ascending: false }).limit(1).maybeSingle();
    batchId = (b?.batch_id as string | undefined) ?? null;
    if (batchId) {
      const { data: old } = await sb.from("price_backup").select("product_id, old_price").eq("batch_id", batchId).limit(2000);
      const ids = (old ?? []).map((r) => Number(r.product_id));
      const now = new Map<number, { price: number; desc: string }>();
      for (let i = 0; i < ids.length; i += 150) {
        const { data: ps } = await sb.from("products").select("id, price, description").in("id", ids.slice(i, i + 150));
        for (const p of ps ?? []) now.set(Number(p.id), { price: Number(p.price), desc: String(p.description ?? "").split("|")[0].trim().slice(0, 40) });
      }
      lines = (old ?? []).map((r) => {
        const id = Number(r.product_id);
        const cur = now.get(id);
        return { id, desc: cur?.desc ?? "", from: cur?.price ?? 0, to: Number(r.old_price) };
      }).slice(0, 1000);
    }
  } catch (e) {
    console.error("undo snapshot failed:", (e as Error).message);
  }
  const { data, error } = await adminClient().rpc("undo_last_price_change").abortSignal(AbortSignal.timeout(30000));
  if (error) return { ok: false as const, error: error.message };
  const count = Number(data);
  await logAudit(session, { action: "prices.undo", entity: "price_batch", entityId: batchId, summary: `رجّع ${count} سعر لسعرهم القديم`, after: { count, lines } });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const, count };
}

// ---------- عرض العروسة (من منتجات الكتالوج) ----------
type BundleInput = {
  id?: number; title: string; description: string; price: string;
  productItems: { id: number; qty: number }[]; notes: string[]; active: boolean;
  offerEndsAt?: string; // وقت انتهاء العرض (datetime-local) - فاضي يعني عرض مفتوح
  giftId?: number | null; // هدية العرض: بتظهر جوه العرض بسعر 0 ومش بتتحسب في عدده
};

export async function saveBundle(input: BundleInput) {
  if (!(await requirePerm("offers"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const title = input.title.trim();
  const description = input.description.trim();
  const price = parsePrice(input.price);
  if (!title || title.length > 120) return { ok: false as const, error: "اسم العرض مطلوب" };
  if (description.length > 3000) return { ok: false as const, error: "الوصف طويل أوي" };
  if (!Number.isFinite(price) || price < 0) return { ok: false as const, error: "السعر غير صحيح" };
  const product_items = (input.productItems ?? [])
    .filter((x) => Number.isInteger(x.id) && x.id > 0)
    .slice(0, 300)
    .map((x) => ({ id: x.id, qty: Math.min(99, Math.max(1, Math.floor(Number(x.qty) || 1))) }));
  // الهدية: عنصر واحد في نفس العمود مع gift:true، وبتتشال من المنتجات المدفوعة لو كانت متكررة
  const giftId = Number.isInteger(input.giftId) && Number(input.giftId) > 0 ? Number(input.giftId) : null;
  const paid_items = giftId ? product_items.filter((x) => x.id !== giftId) : product_items;
  const all_items = giftId ? [...paid_items, { id: giftId, qty: 1, gift: true }] : paid_items;
  const items = (input.notes ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 20);
  if (paid_items.length === 0) return { ok: false as const, error: "اختار منتج واحد على الأقل للعرض" };

  const rawEnd = (input.offerEndsAt ?? "").trim();
  const endDate = rawEnd ? new Date(rawEnd) : null;
  if (rawEnd && (!endDate || Number.isNaN(endDate.getTime()))) return { ok: false as const, error: "وقت انتهاء العرض غير صحيح" };
  const offer_ends_at = endDate ? endDate.toISOString() : null;

  const row = { title, description, price, product_items: all_items, items, active: !!input.active, offer_ends_at };
  const sb = adminClient();
  const { data: beforeRow } = input.id
    ? await sb.from("bundles").select("title, description, price, product_items, items, active, offer_ends_at").eq("id", input.id).maybeSingle()
    : { data: null };
  const { error } = input.id ? await sb.from("bundles").update(row).eq("id", input.id) : await sb.from("bundles").insert(row);
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-collections.sql و supabase-coupons.sql؟)` };
  await logAudit(session, {
    action: input.id ? "bundle.update" : "bundle.create", entity: "bundle", entityId: input.id ?? null,
    summary: title, before: beforeRow ?? null, after: row,
  });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("bundles"); } catch { try { revalidateTag("bundles", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const };
}

export async function deleteBundle(id: number) {
  if (!(await requirePerm("offers"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const sb = adminClient();
  const { data: beforeRow } = await sb.from("bundles").select("title, description, price, product_items, items, active, offer_ends_at").eq("id", id).maybeSingle();
  const { error } = await sb.from("bundles").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, { action: "bundle.delete", entity: "bundle", entityId: id, summary: String(beforeRow?.title ?? ""), before: beforeRow ?? null });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("bundles"); } catch { try { revalidateTag("bundles", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const };
}

// ---------- أقسام الرئيسية: إضافة/إزالة منتج من قسم ----------
export async function setSection(productId: number, key: string, on: boolean) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const valid: string[] = COLLECTIONS.map((c) => c.key);
  if (!valid.includes(key)) return { ok: false as const, error: "قسم غير معروف" };
  const sb = adminClient();
  const { data, error } = await sb.from("products").select("tags, description, old_price").eq("id", productId).single();
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-collections.sql؟)` };
  const set = new Set<string>((data?.tags as string[] | null) ?? []);
  if (on) set.add(key); else set.delete(key);
  const patch: Record<string, unknown> = { tags: Array.from(set) };
  if (!on && key === "sale") patch.old_price = null; // إزالته من التخفيضات تمسح السعر قبل التخفيض
  const { error: e2 } = await sb.from("products").update(patch).eq("id", productId);
  if (e2) return { ok: false as const, error: e2.message };
  await logAudit(session, {
    action: "product.section", entity: "product", entityId: productId,
    summary: (on ? "ضاف المنتج لـ " : "شال المنتج من ") + key + (String(data?.description ?? "") ? " — " + String(data?.description).split("|")[0].trim() : ""),
    before: { tags: (data?.tags as string[] | null) ?? [], old_price: data?.old_price ?? null },
    after: patch,
  });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const };
}

export async function setOldPrice(productId: number, value: string) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const raw = value.trim();
  const n = raw ? parsePrice(raw) : null;
  if (n !== null && (!Number.isFinite(n) || n <= 0)) return { ok: false as const, error: "السعر غير صحيح" };
  const sb = adminClient();
  const { data: beforeRow } = await sb.from("products").select("description, old_price").eq("id", productId).maybeSingle();
  const { error } = await sb.from("products").update({ old_price: n }).eq("id", productId);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, {
    action: "product.old_price", entity: "product", entityId: productId,
    summary: String(beforeRow?.description ?? "").split("|")[0].trim() || undefined,
    before: { old_price: beforeRow?.old_price ?? null }, after: { old_price: n },
  });
  // updateTag = مسح فوري (الزائر اللي بعد الحفظ بيشوف التعديل على طول)،
  // والـrevalidateTag احتياطي لو الدالة مش متاحة في السياق ده.
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const };
}

// ---------- ترتيب المنتجات (جوه الأقسام وفي الرئيسية) ----------
// بياخد قايمة الـ ids بترتيبها الجديد وبيكتب لكل منتج رقمه (1، 2، 3 ...).
// الترتيب في القسم بيتكتب في sort_order، وترتيب الرئيسية في home_order — حقلين منفصلين.
export async function saveProductOrder(input: { scope: "category" | "home"; category?: string; ids: number[] }) {
  if (!(await requirePerm("products"))) return { ok: false as const, error: "غير مصرح" };
  const session = await getSession();
  const ids = (input.ids ?? []).filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length === 0) return { ok: false as const, error: "مفيش منتجات في القايمة" };
  if (ids.length > 3000) return { ok: false as const, error: "القايمة كبيرة أوي" };
  if (new Set(ids).size !== ids.length) return { ok: false as const, error: "في منتج مكرر في القايمة، حدّث الصفحة وحاول تاني" };

  const col = input.scope === "home" ? "home_order" : "sort_order";
  const sb = adminClient();
  const rows = ids.map((id, i) => ({ id, [col]: i + 1 }));

  // بنكتب على دفعات. الـupsert بيعدّل الصفوف الموجودة بس (كل الـ ids جاية من الداتابيز نفسها)،
  // ولو اترفض بنرجع نكتب صف صف عشان الترتيب مايضيعش.
  const CHUNK = 200;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const part = rows.slice(i, i + CHUNK);
    const { error } = await sb.from("products").upsert(part, { onConflict: "id" });
    if (!error) continue;
    for (const r of part) {
      const { error: e2 } = await sb.from("products").update({ [col]: (r as Record<string, number>)[col] }).eq("id", r.id);
      if (e2) {
        const missing = /column .* does not exist|could not find the .* column|schema cache/i.test(e2.message);
        return { ok: false as const, error: missing ? "شغّل ملف supabase-ordering.sql في Supabase الأول" : e2.message };
      }
    }
  }

  await logAudit(session, {
    action: "products.order", entity: "product", entityId: null,
    summary: input.scope === "home" ? `رتّب ${ids.length} منتج في الصفحة الرئيسية` : `رتّب ${ids.length} منتج في قسم ${input.category ?? ""}`,
    after: { scope: input.scope, category: input.category ?? null, first: ids.slice(0, 10) },
  });
  // updateTag = تحديث فوري (اللي بيحفظ يشوف ترتيبه على طول)، والـrevalidateTag احتياطي
  try { updateTag("products"); } catch { try { revalidateTag("products", "hours"); } catch { /* التحديث لو فشل ميفشلش الحفظ */ } }
  return { ok: true as const, count: ids.length };
}
