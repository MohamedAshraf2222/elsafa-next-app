import { isAdmin } from "../lib/admin-auth";
import AdminNavButtons from "./AdminNavButtons";

// بيظهر بس لو الأدمن مسجل دخول (بيتحقق من الكوكي على السيرفر)
export default async function AdminNav() {
  return (await isAdmin()) ? <AdminNavButtons /> : null;
}
