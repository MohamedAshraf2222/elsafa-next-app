import { Suspense } from "react";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllRows } from "../../lib/products";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import SectionsPanel from "./SectionsPanel";

export const metadata = { title: "أقسام الرئيسية - لوحة التحكم", robots: { index: false, follow: false } };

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
  if (!can(session, "owner")) return <NoAccess />;
  const sb = adminClient();
  const probe = await sb.from("products").select("tags, old_price").limit(1);
  if (probe.error) {
    return <Notice title="لازم تشغّل ملف SQL الأول" text={`شغّل supabase-collections.sql في Supabase (SQL Editor) وبعدها حدّث الصفحة. (${probe.error.message})`} />;
  }
  const products = await fetchAllRows(sb);
  return <SectionsPanel products={products} />;
}

export default function AdminSectionsPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
