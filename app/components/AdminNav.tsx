import { getSession } from "../lib/admin-auth";
import AdminNavButtons from "./AdminNavButtons";

// بيظهر بس لو في مستخدم مسجّل دخول (بيتحقق من الكوكي على السيرفر)
export default async function AdminNav() {
  const s = await getSession();
  return s ? <AdminNavButtons role={s.role} /> : null;
}
