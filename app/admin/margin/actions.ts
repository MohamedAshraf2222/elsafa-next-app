"use server";
import { revalidatePath } from "next/cache";
import { adminClient } from "../../lib/supabase-server";
import { can, getSession } from "../_auth";
import { parsePrice } from "../../lib/utils";
import { logAudit } from "../../lib/audit";

// حفظ تكلفة منتج واحد. فاضي = مسح التكلفة (بترجع "مش متسجلة")، مش صفر.
export async function setProductCost(formData: FormData) {
  const session = await getSession();
  if (!session || !can(session, "owner")) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const raw = String(formData.get("cost") ?? "").trim();
  const cost = raw === "" ? null : parsePrice(raw);
  if (cost !== null && (!Number.isFinite(cost) || cost < 0)) return;
  const sb = adminClient();
  const { data: before } = await sb.from("products").select("description, cost").eq("id", id).maybeSingle();
  const { error } = await sb
    .from("products")
    .update({ cost, cost_updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("setProductCost failed:", error.message);
    return;
  }
  await logAudit(session, {
    action: "product.cost", entity: "product", entityId: id,
    summary: String(before?.description ?? "").split("|")[0].trim() || undefined,
    before: { cost: before?.cost ?? null }, after: { cost },
  });
  revalidatePath("/admin/margin");
}
