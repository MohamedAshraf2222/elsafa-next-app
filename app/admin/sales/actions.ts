"use server";
import { getSession, requirePerm } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";
import { logAudit } from "../../lib/audit";

const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"];
const deny = { ok: false as const, error: "غير مصرح" };
// بنسجّل اللي بيعرّف الطلب في السجل — من غير تليفون ولا عنوان العميل
const ORDER_COLS = "number, status, total, payment_method, items, whatsapp_sent_at";

export async function setOrderStatus(id: number, status: string) {
  if (!(await requirePerm("owner"))) return deny;
  if (!STATUSES.includes(status)) return { ok: false as const, error: "حالة غير صحيحة" };
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("orders").select(ORDER_COLS).eq("id", id).maybeSingle();
  const { error } = await sb.from("orders").update({ status }).eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, {
    action: "order.status", entity: "order", entityId: id,
    summary: before ? "طلب " + String(before.number) + " · " + Number(before.total).toLocaleString("en-US") + " ج.م" : undefined,
    before: { status: before?.status ?? null }, after: { status },
  });
  return { ok: true as const };
}

// تأكيد يدوي إن الفاتورة اتبعتت (لو العميل بعتها من برا الموقع) أو إلغاؤه
export async function setOrderSent(id: number, sent: boolean) {
  if (!(await requirePerm("owner"))) return deny;
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("orders").select(ORDER_COLS).eq("id", id).maybeSingle();
  const at = sent ? new Date().toISOString() : null;
  const { error } = await sb.from("orders").update({ whatsapp_sent_at: at }).eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  await logAudit(session, {
    action: "order.sent", entity: "order", entityId: id,
    summary: before ? "طلب " + String(before.number) : undefined,
    before: { whatsapp_sent_at: before?.whatsapp_sent_at ?? null }, after: { whatsapp_sent_at: at },
  });
  return { ok: true as const };
}

export async function deleteOrder(id: number) {
  if (!(await requirePerm("owner"))) return deny;
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("orders").select(ORDER_COLS).eq("id", id).maybeSingle();
  const { error } = await sb.from("orders").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  const items = Array.isArray(before?.items) ? (before.items as { qty: number }[]) : [];
  await logAudit(session, {
    action: "order.delete", entity: "order", entityId: id,
    summary: before ? "مسح طلب " + String(before.number) + " بإجمالي " + Number(before.total).toLocaleString("en-US") + " ج.م" : undefined,
    before: before ? { number: before.number, status: before.status, total: before.total, payment_method: before.payment_method, pieces: items.reduce((s, i) => s + Number(i.qty ?? 0), 0) } : null,
  });
  return { ok: true as const };
}
