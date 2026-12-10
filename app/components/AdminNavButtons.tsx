"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Settings, Tag } from "lucide-react";
import { logout } from "../admin/actions";
import { useToast } from "./Toast";

export default function AdminNavButtons() {
  const router = useRouter();
  const toast = useToast();

  const out = async () => {
    await logout();
    toast("تم تسجيل الخروج", "info");
    router.replace("/");
    router.refresh();
  };

  const pill = "flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-full border border-[color:var(--line)] bg-white text-gray-700 hover:border-[color:var(--forest)] transition-colors";
  return (
    <div className="flex items-center gap-2">
      <Link href="/admin" className={`${pill} hidden md:flex`}><Settings size={16} /> لوحة التحكم</Link>
      <Link href="/offers" className={`${pill} hidden md:flex`}><Tag size={16} /> العروض</Link>
      <button onClick={out} className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-full bg-red-50 text-red-700 hover:bg-red-100 transition-colors" aria-label="تسجيل الخروج">
        <LogOut size={16} /> <span className="hidden sm:inline">تسجيل الخروج</span>
      </button>
    </div>
  );
}
