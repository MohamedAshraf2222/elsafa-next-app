import Link from "next/link";
import { Phone, MapPin, MessageCircle, Clock } from "lucide-react";
import { SITE, telLink, waLink, mapsLink } from "../lib/utils";
import { FACEBOOK_PAGE } from "../lib/shop-config";
import Logo from "./Logo";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";

export default async function Footer() {
  const cats = categoriesOf(await getProducts());
  return (
    <footer className="site-footer hero-weave text-white mt-16 pb-6">
      <div className="container mx-auto px-4 pt-12 grid gap-10 md:grid-cols-4">
        <div>
          <Logo size={56} className="mb-3" />
          <h3 className="text-2xl font-extrabold mb-2">{SITE.name}</h3>
          <p className="text-white/70 leading-relaxed">
            مصنع مفروشات وتجارة جملة في المحلة الكبرى، بنشحن لكل محافظات مصر.
          </p>
        </div>

        <div>
          <h4 className="font-bold mb-3" style={{ color: "var(--brass)" }}>روابط سريعة</h4>
          <ul className="space-y-2 text-white/80">
            <li><Link href="/" className="hover:text-white">الكتالوج</Link></li>
            <li><Link href="/about" className="hover:text-white">من نحن</Link></li>
            <li><Link href="/mahalla" className="hover:text-white">مفروشات المحلة</Link></li>
            <li><Link href="/contact" className="hover:text-white">تواصل معنا</Link></li>
            <li><Link href="/cart" className="hover:text-white">السلة</Link></li>
            <li><Link href="/faq" className="hover:text-white">الأسئلة الشائعة</Link></li>
            <li><Link href="/shipping" className="hover:text-white">الشحن والتوصيل</Link></li>
            <li><Link href="/returns" className="hover:text-white">الاستبدال والاسترجاع</Link></li>
            <li><Link href="/privacy" className="hover:text-white">سياسة الخصوصية</Link></li>
            <li><Link href="/terms" className="hover:text-white">الشروط والأحكام</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-3" style={{ color: "var(--brass)" }}>أقسام المصنع</h4>
          <ul className="space-y-2 text-white/80">
            {cats.map((c) => <li key={c.slug}><Link href={`/category/${c.slug}`} className="hover:text-white">{c.label}</Link></li>)}
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-3" style={{ color: "var(--brass)" }}>تواصل معنا</h4>
          <ul className="space-y-3 text-white/80">
            <li><a href={telLink} className="flex items-center gap-2 hover:text-white" dir="ltr" style={{ justifyContent: "flex-end" }}>{SITE.phoneLocal} <Phone size={16} /></a></li>
            <li><a href={waLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white"><MessageCircle size={16} /> واتساب</a></li>
            <li><a href={mapsLink} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-white"><MapPin size={16} className="mt-0.5 shrink-0" /> <span>{SITE.addressFull}</span></a></li>
            <li className="flex items-start gap-2"><Clock size={16} className="mt-0.5 shrink-0" /> <span>{SITE.hours}</span></li>

            <li>
              <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer" aria-label="صفحتنا على فيسبوك" className="flex items-center gap-2 hover:text-white">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.45-4.92 8.45-9.94Z" />
                </svg>
                فيسبوك
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="container mx-auto px-4 mt-10 pt-5 border-t border-white/10 text-sm text-white/50">
        © 2026 {SITE.name}. جميع الحقوق محفوظة.
      </p>
    </footer>
  );
}
