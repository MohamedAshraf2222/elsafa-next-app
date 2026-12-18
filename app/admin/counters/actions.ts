"use server";
import { revalidatePath } from "next/cache";
import { requirePerm } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";

// تحديث ملخص العدّادات للأيام اللي عدّت (النهارده بيتقرا من الأحداث مباشرة).
export async function refreshRollup() {
  if (!(await requirePerm("owner"))) return;
  const cairo = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  const to = cairo(new Date(Date.now() - 864e5));
  const from = cairo(new Date(Date.now() - 120 * 864e5));
  const { error } = await adminClient().rpc("rollup_product_stats", { p_from: from, p_to: to });
  if (error) console.error("rollup failed:", error.message);
  revalidatePath("/admin/counters");
}

// تصفير العدادات: بيمسح أحداث المتجر والملخص اليومي بس.
// مبيلمسش المنتجات ولا الطلبات ولا العملاء ولا العروض ولا الكوبونات، ولا «دلوقتي على الموقع» لأنه حالة لحظية.
export async function resetCounters() {
  if (!(await requirePerm("owner"))) return { ok: false as const, error: "غير مصرح" };
  const sb = adminClient();
  const ev = await sb.from("product_events").delete({ count: "exact" }).gte("at", "1970-01-01T00:00:00Z");
  if (ev.error) return { ok: false as const, error: ev.error.message };
  const st = await sb.from("product_stats").delete({ count: "exact" }).gte("day", "1970-01-01");
  if (st.error) return { ok: false as const, error: st.error.message };
  revalidatePath("/admin/counters");
  return { ok: true as const, events: ev.count ?? 0, stats: st.count ?? 0 };
}
