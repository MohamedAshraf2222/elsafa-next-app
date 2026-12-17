"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, requirePerm } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";
import { logAudit } from "../../lib/audit";
import { parsePrice } from "../../lib/utils";

const back = (msg: string) => "/admin/coupons?" + msg;
const err = (m: string) => back("err=" + encodeURIComponent(m));

export async function saveCouponForm(formData: FormData) {
  if (!(await requirePerm("owner"))) redirect(err("غير مصرح"));
  const session = await getSession();
  const id = Number(formData.get("id") ?? 0) || null;
  const code = String(formData.get("code") ?? "").trim().toUpperCase().slice(0, 30);
  const kind = String(formData.get("kind") ?? "percent") === "fixed" ? "fixed" : "percent";
  const value = parsePrice(String(formData.get("value") ?? ""));
  const minTotal = parsePrice(String(formData.get("min_total") ?? "")) || 0;
  const maxUsesRaw = String(formData.get("max_uses") ?? "").trim();
  const maxUses = maxUsesRaw ? Math.max(1, Math.floor(Number(maxUsesRaw) || 1)) : null;
  const expiresRaw = String(formData.get("expires_at") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim().slice(0, 120);

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) redirect(err("الكود لازم يكون 3 حروف أو أرقام على الأقل (إنجليزي، من غير مسافات)"));
  if (!Number.isFinite(value) || value <= 0) redirect(err("القيمة غير صحيحة"));
  if (kind === "percent" && value > 90) redirect(err("النسبة أكبر من 90%"));
  let expiresAt: string | null = null;
  if (expiresRaw) {
    const d = new Date(expiresRaw + "T23:59:59");
    if (Number.isNaN(d.getTime())) redirect(err("تاريخ الانتهاء غير صحيح"));
    expiresAt = d.toISOString();
  }

  const sb = adminClient();
  const row = { code, kind, value, min_total: minTotal, max_uses: maxUses, expires_at: expiresAt, note: note || null, updated_at: new Date().toISOString() };
  const { data: before } = id ? await sb.from("coupons").select("*").eq("id", id).maybeSingle() : { data: null };
  const { error } = id
    ? await sb.from("coupons").update(row).eq("id", id)
    : await sb.from("coupons").insert({ ...row, active: true });
  if (error) {
    redirect(err(error.code === "23505" ? "الكود ده موجود قبل كده" : error.message + " (هل شغّلت supabase-coupons.sql؟)"));
  }
  await logAudit(session, {
    action: id ? "coupon.update" : "coupon.create", entity: "coupon", entityId: id ?? code,
    summary: code + " · " + (kind === "percent" ? value + "%" : value.toLocaleString("en-US") + " ج.م"),
    before: before ?? null, after: row,
  });
  revalidatePath("/admin/coupons");
  redirect(back("saved=1"));
}

export async function toggleCouponForm(formData: FormData) {
  if (!(await requirePerm("owner"))) redirect(err("غير مصرح"));
  const session = await getSession();
  const id = Number(formData.get("id"));
  const active = String(formData.get("active") ?? "") === "1";
  if (!Number.isInteger(id) || id <= 0) redirect(err("كود غير معروف"));
  const sb = adminClient();
  const { data: before } = await sb.from("coupons").select("*").eq("id", id).maybeSingle();
  const { error } = await sb.from("coupons").update({ active, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect(err(error.message));
  await logAudit(session, {
    action: "coupon.toggle", entity: "coupon", entityId: id,
    summary: String(before?.code ?? "") + (active ? " اتفتح" : " اتقفل"),
    before: { active: before?.active ?? null }, after: { active },
  });
  revalidatePath("/admin/coupons");
  redirect(back("saved=1"));
}

export async function deleteCouponForm(formData: FormData) {
  if (!(await requirePerm("owner"))) redirect(err("غير مصرح"));
  const session = await getSession();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) redirect(err("كود غير معروف"));
  const sb = adminClient();
  const { data: before } = await sb.from("coupons").select("*").eq("id", id).maybeSingle();
  const { error } = await sb.from("coupons").delete().eq("id", id);
  if (error) redirect(err(error.message));
  await logAudit(session, { action: "coupon.delete", entity: "coupon", entityId: id, summary: String(before?.code ?? ""), before: before ?? null });
  revalidatePath("/admin/coupons");
  redirect(back("saved=1"));
}
