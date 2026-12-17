"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, LogOut, Menu, X } from "lucide-react";
import { NAV, flatNav, type NavItem } from "./nav";
import { logout } from "./actions";
import type { AdminRole } from "./_auth";

// إطار الداشبورد: قايمة جانبية + شريط علوي. بيتغطّى بيه هيدر الموقع العادي (z-60: فوق النافبار وتحت نوافذ الأدمن z-70 والتنبيهات z-80).
export default function AdminShell({ name, role, badges, children }: { name: string; role: AdminRole; badges: Record<string, number>; children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  // الداشبورد إطار ثابت على قد الشاشة، فبنقفل سكرول الصفحة اللي وراه عشان مايبقاش فيه سكرولين جنب بعض
  useEffect(() => {
    document.documentElement.classList.add("adm-lock");
    return () => document.documentElement.classList.remove("adm-lock");
  }, []);

  const active = (it: NavItem) => (it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/"));
  const current = flatNav.filter(active).sort((a, b) => b.href.length - a.href.length)[0];

  const Item = ({ it }: { it: NavItem }) => {
    const on = it === current;
    const n = it.badge ? badges[it.badge] ?? 0 : 0;
    return (
      <Link href={it.href} aria-current={on ? "page" : undefined}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-1.5 text-[14px] font-semibold transition-colors ${on ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
        {on && <span className="absolute right-0 top-2 bottom-2 w-1 rounded-l-full" style={{ background: "var(--brass)" }} />}
        <it.icon size={18} className={on ? "text-[color:var(--brass)]" : "opacity-80"} />
        <span className="flex-1">{it.label}</span>
        {n > 0 && <span className="min-w-6 rounded-full bg-[#c2410c] px-2 py-0.5 text-center text-[11.5px] font-extrabold text-white">{n}</span>}
      </Link>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col" style={{ background: "linear-gradient(180deg,#14352e,#0f2a24)" }}>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
        <div>
          <p className="text-lg font-extrabold text-white leading-tight">مصنع الصفا</p>
          <p className="text-xs text-white/55">لوحة التحكم</p>
        </div>
        <button className="lg:hidden text-white/70 p-1" onClick={() => setOpen(false)} aria-label="إغلاق القائمة"><X size={22} /></button>
      </div>
      <nav className="adm-nav flex-1 overflow-y-auto px-2.5 pb-2 space-y-2.5" aria-label="قائمة لوحة التحكم">
        {NAV.map((g) => {
          const items = g.items.filter((i) => !i.roles || i.roles.includes(role));
          return items.length ? (
            <div key={g.title}>
              <p className="px-3 mb-0.5 text-[10.5px] font-bold tracking-wide text-white/40">{g.title}</p>
              <div className="space-y-0.5">{items.map((i) => <Item key={i.href} it={i} />)}</div>
            </div>
          ) : null;
        })}
      </nav>
      <div className="border-t border-white/10 p-2.5">
        <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold text-[color:var(--forest)]" style={{ background: "var(--brass)" }}>{(name || "؟").slice(0, 1)}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13.5px] font-bold text-white">{name}</p>
            <p className="text-[11.5px] text-white/50">{role === "owner" ? "مالك" : "محرر"}</p>
          </div>
          <button onClick={async () => { await logout(); window.location.href = "/admin"; }} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="تسجيل الخروج" title="تسجيل الخروج"><LogOut size={18} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="adm-shell fixed inset-0 z-[60] flex bg-[color:var(--stone)]" dir="rtl">
      <aside className="hidden lg:block w-64 shrink-0">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-[61] bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 right-0 z-[62] w-72 transition-transform duration-200 lg:hidden ${open ? "translate-x-0" : "translate-x-full"}`}>{sidebar}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[color:var(--line)] bg-white px-4 md:px-6">
          <button className="lg:hidden rounded-lg p-2 text-gray-700 hover:bg-gray-100" onClick={() => setOpen(true)} aria-label="فتح القائمة"><Menu size={22} /></button>
          <h1 className="text-[15px] font-extrabold text-gray-800">{current?.label ?? "لوحة التحكم"}</h1>
          <Link href="/" target="_blank" className="mr-auto adm-btn adm-btn-ghost adm-btn-sm"><ExternalLink size={16} /> عرض الموقع</Link>
        </header>
        <main className="adm-main flex-1 overflow-y-auto p-4 md:p-6"><div className="mx-auto max-w-[1280px]">{children}</div></main>
      </div>
    </div>
  );
}
