"use server";
import { requirePerm, hashPassword, normId } from "../../lib/admin-auth";
import { adminClient } from "../../lib/supabase-server";

const err = (error: string) => ({ ok: false as const, error });
const validId = (id: string) => (id.includes("@") ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id) : /^\d{10,15}$/.test(id));

export async function createUser(input: { name: string; identifier: string; password: string; role: "owner" | "editor" }) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const name = input.name.trim().slice(0, 60);
  const identifier = normId(input.identifier);
  if (!name) return err("الاسم مطلوب");
  if (!validId(identifier)) return err("اكتب بريد صحيح أو رقم تليفون (أرقام بس)");
  if ((input.password ?? "").length < 8) return err("الباسورد لازم يكون 8 حروف على الأقل");
  const role = input.role === "owner" ? "owner" : "editor";
  const { error } = await adminClient().from("admin_users").insert({ name, identifier, role, password_hash: hashPassword(input.password) });
  if (error) return err(error.code === "23505" ? "البريد/الرقم ده مسجّل قبل كده" : error.message + " (هل شغّلت supabase-admin-orders.sql؟)");
  return { ok: true as const };
}

export async function setUserName(id: string, name: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const clean = (name ?? "").trim().slice(0, 60);
  if (!clean) return err("الاسم مطلوب");
  const { error } = await adminClient().from("admin_users").update({ name: clean }).eq("id", id);
  return error ? err(error.message) : { ok: true as const };
}

export async function setUserActive(id: string, active: boolean) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const { error } = await adminClient().from("admin_users").update({ active }).eq("id", id);
  return error ? err(error.message) : { ok: true as const };
}

export async function setUserRole(id: string, role: "owner" | "editor") {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const { error } = await adminClient().from("admin_users").update({ role }).eq("id", id);
  return error ? err(error.message) : { ok: true as const };
}

export async function resetUserPassword(id: string, password: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  if ((password ?? "").length < 8) return err("الباسورد لازم يكون 8 حروف على الأقل");
  const { error } = await adminClient().from("admin_users").update({ password_hash: hashPassword(password) }).eq("id", id);
  return error ? err(error.message) : { ok: true as const };
}

export async function deleteUser(id: string) {
  if (!(await requirePerm("owner"))) return err("غير مصرح");
  const { error } = await adminClient().from("admin_users").delete().eq("id", id);
  return error ? err(error.message) : { ok: true as const };
}
