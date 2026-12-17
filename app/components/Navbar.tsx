"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, ChevronDown } from "lucide-react";
import CartIcon from "./cartIcon";
import Logo from "./Logo";
import { SITE, telLink } from "../lib/utils";

const baseLinks = [
  { href: "/", label: "الرئيسية" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

type Cat = { slug: string; label: string; count: number };

export default function Navbar({ adminSlot, showBridal, categories = [] }: { adminSlot?: React.ReactNode; showBridal?: boolean; categories?: Cat[] }) {
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => { setCatOpen(false); setOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  // المنيو على الموبايل شيت كامل: بنقفل سكرول الصفحة اللي وراه عشان مفيش حاجة تتحرك تحته
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("nav-lock");
    return () => { document.body.classList.remove("nav-lock"); };
  }, [open]);
  // رابط عرض العروسة بيظهر بس لو فيه عروض شغالة
  const links = showBridal ? [baseLinks[0], { href: "/bride", label: "عرض العروسة" }, ...baseLinks.slice(1)] : baseLinks;
  // لو إنت أصلاً في الرئيسية (مثلاً جوه قسم)، بنصفّر الفلاتر ونطلع لفوق
  const goHome = (e: React.MouseEvent) => {
    setOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      window.dispatchEvent(new Event("safa:home"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav className={`sticky top-0 z-50 ${open ? "bg-white border-b border-[color:var(--line)]" : "nav-glass"}`}>
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" onClick={goHome}>
          <Logo size={44} />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold" style={{ color: "var(--forest)" }}>{SITE.name}</span>
            <span className="block text-[11px] text-gray-500">{SITE.tagline}</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={l.href === "/" ? goHome : undefined}
              className={`py-1 font-semibold border-b-2 transition-colors ${
                isActive(l.href) ? "border-[color:var(--brass)] text-[color:var(--forest)]" : "border-transparent text-gray-600 hover:text-[color:var(--forest)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {categories.length > 0 && (
            <div ref={catRef} className="relative">
              <button onClick={() => setCatOpen((o) => !o)} aria-expanded={catOpen}
                className={`py-1 font-semibold border-b-2 transition-colors inline-flex items-center gap-1 ${pathname.startsWith("/category") ? "border-[color:var(--brass)] text-[color:var(--forest)]" : "border-transparent text-gray-600 hover:text-[color:var(--forest)]"}`}>
                الأقسام <ChevronDown size={16} className={`transition-transform ${catOpen ? "rotate-180" : ""}`} />
              </button>
              <div className={`${catOpen ? "block" : "hidden"} absolute top-full mt-3 right-0 w-64 bg-white border border-[color:var(--line)] rounded-2xl shadow-lg p-2 max-h-[70vh] overflow-auto`}>
                {categories.map((c) => (
                  <Link key={c.slug} href={`/category/${c.slug}`} className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-gray-50 text-sm font-semibold text-gray-700">
                    <span>{c.label}</span><span className="text-xs text-gray-400 tabular-nums">{c.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <a href={telLink} className="hidden lg:flex items-center gap-2 text-sm font-semibold text-gray-800 bg-[color:var(--stone)] border border-[color:var(--line)] hover:bg-gray-100 rounded-xl px-3.5 py-2 transition-colors" dir="ltr">
            <Phone size={16} /> {SITE.phoneLocal}
          </a>
          {adminSlot}
          <CartIcon />
          <button className="md:hidden p-2 text-gray-700" onClick={() => setOpen((o) => !o)} aria-label={open ? "إغلاق القائمة" : "القائمة"} aria-expanded={open}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <>
          {/* الخلفية الغامقة تحت الهيدر: بتغطي الصفحة كلها عشان مفيش حاجة تبان من ورا المنيو */}
          <button type="button" aria-label="إغلاق القائمة" onClick={() => setOpen(false)} className="nav-scrim" />

          {/* الشيت: أبيض صريح، من تحت الهيدر لآخر الشاشة، وبيسكرول لوحده */}
          <div className="rise nav-sheet">
            <div className="px-4 pt-1 pb-6">
              <div className="flex flex-col">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={l.href === "/" ? goHome : () => setOpen(false)}
                    className={`flex items-center justify-between py-4 text-[15px] font-bold border-b border-[color:var(--line)] ${isActive(l.href) ? "text-[color:var(--brass)]" : "text-gray-800"}`}
                  >
                    <span>{l.label}</span>
                    {isActive(l.href) && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--brass)" }} />}
                  </Link>
                ))}
              </div>

              {categories.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[11px] font-bold tracking-wide text-gray-400">الأقسام</p>
                  {/* كل صف 48px على الأقل وفاصل 10px، عشان الصباع ميجيبش قسمين مع بعض */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {categories.map((c) => (
                      <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setOpen(false)}
                        className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-[color:var(--line)] px-3 py-3 text-[13.5px] font-semibold text-gray-700 transition-colors active:bg-gray-100">
                        <span className="truncate">{c.label}</span>
                        <span className="shrink-0 text-[11px] text-gray-400 tabular-nums">{c.count}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <a href={telLink} className="btn-primary mt-5 py-3 flex items-center justify-center gap-2" dir="ltr" onClick={() => setOpen(false)}>
                <Phone size={18} /> {SITE.phoneLocal}
              </a>
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
