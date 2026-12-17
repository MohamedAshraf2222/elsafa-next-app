"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, requirePerm } from "../../../lib/admin-auth";
import { adminClient } from "../../../lib/supabase-server";
import { logAudit } from "../../../lib/audit";
import { parsePrice } from "../../../lib/utils";

const back = (msg: string) => "/admin/sales/campaigns?" + msg;

// تسجيل مصاريف حملة (يوم + حملة + قناة + مبلغ). نفس اليوم ونفس الحملة والقناة = تعديل مش صف جديد.
export async function saveSpendForm(formData: FormData) {
  if (!(await requirePerm("owner"))) redirect(back("err=" + encodeURIComponent("غير مصرح")));
  const session = await getSession();
  const day = String(formData.get("day") ?? "").trim();
  const campaign = String(formData.get("campaign") ?? "").trim().slice(0, 80);
  const channel = String(formData.get("channel") ?? "").trim().slice(0, 40);
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  const spend = parsePrice(String(formData.get("spend") ?? ""));
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day)) redirect(back("err=" + encodeURIComponent("التاريخ مطلوب")));
  if (!Number.isFinite(spend) || spend < 0) redirect(back("err=" + encodeURIComponent("المبلغ غير صحيح")));

  const sb = adminClient();
  const { data: before } = await sb.from("campaign_spend").select("*").eq("day", day).eq("campaign", campaign).eq("channel", channel).maybeSingle();
  const { error } = await sb.from("campaign_spend").upsert(
    { day, campaign, channel, spend, note: note || null, updated_at: new Date().toISOString(), updated_by: session?.name ?? null },
    { onConflict: "day,campaign,channel" }
  );
  if (error) redirect(back("err=" + encodeURIComponent(error.message + " (هل شغّلت supabase-order-source.sql؟)")));

  await logAudit(session, {
    action: "spend.save", entity: "campaign", entityId: day + "|" + (campaign || "بدون حملة"),
    summary: (campaign || "بدون حملة") + " · " + day + " · " + spend.toLocaleString("en-US") + " ج.م",
    before: before ?? null, after: { day, campaign, channel, spend },
  });
  revalidatePath("/admin/sales/campaigns");
  revalidatePath("/admin/sales");
  redirect(back("saved=1"));
}

export async function deleteSpendForm(formData: FormData) {
  if (!(await requirePerm("owner"))) redirect(back("err=" + encodeURIComponent("غير مصرح")));
  const session = await getSession();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) redirect(back("err=" + encodeURIComponent("صف غير معروف")));
  const sb = adminClient();
  const { data: before } = await sb.from("campaign_spend").select("*").eq("id", id).maybeSingle();
  const { error } = await sb.from("campaign_spend").delete().eq("id", id);
  if (error) redirect(back("err=" + encodeURIComponent(error.message)));
  await logAudit(session, {
    action: "spend.delete", entity: "campaign", entityId: String(id),
    summary: before ? String(before.campaign || "بدون حملة") + " · " + String(before.day) : undefined,
    before: before ?? null,
  });
  revalidatePath("/admin/sales/campaigns");
  revalidatePath("/admin/sales");
  redirect(back("saved=1"));
}
