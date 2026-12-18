import { Suspense } from "react";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllBundles } from "../../lib/bundles";
import { fetchAllRows } from "../../lib/products";
import type { SlimProduct } from "../../lib/types";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import BundlesPanel from "./BundlesPanel";

export const metadata = { title: "عروض العروسة - لوحة التحكم", robots: { index: false, follow: false } };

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
  if (!can(session, "offers")) return <NoAccess />;
  const sb = adminClient();
  try {
    const [bundles, products] = await Promise.all([fetchAllBundles(sb), fetchAllRows(sb)]);
    const catalog: SlimProduct[] = products.map((p) => ({ id: p.id, category: p.category, description: p.description, price: p.price, image: p.images[0] ?? "" }));
    // eslint-disable-next-line react-hooks/error-boundaries
    return <BundlesPanel bundles={bundles} catalog={catalog} />;
  } catch (e) {
    return <Notice title="لازم تشغّل ملف SQL الأول" text={`شغّل supabase-collections.sql في Supabase (SQL Editor) وبعدها حدّث الصفحة. (${(e as Error).message})`} />;
  }
}

export default function AdminBridePage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
