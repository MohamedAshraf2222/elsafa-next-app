"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone } from "lucide-react";
import CartIcon from "./cartIcon";
import { SITE, telLink } from "../lib/utils";
// import Image from "next/image";
import logo from "../../public/photos/logo.jpg";
const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/offers", label: "العروض" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav className="nav-glass sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-extrabold text-white" style={{ background: "var(--forest)" }}>
            {/* <span style={{ color: "var(--brass)" }}>ص</span> */}
            <img src={logo} alt={SITE.name} width={32} height={32} className="rounded-xl" />
          </span>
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
              className={`py-1 font-semibold border-b-2 transition-colors ${
                isActive(l.href) ? "border-[color:var(--brass)] text-[color:var(--forest)]" : "border-transparent text-gray-600 hover:text-[color:var(--forest)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <a href={telLink} className="hidden lg:flex items-center gap-2 text-sm font-bold btn-primary px-4 py-2.5" dir="ltr">
            <Phone size={16} /> {SITE.phoneLocal}
          </a>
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
              onClick={() => setOpen(false)}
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