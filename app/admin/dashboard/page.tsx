import { Suspense } from "react";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllRows } from "../../lib/products";
import { can, getSession } from "../_auth";
import NoAccess from "../NoAccess";
import AdminLogin from "../AdminLogin";
import DashboardView from "./DashboardView";
import { buildDashboard, type OrderRow } from "./metrics";

export const metadata = { title: "لوحة المؤشرات - لوحة التحكم", robots: { index: false, follow: false } };

async function Gate() {
  if (!adminConfigured) return <p className="card p-6 text-center">لوحة التحكم مش متفعّلة: ضيف متغيرات Supabase في Vercel وأعد النشر.</p>;
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />; // أرقام المبيعات للمالك بس (زي صفحة المبيعات)

  const sb = adminClient();
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const [products, ord] = await Promise.all([
    fetchAllRows(sb),
    sb.from("orders").select("number, created_at, customer_name, governorate, items, total, status, payment_method, whatsapp_sent_at").gte("created_at", since).order("created_at", { ascending: false }).limit(2000),
  ]);
  const orders = (ord.error ? [] : ord.data ?? []) as OrderRow[];
  return <DashboardView d={buildDashboard(products, orders)} ordersReady={!ord.error} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="space-y-4 animate-pulse"><div className="h-8 w-48 rounded bg-gray-200" /><div className="grid gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl bg-gray-200" />)}</div><div className="h-64 rounded-2xl bg-gray-200" /></div>}>
      <Gate />
    </Suspense>
  );
}
