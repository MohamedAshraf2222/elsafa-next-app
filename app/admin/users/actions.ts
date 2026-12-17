"use server";
import { getSession, requirePerm, hashPassword, normId } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";
import { logAudit } from "../../lib/audit";

const err = (error: string) => ({ ok: false as const, error });
const validId = (id: string) => (id.includes("@") ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id) : /^\d{10,15}$/.test(id));

export async function createUser(input: { name: string; identifier: string; password: string; role: "owner" | "editor" }) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  const name = input.name.trim().slice(0, 60);
  const identifier = normId(input.identifier);
  if (!name) return err("الاسم مطلوب");
  if (!validId(identifier)) return err("اكتب بريد صحيح أو رقم تليفون (أرقام بس)");
  if ((input.password ?? "").length < 8) return err("الباسورد لازم يكون 8 حروف على الأقل");
  const role = input.role === "owner" ? "owner" : "editor";
  const { error } = await adminClient().from("admin_users").insert({ name, identifier, role, password_hash: hashPassword(input.password) });
  if (error) return err(error.code === "23505" ? "البريد/الرقم ده مسجّل قبل كده" : error.message + " (هل شغّلت supabase-admin-orders.sql؟)");
  await logAudit(session, { action: "user.create", entity: "user", summary: name, after: { name, identifier, role } });
  return { ok: true as const };
}

export async function setUserName(id: string, name: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  const clean = (name ?? "").trim().slice(0, 60);
  if (!clean) return err("الاسم مطلوب");
  const sb = adminClient();
  const { data: before } = await sb.from("admin_users").select("name").eq("id", id).maybeSingle();
  const { error } = await sb.from("admin_users").update({ name: clean }).eq("id", id);
  if (error) return err(error.message);
  await logAudit(session, { action: "user.name", entity: "user", entityId: id, summary: clean, before: { name: before?.name ?? null }, after: { name: clean } });
  return { ok: true as const };
}

export async function setUserActive(id: string, active: boolean) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("admin_users").select("name, active").eq("id", id).maybeSingle();
  const { error } = await sb.from("admin_users").update({ active }).eq("id", id);
  if (error) return err(error.message);
  await logAudit(session, { action: "user.active", entity: "user", entityId: id, summary: String(before?.name ?? ""), before: { active: before?.active ?? null }, after: { active } });
  return { ok: true as const };
}

export async function setUserRole(id: string, role: "owner" | "editor") {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("admin_users").select("name, role").eq("id", id).maybeSingle();
  const { error } = await sb.from("admin_users").update({ role }).eq("id", id);
  if (error) return err(error.message);
  await logAudit(session, { action: "user.role", entity: "user", entityId: id, summary: String(before?.name ?? ""), before: { role: before?.role ?? null }, after: { role } });
  return { ok: true as const };
}

// بنسجّل إن الباسورد اتغيّر — من غير الباسورد ولا الهاش
export async function resetUserPassword(id: string, password: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  if ((password ?? "").length < 8) return err("الباسورد لازم يكون 8 حروف على الأقل");
  const sb = adminClient();
  const { data: before } = await sb.from("admin_users").select("name").eq("id", id).maybeSingle();
  const { error } = await sb.from("admin_users").update({ password_hash: hashPassword(password) }).eq("id", id);
  if (error) return err(error.message);
  await logAudit(session, { action: "user.password", entity: "user", entityId: id, summary: String(before?.name ?? ""), after: { password: "اتغيّر" } });
  return { ok: true as const };
}

export async function deleteUser(id: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const session = await getSession();
  const sb = adminClient();
  const { data: before } = await sb.from("admin_users").select("name, identifier, role").eq("id", id).maybeSingle();
  const { error } = await sb.from("admin_users").delete().eq("id", id);
  if (error) return err(error.message);
  await logAudit(session, { action: "user.delete", entity: "user", entityId: id, summary: String(before?.name ?? ""), before: before ?? null });
  return { ok: true as const };
}
