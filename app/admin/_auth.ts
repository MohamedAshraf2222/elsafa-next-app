// نقطة الربط الوحيدة بين الداشبورد ونظام الصلاحيات (lib/admin-auth). لو غيّرت أسماء الدوال هناك، عدّل هنا بس.
import { can, getSession } from "../lib/admin-auth";
export { can, getSession };

export type AdminRole = "owner" | "editor";

// بيانات المشرف الحالي للشريط الجانبي (الاسم والدور). بيرجّع null لو مفيش تسجيل دخول.
export async function currentAdmin(): Promise<{ name: string; role: AdminRole } | null> {
  const s = await getSession();
  return s ? { name: s.name, role: s.role as AdminRole } : null;
}
