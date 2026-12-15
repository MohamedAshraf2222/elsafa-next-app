import { Suspense } from "react";
import { adminClient, serviceConfigured } from "../lib/supabase-server";
import { currentAdmin, type AdminRole } from "./_auth";
import AdminShell from "./AdminShell";

// عدّادات القايمة الجانبية (طلبات جديدة / منشورات تليجرام مستنية). للمالك بس، ولو الجدول مش موجود بترجع 0 من غير ما تكسر الصفحة.
async function badges(role: AdminRole): Promise<Record<string, number>> {
  if (role !== "owner" || !serviceConfigured) return {};
  const sb = adminClient();
  const count = async (table: string, val: string) => {
    try {
      const { count, error } = await sb.from(table).select("id", { count: "exact", head: true }).eq("status", val);
      return error ? 0 : count ?? 0;
    } catch { return 0; }
  };
  const [newOrders, pendingPosts] = await Promise.all([count("orders", "new"), count("tg_posts", "pending")]);
  return { newOrders, pendingPosts };
}

async function Shell({ children }: { children: React.ReactNode }) {
  const me = await currentAdmin();
  if (!me) return <>{children}</>; // شاشة الدخول بتظهر زي ما هي من غير إطار الداشبورد
  return <AdminShell name={me.name} role={me.role} badges={await badges(me.role)}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[60] bg-[color:var(--stone)]" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
