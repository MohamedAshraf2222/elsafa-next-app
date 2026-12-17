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
