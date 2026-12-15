"use server";
import { requirePerm } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";

const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"];
const deny = { ok: false as const, error: "غير مصرح" };

export async function setOrderStatus(id: number, status: string) {
  if (!(await requirePerm("owner"))) return deny;
  if (!STATUSES.includes(status)) return { ok: false as const, error: "حالة غير صحيحة" };
  const { error } = await adminClient().from("orders").update({ status }).eq("id", id);
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}

// تأكيد يدوي إن الفاتورة اتبعتت (لو العميل بعتها من برا الموقع) أو إلغاؤه
export async function setOrderSent(id: number, sent: boolean) {
  if (!(await requirePerm("owner"))) return deny;
  const { error } = await adminClient().from("orders").update({ whatsapp_sent_at: sent ? new Date().toISOString() : null }).eq("id", id);
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}

export async function deleteOrder(id: number) {
  if (!(await requirePerm("owner"))) return deny;
  const { error } = await adminClient().from("orders").delete().eq("id", id);
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}
