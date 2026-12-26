import { Suspense } from "react";
import { can, getSession } from "../lib/admin-auth";
import { adminClient, adminConfigured } from "../lib/supabase-server";
import { fetchAllImageColors, fetchAllRows, fetchModels } from "../lib/products";
import AdminLogin from "./AdminLogin";
import AdminPanel from "./AdminPanel";
import NoAccess from "./NoAccess";

export const metadata = { title: "لوحة التحكم", robots: { index: false, follow: false } };

async function Gate() {
  if (!adminConfigured) {
    return (
      <div className="card p-6 max-w-xl mx-auto text-center">
        <h1 className="font-bold text-lg mb-2">لوحة التحكم مش متفعّلة</h1>
        <p className="text-gray-600 leading-relaxed">ضيف المتغيرات NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY و SUPABASE_SERVICE_ROLE_KEY و ADMIN_PASSWORD في Vercel (Settings &gt; Environment Variables)، وبعدها اعمل Redeploy.</p>
      </div>
    );
  }
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "products")) return <NoAccess />;
  const products = await fetchAllRows(adminClient()); // بيانات طازجة دايماً، مش من الكاش
  const models = await fetchModels(adminClient()); // الموديل (لو العمود لسه مش موجود بيرجع فاضي)
  const imageColors = await fetchAllImageColors(adminClient()); // لون كل صورة (نفس الكلام لو العمود مش موجود)
  return <AdminPanel products={products} models={models} imageColors={imageColors} role={session.role} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
