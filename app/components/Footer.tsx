import Link from "next/link";
import { Phone, MapPin, MessageCircle, Clock, Truck, RotateCcw, CreditCard, ChevronLeft } from "lucide-react";
import { SITE, telLink, waLink, mapsLink } from "../lib/utils";
import { FACEBOOK_PAGE, PAYMENT_METHODS, RETURNS_NOTE, SHIPPING_DAYS_NOTE } from "../lib/shop-config";
import Logo from "./Logo";
import FooterSection from "./FooterSection";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";

/* الفوتر: الهوية والتواصل ظاهرة دايماً، والتلات أقسام التانية بتتفتح وتتقفل على الموبايل
   (مقفولة في الأول) عشان الفوتر ميبقاش صفحة سكرول. على الديسكتوب كله مفتوح.
   الرابط 44px على الموبايل عشان الصباع، وارتفاعه العادي على الديسكتوب. */
const linkCls = "flex items-center min-h-11 md:min-h-0 hover:text-white";
// صفوف بيانات التواصل: قايمة واحدة متراصة، مش خمس بلوكات متباعدة
const idCls = "flex items-center min-h-9 md:min-h-0 hover:text-white";
// عمودين على الموبايل (قايمة الأقسام طويلة)، وعمود واحد من 768px
const listCls = "grid grid-cols-2 gap-x-3.5 md:block md:space-y-1.5 text-white/80";

const quickLinks = [
  { href: "/products", label: "كل المنتجات" },
  { href: "/about", label: "من نحن" },
  { href: "/mahalla", label: "مفروشات المحلة" },
  { href: "/contact", label: "تواصل معنا" },
  { href: "/cart", label: "السلة" },
];

const helpLinks = [
  { href: "/shipping", label: "الشحن والتوصيل" },
  { href: "/returns", label: "الاستبدال والاسترجاع" },
  { href: "/faq", label: "الأسئلة الشائعة" },
  { href: "/privacy", label: "سياسة الخصوصية" },
  { href: "/terms", label: "الشروط والأحكام" },
];

export default async function Footer() {
  const cats = categoriesOf(await getProducts());
  const payments = Object.values(PAYMENT_METHODS);
  return (
    <footer className="site-footer hero-weave text-white mt-16 pb-6">
      <div className="container mx-auto px-4 pt-9 md:pt-12 grid gap-7 md:gap-10 md:grid-cols-4">
        {/* الهوية والتواصل */}
        <div>
          <Logo size={52} className="mb-3" />
          <h3 className="text-xl font-extrabold mb-1.5">{SITE.name}</h3>
          <p className="text-white/70 text-[13px] leading-relaxed mb-2.5">
            مصنع مفروشات وتجارة جملة في المحلة الكبرى، بنشحن لكل محافظات مصر.
          </p>
          <ul className="text-white/80 text-[13px]">
            <li>
              <a href={telLink} className={`${idCls} gap-2`}>
                <Phone size={16} className="shrink-0" />
                <span dir="ltr" className="tabular-nums">{SITE.phoneLocal}</span>
              </a>
            </li>
            <li>
              <a href={waLink("مرحباً، عايز أستفسر عن سعر")} target="_blank" rel="noopener noreferrer" className={`${idCls} gap-2`}>
                <MessageCircle size={16} className="shrink-0" /> واتساب
              </a>
            </li>
            <li>
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className={`${idCls} items-start gap-2 py-1`}>
                <MapPin size={16} className="mt-0.5 shrink-0" /> <span>{SITE.addressFull}</span>
              </a>
            </li>
            <li className="flex items-start gap-2 min-h-9 md:min-h-0 py-1 md:py-0">
              <Clock size={16} className="mt-0.5 shrink-0" /> <span>{SITE.hours}</span>
            </li>
            <li>
              <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer" className={`${idCls} gap-2`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className="shrink-0">
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.45-4.92 8.45-9.94Z" />
                </svg>
                صفحتنا على فيسبوك
              </a>
            </li>
          </ul>
        </div>

        {/* الأقسام: القايمة الكاملة */}
        <FooterSection title="أقسام المصنع" className="border-t border-white/10 pt-4 md:border-0 md:pt-0">
          <ul className={listCls}>
            {cats.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className={linkCls}>{c.label}</Link>
              </li>
            ))}
          </ul>
        </FooterSection>

        {/* الشحن والدفع والاسترجاع */}
        <FooterSection title="الشحن والدفع" className="border-t border-white/10 pt-4 md:border-0 md:pt-0">
          <ul className="space-y-1.5 text-white/80 text-[13px]">
            <li className="flex items-start gap-2">
              <Truck size={16} className="mt-0.5 shrink-0" /> <span>{SHIPPING_DAYS_NOTE} لكل المحافظات</span>
            </li>
            <li className="flex items-start gap-2">
              <RotateCcw size={16} className="mt-0.5 shrink-0" /> <span>{RETURNS_NOTE}</span>
            </li>
            <li className="flex items-start gap-2">
              <CreditCard size={16} className="mt-0.5 shrink-0" />
              <span>الدفع: {payments.join(" · ")}</span>
            </li>
          </ul>
          <ul className="mt-3 grid grid-cols-2 gap-x-3.5 md:block md:space-y-1.5">
            {helpLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`${linkCls} gap-1.5 text-[13px]`}>
                  <ChevronLeft size={13} className="text-white/30 shrink-0" />
                  <span>{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </FooterSection>

        {/* روابط سريعة */}
        <FooterSection title="روابط سريعة" className="border-t border-white/10 pt-4 md:border-0 md:pt-0">
          <ul className="grid grid-cols-2 gap-x-3.5 md:block md:space-y-1.5 text-white/80 text-[13px]">
            {quickLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkCls}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </FooterSection>
      </div>

      <div className="container mx-auto px-4 mt-8 md:mt-10 pt-5 border-t border-white/10 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-white/50">© 2026 {SITE.name}. جميع الحقوق محفوظة.</p>
        <p className="text-[12.5px] text-white/40">أسعار المصنع مباشرة · شحن لكل المحافظات · طلب أونلاين أو واتساب</p>
      </div>
    </footer>
  );
}
