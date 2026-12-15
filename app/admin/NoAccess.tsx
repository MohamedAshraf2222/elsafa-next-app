import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function NoAccess() {
  return (
    <div className="card p-8 max-w-md mx-auto text-center space-y-3">
      <ShieldAlert className="mx-auto text-red-600" size={36} />
      <h1 className="text-xl font-extrabold text-gray-800">مفيش صلاحية</h1>
      <p className="text-gray-600">حسابك مش مسموح له بالصفحة دي. اطلب من المالك يغيّر صلاحياتك.</p>
      <Link href="/admin" className="btn-primary px-6 py-2.5 inline-block">رجوع للمنتجات</Link>
    </div>
  );
}
