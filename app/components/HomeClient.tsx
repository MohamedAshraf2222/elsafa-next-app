"use client";
import { useState, useMemo, useDeferredValue, useEffect, useCallback, useRef, memo } from "react";
import { useCart } from "../context/CartContext";
import {
  ShoppingBag, Check, MapPin, MessageCircle, Factory, Tag, Truck, BadgeCheck, Flame,
  LayoutGrid, SearchX, AlertCircle, ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { norm, parsePrice, pricedOf, PRICE_ON_REQUEST, SITE, waLink, imgSrc, HERO_SRC, titleOf } from "../lib/utils";
import { COLLECTIONS, badgeFor, discountPercent, inCollection } from "../lib/collections";
import type { Product, Bundle } from "../lib/types";
import { offerMath } from "../lib/offer";
import BundleCarousel, { type BundleSlide } from "./BundleCarousel";
import CategoryRow from "./CategoryRow";
import CategoryTiles from "./CategoryTiles";
import SmartImg from "./SmartImg";
import Reveal from "./Reveal";
import { ProductCard, type Indexed } from "./ProductCard";
import HowToOrder from "./HowToOrder";

type CategoryInfo = { name: string; count: number; cover: string };

const PAGE_SIZE = 24;

const trust = [
  { icon: Factory, title: "من المصنع مباشرة", text: "بدون وسطاء وبضمان الجودة" },
  { icon: Tag, title: "أسعار جملة حقيقية", text: "للتجار وأصحاب المحلات" },
  { icon: Truck, title: "شحن لكل المحافظات", text: "توصيل سريع لباب البيت" },
  { icon: BadgeCheck, title: "طلب مرن ومضمون", text: "أونلاين أو عبر واتساب" },
];

/* ---------- الصفحة ---------- */
export default function HomeClient({ products, bundles }: { products: Product[]; bundles: Bundle[] }) {
  const { addToCart } = useCart();
  const [addedId, setAddedId] = useState<number | null>(null);
  const router = useRouter();

  const { allProducts, categoryList, heroImage } = useMemo(() => {
    const all: Indexed[] = products.map((p) => ({
      ...p, _price: parsePrice(p.price), _old: Number(p.old_price) || 0, _text: norm(`${p.description} ${p.category}`),
    }));
    const map = new Map<string, CategoryInfo>();
    for (const p of all) {
      const c = map.get(p.category) ?? { name: p.category, count: 0, cover: "" };
      c.count++;
      if (!c.cover && p.images?.[0]) c.cover = p.images[0];
      map.set(p.category, c);
    }
    const list = Array.from(map.values()).sort((a, b) => b.count - a.count);
    return { allProducts: all, categoryList: list, heroImage: list.find((c) => c.cover)?.cover ?? "" };
  }, [products]);

  const sections = useMemo(
    () => COLLECTIONS.map((c) => ({ ...c, items: allProducts.filter((p) => inCollection(p, c.key)) })).filter((c) => c.items.length > 0),
    [allProducts]
  );

  const productById = useMemo(() => new Map(allProducts.map((p) => [p.id, p])), [allProducts]);
  // أول ٨ منتجات بترتيب أودي نفسه (home_order) للصف المختصر في الرئيسية
  const featured = useMemo(() => allProducts.slice(0, 8), [allProducts]);
  const slides: BundleSlide[] = useMemo(() => bundles.map((b) => {
    const comps = b.product_items.flatMap((it) => {
      const p = productById.get(it.id);
      return p ? [{ p, qty: it.qty }] : [];
    });
    const m = offerMath(b.price, comps.map((c) => ({ unit: c.p._price || 0, qty: c.qty })));
    const price = m.price;
    const compare = m.sum;
    return {
      id: b.id, title: b.title, description: b.description, price, compare, disc: m.disc,
      covers: comps.map((c) => c.p.images?.[0]).filter((x): x is string => Boolean(x)).slice(0, 3),
      names: comps.map((c) => titleOf(c.p.description)).slice(0, 3),
      pieces: m.pieces,
    };
  }), [bundles, productById]);

  // الرئيسية مابقاش فيها كتالوج: أي رابط جاي بـ ?q= بيتحوّل لصفحة المنتجات
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) router.replace(`/products?q=${encodeURIComponent(q)}`);
  }, [router]);

  // الضغط على "الرئيسية" أو اللوجو (وإنت في الرئيسية) بيصفّر كل الفلاتر
  useEffect(() => {
    const onHome = () => {
      window.dispatchEvent(new CustomEvent("safa:query", { detail: "" }));
    };
    window.addEventListener("safa:home", onHome);
    return () => window.removeEventListener("safa:home", onHome);
  }, []);

  // صورة الهيرو الثابتة (public/photos/hero.jpg)، ولو مش موجودة بنستخدم صورة أول قسم
  const [heroSrc, setHeroSrc] = useState(HERO_SRC);

  const handleAdd = useCallback((e: React.MouseEvent, product: Indexed) => {
    e.preventDefault();
    addToCart({ id: product.id, description: product.description, price: Number.isNaN(product._price) ? 0 : product._price, image: product.images[0] || "" });
    setAddedId(product.id);
    setTimeout(() => setAddedId((cur) => (cur === product.id ? null : cur)), 1200);
  }, [addToCart]);

  // أي اختيار قسم أو مجموعة بقى بيودّي لصفحة المنتجات المفلترة
  const pickCategory = (c: string | null) => router.push(c ? `/products?cat=${encodeURIComponent(c)}` : "/products");
  const pickCollection = (k: string) => router.push(`/products?collection=${encodeURIComponent(k)}`);

  const pills = categoryList.slice(0, 5);

  return (
    <div>
      {/* ===== الهيرو على الموبايل: صورة حقيقية من صور الموقع + تدرج فوقها، والزرارين برّا الصورة تحتها ===== */}
      <div className="sm:hidden mb-4">
        <div className="-mx-4 relative overflow-hidden text-white">
          {heroSrc && (
            <img
              src={heroSrc}
              alt="تشكيلة مفروشات مصنع الصفا"
              width={1024}
              height={764}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              onError={() => setHeroSrc(heroSrc === HERO_SRC && heroImage ? imgSrc(heroImage) : "")}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          {/* تدرج غامق فوق الصورة عشان الكلام يفضل مقروء على أي صورة */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,.88) 0%, rgba(0,0,0,.5) 45%, rgba(0,0,0,.18) 100%)" }} />
          <div className="relative px-4 pt-3 pb-4 min-h-[212px] flex flex-col">
            <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-black/35 border border-white/25 px-2.5 py-1 text-[12.5px] font-semibold">
              <MapPin size={13} /> {SITE.address}
            </p>
            <div className="mt-auto pt-7">
              <p className="text-[12.5px] font-semibold text-white/85">من المصنع للتاجر مباشرة</p>
              <h1 className="mt-1 max-w-[260px] text-[27px] font-extrabold leading-[1.2]">مفروشات جملة بسعر المصنع من مصنع الصفا للمفروشات</h1>
              <p className="mt-1.5 text-[12.5px] font-semibold text-white/80 tabular-nums">
                {allProducts.length} منتج · شحن لكل المحافظات
              </p>
            </div>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button onClick={() => pickCategory(null)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-3 text-[13.5px] font-bold transition-colors hover:bg-gray-100" style={{ color: "var(--forest)" }}>
            <ArrowLeft size={17} /> تصفح المنتجات
          </button>
          <a href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-[13.5px] font-bold transition-colors hover:brightness-95" style={{ background: "#FFEFD6", color: "#5D4200" }}>
            <MessageCircle size={17} /> اطلب عبر واتساب
          </a>
        </div>

        {/* الأكثر طلباً: شريط صغير جوه بلوك الهيرو، عشان أول منتج بسعره يبان في أول شاشة
            من غير سكرول. القسم الكامل تحت بيفضل للكمبيوتر بس (مفيش عنوان مكرر على الموبايل). */}
        {featured.length > 0 && (
          <div className="mt-3">
            <div className="mb-2 flex items-end justify-between">
              <h2 className="text-[15px] font-extrabold text-gray-900">الأكثر طلباً</h2>
              <Link href="/products" className="text-[12.5px] font-bold" style={{ color: "var(--forest)" }}>كل المنتجات ←</Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1">
              {featured.slice(0, 6).map((p, i) => (
                <Link key={p.id} href={`/product/${p.id}`} className="shop-card w-[46%] shrink-0 snap-start overflow-hidden">
                  <div className="relative aspect-square bg-gray-100">
                    {p.images?.[0] && (
                      <SmartImg src={imgSrc(p.images[0])} alt={titleOf(p.description)} sizes="(max-width: 639px) 45vw, 180px" quality={90} priority={i < 2} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-[12px] font-bold leading-snug text-gray-900">{titleOf(p.description)}</p>
                    <p className="mt-1 price-card price-card-sm whitespace-nowrap">
                      {p._price > 0 ? <>{p._price.toLocaleString("en-US")} <span className="cur">ج.م</span></> : PRICE_ON_REQUEST}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ===== الهيرو من 640px وطالع: زي ما هو بالظبط ===== */}
      <section className="hidden sm:block hero-weave rise rounded-3xl overflow-hidden mb-4 text-white">
        <div className="grid lg:grid-cols-12 gap-3 sm:gap-8 items-center px-4 py-5 sm:px-6 sm:py-9 md:px-12 md:py-12">
          <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-5">
            <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[12.5px] sm:px-3.5 sm:py-1.5 sm:text-[13px] font-semibold">
              <MapPin size={14} /> {SITE.address}
            </p>
            <div role="heading" aria-level={1} className="text-[19px] sm:text-[28px] lg:text-[40px] font-extrabold leading-[1.28] sm:leading-[1.35]">مفروشات جملة بسعر المصنع في المحلة الكبرى</div>
            {/* على الموبايل الفقرة بتتقص لسطرين عشان أول منتج يبان أسرع */}
            <p className="hidden sm:block text-white/75 leading-relaxed max-w-xl text-[15px]">
              أكثر من {allProducts.length} منتج في {categoryList.length} قسم: أطقم سرير، بطاطين، كوفرتات، فوط حمام وبشاكير، بسعر المصنع لتجار الجملة وتجهيز العرائس. أضف طلبك للسلة وأكده أونلاين أو عبر واتساب مباشرة.
            </p>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button onClick={() => pickCategory(null)} className="inline-flex items-center gap-2 bg-white text-[color:var(--forest)] font-bold text-[13px] sm:text-sm px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl hover:bg-gray-100 transition-colors">
                <LayoutGrid size={17} /> تصفح المنتجات
              </button>
              <a href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold text-[13px] sm:text-sm px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl transition-colors hover:brightness-95" style={{ background: "#FFEFD6", color: "#5D4200" }}>
                <MessageCircle size={17} /> اطلب عبر واتساب
              </a>
            </div>
            {/* عدد المنتجات: على الموبايل مفيش صورة هيرو، فبنعرضه هنا */}
            <p className="lg:hidden text-[12.5px] font-semibold text-white/70 tabular-nums">
              {allProducts.length}+ منتج · أسعار المصنع مباشرة بدون وسطاء
            </p>
          </div>

          {heroSrc && (
            <div className="hidden lg:block lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-md">
                {/* ملف عادي من public/hero.webp: من غير next/image، من غير تحسين، ومن غير أي تغيير في الصيغة.
                    width/height ثابتين عشان الصفحة متتحركش وهو بيتحمّل، وأولوية عالية لأنه أول حاجة بتظهر. */}
                <img
                  src={heroSrc}
                  alt="تشكيلة مفروشات مصنع الصفا"
                  width={1200}
                  height={800}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setHeroSrc(heroSrc === HERO_SRC && heroImage ? imgSrc(heroImage) : "")}
                  className="w-full h-80 object-cover"
                />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold" style={{ background: "rgba(0,30,23,.88)" }}>
                  <span>أسعار المصنع مباشرة بدون وسطاء</span>
                  <span className="tabular-nums text-white/80">{allProducts.length}+ منتج</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* المميزات الأربعة على الكمبيوتر: نصها جوه الهيرو ونصها براه، بظل ورفعة عند الهوفر */}
      <div className="hidden lg:block relative z-10 -mt-11 px-6 mb-10">
        <Reveal as="section" stagger className="grid grid-cols-4 gap-4">
          {trust.map((t, i) => (
            <article key={t.title}
              className="rise feature-card bg-white border border-[color:var(--line)] rounded-xl p-4 flex items-center gap-3.5"
              style={{ "--i": i } as React.CSSProperties}>
              <span className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center" style={{ background: "var(--stone)", color: "var(--forest)" }}><t.icon size={20} /></span>
              <div className="leading-snug">
                <h3 className="font-bold text-gray-900">{t.title}</h3>
                <p className="text-sm text-gray-500">{t.text}</p>
              </div>
            </article>
          ))}
        </Reveal>
      </div>




      {/* تصفح حسب القسم — أول حاجة بعد الهيرو */}
      <section id="categories" className="mb-4 sm:mb-10 scroll-mt-24">
        <Reveal className="mb-3 sm:mb-5">
          <h2 className="text-[20px] sm:text-[22px] font-extrabold text-gray-900">تصفح حسب القسم</h2>
          <p className="text-sm text-gray-500">اختر القسم للوصول المباشر لتشكيلة الجملة</p>
        </Reveal>
        {/* الموبايل: شبكة ٤ في الصف ثابتة. من 640px وطالع: الصف الأفقي زي ما هو بالظبط */}
        <div className="sm:hidden">
          <CategoryTiles items={categoryList} total={allProducts.length} heroImage={heroSrc || (heroImage ? imgSrc(heroImage) : "")} onPick={pickCategory} />
        </div>
        <div className="hidden sm:block">
          <CategoryRow items={categoryList} total={allProducts.length} heroImage={heroSrc || (heroImage ? imgSrc(heroImage) : "")} onPick={pickCategory} />
        </div>
      </section>

      {/* العروض — بعد الأقسام وعلى طول قبل الأكثر طلباً */}
      <section className="mb-4 sm:mb-10">
        <BundleCarousel slides={slides} />
      </section>

      {/* الأكثر طلباً — بعد العروض. على الموبايل الشريط اللي فوق بيغطيه، فالقسم ده للكمبيوتر */}
      <section className="hidden sm:block mb-4 sm:mb-10">
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <h2 className="text-[19px] sm:text-[22px] font-extrabold text-gray-900">الأكثر طلباً</h2>
            <p className="hidden sm:block text-sm text-gray-500">أسعار المصنع مباشرة، وأضف للسلة من هنا</p>
          </div>
          <Link href="/products" className="shrink-0 font-bold text-sm hover:underline" style={{ color: "var(--forest)" }}>كل المنتجات ←</Link>
        </div>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 sm:hidden">
          {featured.slice(0, 6).map((p, i) => (
            <div key={p.id} className="w-[47%] shrink-0 snap-start">
              <ProductCard product={p} index={i} added={addedId === p.id} onAdd={handleAdd} variant="home" />
            </div>
          ))}
        </div>
        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-stretch">
          {featured.slice(0, 4).map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} added={addedId === p.id} onAdd={handleAdd} variant="home" />
          ))}
        </div>
      </section>

      {/* الموبايل: كروت المميزات في صف رفيع بيتسحب */}
      <section className="lg:hidden mb-4">
        <Reveal as="section" stagger className="flex gap-2 overflow-x-auto snap-x snap-mandatory pb-1">
          {trust.map((t, i) => (
            <article key={t.title}
              className="rise shrink-0 snap-start min-w-[44%] bg-white border border-[color:var(--line)] rounded-xl p-2.5 flex flex-col gap-1.5"
              style={{ "--i": i } as React.CSSProperties}>
              <span className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center" style={{ background: "var(--stone)", color: "var(--forest)" }}><t.icon size={18} /></span>
              <div className="leading-snug">
                <h3 className="font-bold text-gray-900 text-[13px]">{t.title}</h3>
                <p className="text-[12.5px] text-gray-500">{t.text}</p>
              </div>
            </article>
          ))}
        </Reveal>
      </section>

      <div className="flex flex-col">
          {/* أقسام: تخفيضات / الأكثر مبيعاً / تصفيات / وصل حديثاً (الفاضي مبيظهرش) */}
          {sections.map((c, ci) => (
            <section key={c.key} className="mb-6 sm:mb-10">
              <Reveal className="flex items-end justify-between gap-4 mb-3 sm:mb-5">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-10 rounded-full" style={{ background: c.color }} />
                  <div>
                    <h2 className="text-[22px] font-extrabold" style={{ color: c.color }}>{c.title}</h2>
                    <p className="hidden sm:block text-sm text-gray-500">{c.blurb}</p>
                  </div>
                </div>
                <button onClick={() => pickCollection(c.key)} className="font-bold text-sm hover:underline shrink-0 min-h-11 inline-flex items-center" style={{ color: "var(--forest)" }}>
                  عرض الكل ({c.items.length})
                </button>
              </Reveal>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-stretch">
                {c.items.slice(0, 4).map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} added={addedId === p.id} onAdd={handleAdd} variant="home" />
                ))}
              </div>
            </section>
          ))}

      </div>

      {/* ===== مدخل صفحة المنتجات: بديل الكتالوج الكامل اللي كان في الرئيسية ===== */}
      <section className="mb-6 sm:mb-10">
        <div className="shop-card flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-6 text-center sm:text-right">
          <div>
            <h2 className="text-[20px] font-extrabold text-gray-900">الكتالوج الكامل في صفحة واحدة</h2>
            <p className="text-sm text-gray-500 mt-1">
              {allProducts.length.toLocaleString("en-US")} منتج في {categoryList.length} قسم — ابحث بالاسم أو الكود، رتّب بالسعر، أو اختار قسمك.
            </p>
          </div>
          <Link href="/products" className="btn-primary px-7 py-3 shrink-0">شوف كل المنتجات ←</Link>
        </div>
      </section>

      {/* ===== كيف تطلب ===== */}
      <HowToOrder />

    </div>
  );
}