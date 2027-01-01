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
  const [navH, setNavH] = useState(56); // الارتفاع الفعلي بيتقاس بعد أول رسم؛ ٥٦ = الشريط العلوي بس
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNavH(el.offsetHeight));
    ro.observe(el);
    setNavH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);
  // صف البحث على الموبايل بيختفي مع النزول ويرجع مع الطلوع.
  // العتبة ٨٨px نزول قبل ما يختفي (أكبر من حشو main العلوي فمفيش فراغ)، و١٦px طلوع قبل ما يرجع، وأقل من ٤px بيتجاهل
  // (اهتزاز الصباع والـmomentum). عند أول الصفحة ظاهر دايماً.
  const [searchHidden, setSearchHidden] = useState(false);
  const srowRef = useRef<HTMLDivElement>(null);
  const [srowH, setSrowH] = useState(57);
  const hiddenRef = useRef(false);
  const accRef = useRef(0);
  const lastYRef = useRef(0);
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  // ارتفاع صف البحث بيتقاس فعليًا: الهامش السالب لازم يساوي نفس الرقم بالظبط
  useEffect(() => {
    const el = srowRef.current;
    if (!el) return;
    // بننشر ارتفاع الصف كمتغير على html، عشان main ياخد حشو علوي بنفس المقاس
    // فأول محتوى في أي صفحة يبدأ تحت الصف وميتقصّش. القيمة مقاسة مش مكتوبة.
    const publish = () => {
      setSrowH(el.offsetHeight);
      document.documentElement.style.setProperty("--srow-h", `${el.offsetHeight}px`);
    };
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    publish();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    lastYRef.current = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const dy = y - lastYRef.current;
        lastYRef.current = y;
        if (y <= 8) {                       // أول الصفحة: ظاهر مهما كان
          accRef.current = 0;
          if (hiddenRef.current) { hiddenRef.current = false; setSearchHidden(false); }
          return;
        }
        if (Math.abs(dy) < 4) return;        // اهتزاز: مش بنحسبه
        accRef.current = dy > 0 ? Math.max(0, accRef.current + dy) : Math.min(0, accRef.current + dy);
        // ٨٨px مش ٢٤: لازم المستخدم يكون نزل أكتر من الحشو العلوي بتاع main
        // (ارتفاع الصف + ١٦) قبل ما الصف يختفي، عشان ميفضلش شريط فاضي مكانه
        if (!hiddenRef.current && accRef.current > 88) { hiddenRef.current = true; setSearchHidden(true); }
        else if (hiddenRef.current && accRef.current < -16) { hiddenRef.current = false; setSearchHidden(false); }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) window.cancelAnimationFrame(raf); };
  }, []);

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
      {/* ===== الموبايل: الشريط العلوي الثابت — لوجو + سلة + قائمة وبس.
          البحث والواتساب والاتصال نزلوا للصف التاني اللي بيختفي مع النزول. ===== */}
      <div className="md:hidden container mx-auto px-4 h-14 flex items-center gap-2">
        <Link href="/" className="flex items-center shrink-0" onClick={goHome} aria-label={SITE.name}>
          <Logo size={36} />
        </Link>
        <div className="flex-1" />
        <CartIcon />
        <button className="tap-44 w-9 h-9 rounded-lg text-gray-700 grid place-items-center" onClick={() => setOpen((o) => !o)} aria-label="القائمة">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* ===== الديسكتوب: زي ما هو بالظبط ===== */}
      <div className="hidden md:flex container mx-auto px-4 min-h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 shrink-0" onClick={goHome}>
          <Logo size={44} />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold whitespace-nowrap" style={{ color: "var(--forest)" }}>{SITE.name}</span>
            <span className="block text-[12.5px] text-gray-500 whitespace-nowrap">{SITE.tagline}</span>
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

    {/* ===== صف البحث على الموبايل: لاصق تحت الهيدر، بيطلع لفوق مع النزول وبيرجع مع الطلوع.
        مكانه في الصفحة ثابت (الهامش السالب بيطابق ارتفاعه)، فمحتوى الصفحة مش بيتزحزح لما يختفي،
        ومفيش شريط فاضي: الصف بيغطي أول الصفحة وبيبقى شفاف لما يختفي. ===== */}
    <div
      ref={srowRef}
      className="md:hidden sticky z-40 px-4 nav-glass border-b border-[color:var(--line)]"
      style={{
        top: navH,
        marginBottom: -srowH,
        transform: searchHidden ? "translateY(-100%)" : "translateY(0)",
        opacity: searchHidden ? 0 : 1,
        pointerEvents: searchHidden ? "none" : undefined,
        willChange: "transform, opacity",
        transition: "transform 300ms cubic-bezier(.22,.61,.36,1), opacity 240ms cubic-bezier(.22,.61,.36,1)",
      }}
      aria-hidden={searchHidden}
    >
      <div className="flex items-center gap-2 py-1.5">
        <div className="flex-1 min-w-0">
          <SearchBox />
        </div>
        <a href={waLink("مرحباً، عايز أستفسر عن سعر")} target="_blank" rel="noopener noreferrer" aria-label="كلمنا على واتساب"
          className="w-10 h-10 shrink-0 rounded-xl grid place-items-center text-white" style={{ background: "#25D366" }}>
          <MessageCircle size={17} />
        </a>
        <a href={telLink} aria-label={`اتصل بنا على ${SITE.phoneLocal}`}
          className="w-10 h-10 shrink-0 rounded-xl grid place-items-center text-white" style={{ background: "var(--forest)" }}>
          <Phone size={17} />
        </a>
      </div>
    </div>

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
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-gray-600">الأقسام</p>
                <Link href="/categories" onClick={() => setOpen(false)} className="shrink-0 text-[11.5px] font-bold" style={{ color: "var(--brass-ink)" }}>
                  كل الأقسام ←
                </Link>
              </div>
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
