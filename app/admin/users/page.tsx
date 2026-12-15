import { Suspense } from "react";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import UsersPanel, { type UserRow } from "./UsersPanel";

export const metadata = { title: "المشرفين", robots: { index: false, follow: false } };

async function Gate() {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!serviceConfigured) return <p className="card p-6 text-center">Supabase مش متضبط.</p>;
  const { data, error } = await adminClient().from("admin_users").select("id, name, identifier, role, active, last_login_at").order("created_at", { ascending: false });
  if (error) return <p className="card p-6 text-center text-red-700">{error.message}. شغّل ملف supabase-admin-orders.sql في Supabase الأول.</p>;
  return <UsersPanel users={(data ?? []) as UserRow[]} />;
}

export default function UsersPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
