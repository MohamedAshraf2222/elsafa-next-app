import Link from "next/link";
import { Phone, MapPin, MessageCircle, Clock } from "lucide-react";
import { SITE, telLink, waLink, mapsLink } from "../lib/utils";
import { FACEBOOK_PAGE } from "../lib/shop-config";
import Logo from "./Logo";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";
import FooterSection from "./FooterSection";

// رابط في الفوتر: 44px على الموبايل عشان الصباع، وارتفاعه العادي على الديسكتوب
const linkCls = "flex items-center min-h-11 md:min-h-0 hover:text-white";
// قايمة روابط: عمودين على الموبايل (الفوتر كان طويل جداً)، وعمود واحد من 768px
const listCls = "grid grid-cols-2 gap-x-3.5 md:block md:space-y-2 text-white/80";

const quickLinks = [
  { href: "/", label: "الكتالوج" },
  { href: "/about", label: "من نحن" },
  { href: "/mahalla", label: "مفروشات المحلة" },
  { href: "/contact", label: "تواصل معنا" },
  { href: "/cart", label: "السلة" },
  { href: "/faq", label: "الأسئلة الشائعة" },
  { href: "/shipping", label: "الشحن والتوصيل" },
  { href: "/returns", label: "الاستبدال والاسترجاع" },
  { href: "/privacy", label: "سياسة الخصوصية" },
  { href: "/terms", label: "الشروط والأحكام" },
];

export default async function Footer() {
  const cats = categoriesOf(await getProducts());
  return (
    <footer className="site-footer hero-weave text-white mt-16 pb-6">
      <div className="container mx-auto px-4 pt-10 md:pt-12 grid gap-4 md:gap-10 md:grid-cols-4">
        <div>
          <Logo size={56} className="mb-3" />
          <h3 className="text-2xl font-extrabold mb-2">{SITE.name}</h3>
          <p className="text-white/70 leading-relaxed">
            مصنع مفروشات وتجارة جملة في المحلة الكبرى، بنشحن لكل محافظات مصر.
          </p>
        </div>

        <FooterSection title="روابط سريعة">
          <ul className={listCls}>
            {quickLinks.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
          </ul>
        </FooterSection>

        <FooterSection title="أقسام المصنع">
          <ul className={listCls}>
            {cats.map((c) => <li key={c.slug}><Link href={`/category/${c.slug}`} className={linkCls}>{c.label}</Link></li>)}
          </ul>
        </FooterSection>

        <FooterSection title="تواصل معنا">
          <ul className="space-y-3 text-white/80">
            <li><a href={telLink} className={`${linkCls} gap-2`} dir="ltr" style={{ justifyContent: "flex-end" }}>{SITE.phoneLocal} <Phone size={16} /></a></li>
            <li><a href={waLink()} target="_blank" rel="noopener noreferrer" className={`${linkCls} gap-2`}><MessageCircle size={16} /> واتساب</a></li>
            <li><a href={mapsLink} target="_blank" rel="noopener noreferrer" className={`${linkCls} items-start gap-2`}><MapPin size={16} className="mt-0.5 shrink-0" /> <span>{SITE.addressFull}</span></a></li>
            <li className="flex items-start gap-2"><Clock size={16} className="mt-0.5 shrink-0" /> <span>{SITE.hours}</span></li>

            <li>
              <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer" aria-label="صفحتنا على فيسبوك" className={`${linkCls} gap-2`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.45-4.92 8.45-9.94Z" />
                </svg>
                فيسبوك
              </a>
            </li>
          </ul>
        </FooterSection>
      </div>
      <p className="container mx-auto px-4 mt-10 pt-5 border-t border-white/10 text-sm text-white/50">
        © 2026 {SITE.name}. جميع الحقوق محفوظة.
      </p>
    </footer>
  );
}
