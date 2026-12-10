import { Suspense } from "react";
import { isAdmin } from "../lib/auth";
import AdminLogin from "../admin/AdminLogin";
import OffersClient from "./OffersClient";

// صفحة للأدمن بس: الزائر العادي بيشوف شاشة الدخول، ومش بتظهر في الموقع ولا في جوجل
export const metadata = { title: "العروض", robots: { index: false, follow: false } };

async function Gate() {
  if (!(await isAdmin())) return <AdminLogin />;
  return <OffersClient />;
}

export default function OffersPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
