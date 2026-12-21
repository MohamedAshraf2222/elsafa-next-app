import { Suspense } from "react";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllRows } from "../../lib/products";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import OrderPanel from "./OrderPanel";

export const metadata = { title: "ترتيب المنتجات - لوحة التحكم", robots: { index: false, follow: false } };

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="card p-6 max-w-xl mx-auto text-center">
      <h1 className="font-bold text-lg mb-2">{title}</h1>
      <p className="text-gray-600 leading-relaxed">{text}</p>
    </div>
  );
}

async function Gate() {
  if (!adminConfigured) return <Notice title="لوحة التحكم مش متفعّلة" text="ضيف متغيرات Supabase و ADMIN_PASSWORD في Vercel وبعدها اعمل Redeploy." />;
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "products")) return <NoAccess />;
  const sb = adminClient();
  // لو الأعمدة لسه مش موجودة (الملف ماتشغّلش)، بنقول له بالظبط إيه الناقص بدل ما الصفحة تقع
  const probe = await sb.from("products").select("sort_order, home_order").limit(1);
  if (probe.error) {
    return <Notice title="لازم تشغّل ملف SQL الأول" text="شغّل ملف supabase-ordering.sql في Supabase (SQL Editor) وبعدها حدّث الصفحة. الملف بيضيف عمودين للمنتجات: واحد لترتيب القسم وواحد لترتيب الرئيسية." />;
  }
  const products = await fetchAllRows(sb); // بيانات طازجة، مش من الكاش
  return <OrderPanel products={products} />;
}

export default function AdminOrderPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
