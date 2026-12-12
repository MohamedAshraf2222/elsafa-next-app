"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone } from "lucide-react";
import CartIcon from "./cartIcon";
import Logo from "./Logo";
import { SITE, telLink } from "../lib/utils";

const baseLinks = [
  { href: "/", label: "الرئيسية" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

export default function Navbar({ adminSlot, showBridal }: { adminSlot?: React.ReactNode; showBridal?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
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
    <nav className="nav-glass sticky top-0 z-50">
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
        </div>

        <div className="flex items-center gap-3">
          <a href={telLink} className="hidden lg:flex items-center gap-2 text-sm font-semibold text-gray-800 bg-[color:var(--stone)] border border-[color:var(--line)] hover:bg-gray-100 rounded-xl px-3.5 py-2 transition-colors" dir="ltr">
            <Phone size={16} /> {SITE.phoneLocal}
          </a>
          {adminSlot}
          <CartIcon />
          <button className="md:hidden p-2 text-gray-700" onClick={() => setOpen((o) => !o)} aria-label="القائمة">
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="rise md:hidden nav-glass absolute top-full inset-x-0 px-4 py-3 flex flex-col">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={l.href === "/" ? goHome : () => setOpen(false)}
              className={`py-3 font-semibold border-b border-[color:var(--line)] last:border-0 ${isActive(l.href) ? "text-[color:var(--brass)]" : "text-gray-700"}`}
            >
              {l.label}
            </Link>
          ))}
          <a href={telLink} className="btn-primary mt-3 py-3 flex items-center justify-center gap-2" dir="ltr">
            <Phone size={18} /> {SITE.phoneLocal}
          </a>
        </div>
      )}
    </nav>
  );
}
