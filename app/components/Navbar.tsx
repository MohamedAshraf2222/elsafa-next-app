"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, ChevronDown, MessageCircle } from "lucide-react";
import CartIcon from "./cartIcon";
import SearchBox from "./SearchBox";
import Logo from "./Logo";
import { SITE, telLink, waLink } from "../lib/utils";

const baseLinks = [
  { href: "/", label: "الرئيسية" },
  { href: "/#how", label: "كيف تطلب" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

type Cat = { slug: string; label: string; count: number };

export default function Navbar({ adminSlot, showBridal, categories = [] }: { adminSlot?: React.ReactNode; showBridal?: boolean; categories?: Cat[] }) {
  const [open, setOpen] = useState(false);
  // المنيو على الموبايل شيت كامل: بنقفل سكرول الصفحة اللي وراه لحد ما يتقفل، والتنضيف بيتشال معاه
  useEffect(() => {
    if (!open) return;
    // قفل السكرول: بنقفل body بس (html لو اتقفل الناف بار الثابت بيطير من مكانه)،
    // والقايمة نفسها بقت شيت ثابت بيغطي الشاشة فمفيش حاجة وراها تتسكرول
    document.body.classList.add("nav-lock");
    return () => { document.body.classList.remove("nav-lock"); };
  }, [open]);
  // ارتفاع الناف بار بيتقاس فعليًا: شيت المنيو على الموبايل بيبدأ تحته بالظبط (خانة البحث بقت جوه الهيدر)
  const navRef = useRef<HTMLElement>(null);
  const [navH, setNavH] = useState(112);
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNavH(el.offsetHeight));
    ro.observe(el);
    setNavH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => { setCatOpen(false); setOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  // رابط عرض العروسة بيظهر بس لو فيه عروض شغالة
  // روابط فيها # (زي «كيف تطلب»): بنستخدم <a> عادي عشان المتصفح يتعامل معاها صح،
  // ولو إحنا في الرئيسية بننزل للقسم بسلاسة من غير ما نعيد تحميل الصفحة.
  const goHash = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const [path, hash] = href.split("#");
    if (!hash) return;
    if ((path || "/") !== pathname) return; // من صفحة تانية: المتصفح يروح للرئيسية ويكمّل لوحده
    const el = document.getElementById(hash);
    if (!el) return;
    e.preventDefault();
    const scroll = () => el.scrollIntoView({ behavior: "smooth", block: "start" });
    scroll();
    // قفل منيو الموبايل وتحميل الصور ممكن يزحزحوا الصفحة بعد أول نزلة؛ نثبّت الوصول مرة كمان.
    window.setTimeout(scroll, 350);
    window.history.pushState(null, "", href);
  };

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
    <>
    <nav ref={navRef} className="nav-glass sticky top-0 z-50">
      <div className="container mx-auto px-4 min-h-[56px] flex flex-wrap items-center justify-between gap-3 md:gap-4 py-1 md:min-h-16 md:py-0">
        <Link href="/" className="flex items-center gap-3 shrink-0" onClick={goHome}>
          <Logo size={44} />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold whitespace-nowrap" style={{ color: "var(--forest)" }}>{SITE.name}</span>
            <span className="hidden sm:block text-[12.5px] text-gray-500 whitespace-nowrap">{SITE.tagline}</span>
          </span>
        </Link>

        <div className="hidden xl:flex items-center gap-4 2xl:gap-7 shrink-0">
          {links.map((l) => {
            const cls = `py-1 font-semibold whitespace-nowrap border-b-2 transition-colors ${
              isActive(l.href) ? "border-[color:var(--brass)] text-[color:var(--forest)]" : "border-transparent text-gray-600 hover:text-[color:var(--forest)]"
            }`;
            return l.href.includes("#") ? (
              <a key={l.href} href={l.href} onClick={(e) => goHash(e, l.href)} className={cls}>{l.label}</a>
            ) : (
              <Link key={l.href} href={l.href} onClick={l.href === "/" ? goHome : undefined} className={cls}>{l.label}</Link>
            );
          })}
          {categories.length > 0 && (
            <div ref={catRef} className="relative">
              <button onClick={() => setCatOpen((o) => !o)} aria-expanded={catOpen}
                className={`py-1 font-semibold border-b-2 transition-colors inline-flex items-center gap-1 ${pathname.startsWith("/category") ? "border-[color:var(--brass)] text-[color:var(--forest)]" : "border-transparent text-gray-600 hover:text-[color:var(--forest)]"}`}>
                الأقسام <ChevronDown size={16} className={`transition-transform ${catOpen ? "rotate-180" : ""}`} />
              </button>
              <div className={`${catOpen ? "block" : "hidden"} absolute top-full mt-3 right-0 w-64 bg-white border border-[color:var(--line)] rounded-2xl shadow-lg p-2 max-h-[70vh] overflow-auto`}>
                {categories.map((c) => (
                  <Link key={c.slug} href={`/category/${c.slug}`} className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-gray-50 text-sm font-semibold text-gray-700">
                    <span>{c.label}</span><span className="text-xs text-gray-600 tabular-nums">{c.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <SearchBox />

        {/* الموبايل: الاتصال والواتساب في نفس سطر البحث — اللي عايز سعر بيدوس ويكلم على طول.
            السطر الأول مفيهوش مساحة للزرارين مع اللوجو والسلة على شاشة ٣٩٠، فمكانهم هنا؛
            ومن md وطالع بيختفوا عشان الهيدر المكتبي يفضل زي ما هو. */}
        <a href={telLink} aria-label={`اتصل بنا على ${SITE.phoneLocal}`} title={`اتصل بنا على ${SITE.phoneLocal}`}
          className="order-last md:hidden inline-flex items-center justify-center h-11 w-11 shrink-0 rounded-xl text-white transition-opacity hover:opacity-90"
          style={{ background: "var(--forest)" }}>
          <Phone size={18} />
        </a>
        <a href={waLink("مرحباً، عايز أستفسر عن سعر")} target="_blank" rel="noopener noreferrer" aria-label="كلمنا على واتساب" title="كلمنا على واتساب"
          className="order-last md:hidden inline-flex items-center justify-center h-11 w-11 shrink-0 rounded-xl text-white transition-opacity hover:opacity-90"
          style={{ background: "#25D366" }}>
          <MessageCircle size={18} />
        </a>

        <div className="flex items-center gap-3 shrink-0">
          <a href={telLink} className="hidden 2xl:flex shrink-0 items-center gap-2 text-sm font-semibold text-gray-800 bg-[color:var(--stone)] border border-[color:var(--line)] hover:bg-gray-100 rounded-xl px-3.5 py-2 transition-colors" dir="ltr">
            <Phone size={16} /> {SITE.phoneLocal}
          </a>
          {adminSlot}
          <CartIcon />
          <button className="xl:hidden tap-44 rounded-xl text-gray-700" onClick={() => setOpen((o) => !o)} aria-label="القائمة">
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

    </nav>

      {open && (
        <div className="rise xl:hidden fixed inset-x-0 bottom-0 z-50 bg-white border-t border-[color:var(--line)] shadow-lg px-4 py-3 flex flex-col overflow-y-auto"
          style={{ overscrollBehavior: "contain", top: navH }}>
          {links.map((l) => {
            const cls = `py-3 font-semibold border-b border-[color:var(--line)] last:border-0 ${isActive(l.href) ? "text-[color:var(--brass-ink)]" : "text-gray-700"}`;
            return l.href.includes("#") ? (
              <a key={l.href} href={l.href} onClick={(e) => { goHash(e, l.href); setOpen(false); }} className={cls}>{l.label}</a>
            ) : (
              <Link key={l.href} href={l.href} onClick={l.href === "/" ? goHome : () => setOpen(false)} className={cls}>{l.label}</Link>
            );
          })}
          {categories.length > 0 && (
            <div className="py-3 border-b border-[color:var(--line)]">
              <p className="text-xs font-bold text-gray-600 mb-2">الأقسام</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="px-3 py-1.5 rounded-full border border-[color:var(--line)] text-sm font-semibold text-gray-700">{c.label}</Link>)}
              </div>
            </div>
          )}
          <a href={telLink} className="btn-primary mt-3 py-3 flex items-center justify-center gap-2" dir="ltr">
            <Phone size={18} /> {SITE.phoneLocal}
          </a>
        </div>
      )}
    </>
  );
}
