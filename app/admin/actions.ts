"use server";
import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { ADMIN_COOKIE, checkPassword, hashPassword, makeSessionValue, normId, requirePerm, sessionConfigured, verifyPassword, type Perm, type Session } from "../lib/admin-auth";
import { blocked, clearHits, hit } from "../lib/rate-limit";
import { allowAttempt, clearAttempts, clientIp } from "../lib/login-limit";
import { adminClient, BUCKET, serviceConfigured } from "../lib/supabase-server";
import { parsePrice } from "../lib/utils";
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
  return { ok: true as const, role: sess.role };
}

export async function logout() {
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

type Input = { id?: number; category: string; description: string; price: string; images: string[]; oldPrice?: string; tags?: string[] };

export async function saveProduct(input: Input) {
  if (!(await requirePerm("products"))) return { ok: false as const, error: "غير مصرح" };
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
  const row = { category, description, price, images, old_price, tags };
  const hint = " (هل شغّلت supabase-collections.sql؟)";
  if (input.id) {
    const { error } = await sb.from("products").update(row).eq("id", input.id);
    if (error) return { ok: false as const, error: error.message + hint };
  } else {
    const { data, error } = await sb.from("products").insert(row).select("id").single();
    if (error || !data) return { ok: false as const, error: (error?.message ?? "فشل الحفظ") + hint };
  }
  updateTag("products"); // الموقع يتحدث فوراً
  return { ok: true as const };
}

export async function deleteProduct(id: number) {
  if (!(await requirePerm("products"))) return { ok: false as const, error: "غير مصرح" };
  const sb = adminClient();
  const { data } = await sb.from("products").select("images").eq("id", id).single();
  // نمسح الصور المرفوعة على Supabase بس (الصور اللي في public مش بنلمسها)
  const marker = `/object/public/${BUCKET}/`;
  const paths = ((data?.images as string[] | undefined) ?? [])
    .filter((u) => u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1]));
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  updateTag("products");
  return { ok: true as const };
}

// ---------- تعديل كل الأسعار بنسبة (بدالة SQL في Supabase، مع نسخة احتياطية للتراجع) ----------
export async function adjustPrices(pct: number, roundTo: number) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  if (!Number.isFinite(pct) || pct <= -90 || pct > 500) return { ok: false as const, error: "النسبة غير صحيحة" };
  const round_to = [1, 5, 10].includes(roundTo) ? roundTo : 1;
  const { data, error } = await adminClient().rpc("adjust_prices", { pct, round_to }).abortSignal(AbortSignal.timeout(30000));
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-prices.sql؟)` };
  updateTag("products"); // الموقع يتحدث فوراً
  return { ok: true as const, count: Number(data) };
}

export async function undoPriceChange() {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const { data, error } = await adminClient().rpc("undo_last_price_change").abortSignal(AbortSignal.timeout(30000));
  if (error) return { ok: false as const, error: error.message };
  updateTag("products");
  return { ok: true as const, count: Number(data) };
}

// ---------- عرض العروسة (من منتجات الكتالوج) ----------
type BundleInput = {
  id?: number; title: string; description: string; price: string;
  productItems: { id: number; qty: number }[]; notes: string[]; active: boolean;
};

export async function saveBundle(input: BundleInput) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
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
  const items = (input.notes ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 20);
  if (product_items.length === 0) return { ok: false as const, error: "اختار منتج واحد على الأقل للعرض" };

  const row = { title, description, price, product_items, items, active: !!input.active };
  const sb = adminClient();
  const { error } = input.id ? await sb.from("bundles").update(row).eq("id", input.id) : await sb.from("bundles").insert(row);
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-collections.sql؟)` };
  updateTag("bundles");
  return { ok: true as const };
}

export async function deleteBundle(id: number) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const { error } = await adminClient().from("bundles").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  updateTag("bundles");
  return { ok: true as const };
}

// ---------- أقسام الرئيسية: إضافة/إزالة منتج من قسم ----------
export async function setSection(productId: number, key: string, on: boolean) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const valid: string[] = COLLECTIONS.map((c) => c.key);
  if (!valid.includes(key)) return { ok: false as const, error: "قسم غير معروف" };
  const sb = adminClient();
  const { data, error } = await sb.from("products").select("tags").eq("id", productId).single();
  if (error) return { ok: false as const, error: `${error.message} (هل شغّلت supabase-collections.sql؟)` };
  const set = new Set<string>((data?.tags as string[] | null) ?? []);
  if (on) set.add(key); else set.delete(key);
  const patch: Record<string, unknown> = { tags: Array.from(set) };
  if (!on && key === "sale") patch.old_price = null; // إزالته من التخفيضات تمسح السعر قبل التخفيض
  const { error: e2 } = await sb.from("products").update(patch).eq("id", productId);
  if (e2) return { ok: false as const, error: e2.message };
  updateTag("products");
  return { ok: true as const };
}

export async function setOldPrice(productId: number, value: string) {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const raw = value.trim();
  const n = raw ? parsePrice(raw) : null;
  if (n !== null && (!Number.isFinite(n) || n <= 0)) return { ok: false as const, error: "السعر غير صحيح" };
  const { error } = await adminClient().from("products").update({ old_price: n }).eq("id", productId);
  if (error) return { ok: false as const, error: error.message };
  updateTag("products");
  return { ok: true as const };
}
