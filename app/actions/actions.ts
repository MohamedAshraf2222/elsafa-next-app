"use server";
import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { ADMIN_COOKIE, adminToken, checkPassword, isAdmin } from "../lib/admin-auth";
import { adminClient, BUCKET } from "../lib/supabase-server";
import { parsePrice } from "../lib/utils";

export async function login(password: string) {
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 800)); // تبطيء المحاولات الغلط
    return { ok: false as const };
  }
  (await cookies()).set(ADMIN_COOKIE, adminToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return { ok: true as const };
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
}

// تصريحات مؤقتة عشان المتصفح يرفع الصور مباشرة لـ Supabase (من غير ما تعدّي على سيرفر Vercel)
export async function createUploadUrls(count: number) {
  if (!(await isAdmin())) throw new Error("unauthorized");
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

type Input = { id?: number; category: string; description: string; price: string; images: string[] };

export async function saveProduct(input: Input) {
  if (!(await isAdmin())) return { ok: false as const, error: "غير مصرح" };
  const category = input.category.trim();
  const description = input.description.trim();
  const price = parsePrice(input.price);
  if (!category || category.length > 60) return { ok: false as const, error: "القسم مطلوب" };
  if (!description || description.length > 2000) return { ok: false as const, error: "الوصف مطلوب" };
  if (!Number.isFinite(price) || price < 0) return { ok: false as const, error: "السعر غير صحيح" };
  const images = input.images.filter((s) => typeof s === "string" && s.length < 600).slice(0, 10);

  const sb = adminClient();
  const row = { category, description, price, images };
  const { error } = input.id
    ? await sb.from("products").update(row).eq("id", input.id)
    : await sb.from("products").insert(row);
  if (error) return { ok: false as const, error: error.message };
  updateTag("products"); // الموقع يتحدث فوراً
  return { ok: true as const };
}

export async function deleteProduct(id: number) {
  if (!(await isAdmin())) return { ok: false as const, error: "غير مصرح" };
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