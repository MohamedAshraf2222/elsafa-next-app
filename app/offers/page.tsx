import { Suspense } from "react";
import { isAdmin } from "../lib/admin-auth";
import { adminClient, adminConfigured } from "../lib/supabase-server";
import { fetchAllRows } from "../lib/products";
import type { Product } from "../lib/types";
import AdminLogin from "../admin/AdminLogin";
import OffersClient, { type OfferProduct } from "./OffersClient";

// صفحة للأدمن بس: الزائر العادي بيشوف شاشة الدخول، ومش بتظهر في جوجل
export const metadata = { title: "العروض", robots: { index: false, follow: false } };

const slim = (p: Product, images: number): OfferProduct => ({
  id: p.id, category: p.category, description: p.description, price: p.price, images: p.images.slice(0, images),
});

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
  if (!(await isAdmin())) return <AdminLogin />;

  const sb = adminClient();
  const [offersRes, products] = await Promise.all([
    sb.from("offers").select("product_id, quantity").order("created_at", { ascending: false }),
    fetchAllRows(sb),
  ]);
  if (offersRes.error) {
    return <Notice title="جدول العروض مش موجود" text={`شغّل ملف supabase-offers.sql في Supabase (SQL Editor) وبعدها حدّث الصفحة. (${offersRes.error.message})`} />;
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  const initial = (offersRes.data ?? []).flatMap((r) => {
    const p = byId.get(r.product_id);
    return p ? [{ quantity: r.quantity as number, product: slim(p, 4) }] : [];
  });
  return <OffersClient initial={initial} catalog={products.map((p) => slim(p, 1))} />;
}

export default function OffersPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
