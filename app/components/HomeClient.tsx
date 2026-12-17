"use client";
import { useState, useMemo, useDeferredValue, useEffect, useRef } from "react";
import {
  Search, X, MapPin, MessageCircle, Factory, Tag, Truck, BadgeCheck,
  LayoutGrid, SearchX, AlertCircle,
} from "lucide-react";
import { norm, parsePrice, SITE, waLink, imgSrc, HERO_SRC, titleOf } from "../lib/utils";
import { COLLECTIONS, inCollection } from "../lib/collections";
import type { Product, Bundle } from "../lib/types";
import { offerMath } from "../lib/offer";
import BundleCarousel, { type BundleSlide } from "./BundleCarousel";
import CategoryRow from "./CategoryRow";
import QuickPills, { type Pill } from "./QuickPills";
import ProductCard from "./ProductCard";

type Indexed = Product & { _text: string; _price: number; _old: number };
type CategoryInfo = { name: string; count: number; cover: string };

const PAGE_SIZE = 24;

const trust = [
  { icon: Factory, title: "من المصنع مباشرة", text: "بدون وسطاء وبضمان الجودة" },
  { icon: Tag, title: "أسعار جملة حقيقية", text: "للتجار وأصحاب المحلات" },
  { icon: Truck, title: "شحن لكل المحافظات", text: "توصيل سريع لباب المحل" },
  { icon: BadgeCheck, title: "طلب مرن ومضمون", text: "أونلاين أو عبر واتساب" },
];

/* ---------- الصفحة ---------- */
export default function HomeClient({ products, bundles }: { products: Product[]; bundles: Bundle[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [collection, setCollection] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<"default" | "asc" | "desc">("default");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const catalogRef = useRef<HTMLElement>(null);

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

  const deferredQuery = useDeferredValue(query);
  const min = minPrice ? parsePrice(minPrice) : null;
  const max = maxPrice ? parsePrice(maxPrice) : null;
  const rangeInvalid = min !== null && max !== null && !Number.isNaN(min) && !Number.isNaN(max) && min > max;
  const hasFilter = deferredQuery.trim() !== "" || min !== null || max !== null;
  const isLanding = category === null && collection === null && !hasFilter;
  const collInfo = COLLECTIONS.find((c) => c.key === collection);

  const results = useMemo(() => {
    const tokens = norm(deferredQuery).split(" ").filter(Boolean);
    let list = allProducts.filter((p) => {
      if (collection && !inCollection(p, collection)) return false;
      if (category && p.category !== category) return false;
      if (!rangeInvalid) {
        if (min !== null && !Number.isNaN(min) && p._price < min) return false;
        if (max !== null && !Number.isNaN(max) && p._price > max) return false;
      }
      return tokens.every((t) => p._text.includes(t) || (/^\d+$/.test(t) && String(p._price).startsWith(t)));
    });
    if (sort !== "default") {
      list = [...list].sort((a, b) => {
        const an = Number.isNaN(a._price), bn = Number.isNaN(b._price);
        if (an || bn) return an === bn ? 0 : an ? 1 : -1;
        return sort === "asc" ? a._price - b._price : b._price - a._price;
      });
    }
    return list;
  }, [allProducts, deferredQuery, category, collection, min, max, rangeInvalid, sort]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setVisible(PAGE_SIZE), [deferredQuery, category, collection, minPrice, maxPrice, sort]);

  // الضغط على "الرئيسية" أو اللوجو (وإنت في الرئيسية) بيصفّر كل الفلاتر
  useEffect(() => {
    const onHome = () => { setQuery(""); setMinPrice(""); setMaxPrice(""); setSort("default"); setCategory(null); setCollection(null); };
    window.addEventListener("safa:home", onHome);
    return () => window.removeEventListener("safa:home", onHome);
  }, []);

  // صورة الهيرو الثابتة (public/photos/hero.jpg)، ولو مش موجودة بنستخدم صورة أول قسم
  const [heroSrc, setHeroSrc] = useState(HERO_SRC);

  const goToCatalog = () => setTimeout(() => catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  const pickCategory = (c: string | null) => { setCollection(null); setCategory(c); goToCatalog(); };
  const pickCollection = (k: string) => { setCategory(null); setCollection(k); goToCatalog(); };
  const clearAll = () => { setQuery(""); setMinPrice(""); setMaxPrice(""); setSort("default"); setCategory(null); setCollection(null); };

  const fieldCls = "bg-[color:var(--stone)] border border-[color:var(--line)] rounded-[10px] px-3 py-1.5 text-sm outline-none focus:border-[color:var(--forest)] transition-colors tabular-nums";
  const pills = isLanding ? categoryList.slice(0, 5) : categoryList;
  const quickPills: Pill[] = [
    { key: "__all", label: `كل المنتجات (${allProducts.length})`, active: category === null && collection === null, onClick: () => pickCategory(null) },
    ...pills.map((c) => ({ key: c.name, label: `${c.name} (${c.count})`, active: category === c.name, onClick: () => pickCategory(c.name) })),
    ...(isLanding && categoryList.length > 5 ? [{ key: "__more", label: "كل الأقسام ←", href: "#categories" }] : []),
  ];
  const searchTerm = deferredQuery.trim();
  // نتايج البحث لازم تقول بتدور على إيه، والعدد جنبها
  const catalogTitle = collInfo ? collInfo.title : category ? category
    : searchTerm ? `نتائج البحث عن: «${searchTerm}»` : hasFilter ? "نتائج البحث" : "الكتالوج الكامل";

  return (
    <div>
      {/* ===== الهيرو ===== */}
      <section className="hero-weave rise rounded-3xl overflow-hidden mb-4 text-white">
        <div className="grid lg:grid-cols-12 gap-8 items-center px-6 py-9 md:px-12 md:py-12">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold">
              <MapPin size={14} /> {SITE.address}
            </p>
            <h1 className="text-[28px] lg:text-[40px] font-extrabold leading-[1.35]">مفروشات بسعر المصنع، وشحن لكل المحافظات</h1>
            <p className="text-white/75 leading-relaxed max-w-xl">
              أكثر من {allProducts.length} منتج في {categoryList.length} قسم لتجار الجملة وتجهيز العرائس. أضف طلبك للسلة وأكده أونلاين أو عبر واتساب مباشرة.
            </p>

            <form role="search" onSubmit={(e) => { e.preventDefault(); goToCatalog(); }}
              className="flex items-center bg-white rounded-xl p-1.5 shadow-sm max-w-xl focus-within:ring-2 focus-within:ring-[color:var(--brass)]">
              <Search size={20} className="text-gray-400 mx-2.5 shrink-0" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" aria-label="بحث"
                placeholder="ابحث باسم المنتج أو القسم أو السعر..." className="w-full bg-transparent text-gray-800 outline-none focus:outline-none focus-visible:outline-none !outline-none focus-visible:ring-0 py-2 text-sm placeholder:text-[#5b6572]" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="مسح البحث" className="p-1 text-gray-400 hover:text-gray-700"><X size={18} /></button>}
              <button type="submit" className="btn-primary px-5 py-2 text-sm shrink-0 rounded-lg">بحث</button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => pickCategory(null)} className="inline-flex items-center gap-2 bg-white text-[color:var(--forest)] font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-gray-100 transition-colors">
                <LayoutGrid size={18} /> تصفح المنتجات
              </button>
              <a href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-xl transition-colors hover:brightness-95" style={{ background: "#FFEFD6", color: "#5D4200" }}>
                <MessageCircle size={18} /> اطلب عبر واتساب
              </a>
            </div>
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

      {/* ===== تصفح سريع ===== */}
      <QuickPills label="تصفح سريع:" pills={quickPills} />

      {isLanding && (
        <>
          {/* عروض العروسة (كاروسيل، بيختفي لو مفيش عروض) */}
          <BundleCarousel slides={slides} />

          {/* المميزات */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {trust.map((t, i) => (
              <article key={t.title} className="rise bg-white border border-[color:var(--line)] rounded-xl p-4 flex items-center gap-3.5" style={{ "--i": i } as React.CSSProperties}>
                <span className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center" style={{ background: "var(--stone)", color: "var(--forest)" }}><t.icon size={20} /></span>
                <div className="leading-snug">
                  <h3 className="font-bold text-gray-900">{t.title}</h3>
                  <p className="text-sm text-gray-500">{t.text}</p>
                </div>
              </article>
            ))}
          </section>

          {/* أقسام: تخفيضات / الأكثر مبيعاً / تصفيات / وصل حديثاً (الفاضي مبيظهرش) */}
          {sections.map((c) => (
            <section key={c.key} className="mb-10">
              <div className="flex items-end justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-10 rounded-full" style={{ background: c.color }} />
                  <div>
                    <h2 className="text-[22px] font-extrabold" style={{ color: c.color }}>{c.title}</h2>
                    <p className="text-sm text-gray-500">{c.blurb}</p>
                  </div>
                </div>
                <button onClick={() => pickCollection(c.key)} className="font-bold text-sm hover:underline shrink-0" style={{ color: "var(--forest)" }}>
                  عرض الكل ({c.items.length})
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 items-stretch">
                {c.items.slice(0, 4).map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </section>
          ))}

          {/* تصفح حسب القسم */}
          <section id="categories" className="mb-10 scroll-mt-24">
            <div className="mb-5">
              <h2 className="text-[22px] font-extrabold text-gray-900">تصفح حسب القسم</h2>
              <p className="text-sm text-gray-500">اختر القسم للوصول المباشر لتشكيلة الجملة</p>
            </div>
            <CategoryRow items={categoryList} total={allProducts.length} heroImage={heroSrc || (heroImage ? imgSrc(heroImage) : "")} onPick={pickCategory} />
          </section>
        </>
      )}

      {/* ===== الكتالوج ===== */}
      <section ref={catalogRef} id="catalog" className="scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-[22px] font-extrabold break-words" style={collInfo ? { color: collInfo.color } : undefined}>{catalogTitle}</h2>
            <p className="text-sm text-gray-500">
              {results.length} {searchTerm ? "منتج مطابق" : "منتج"}
              {!isLanding && <> · <button onClick={clearAll} className="font-bold hover:underline" style={{ color: "var(--brass)" }}>مسح الفلاتر والعودة للرئيسية</button></>}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-white border border-[color:var(--line)] rounded-xl p-2.5">
            <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-600">السعر من:
              <input value={minPrice} onChange={(e) => setMinPrice(e.target.value)} inputMode="numeric" placeholder="مثال 500" className={`${fieldCls} w-24 placeholder:text-[#5b6572]`} />
            </label>
            <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-600">إلى:
              <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} inputMode="numeric" placeholder="مثال 2500" className={`${fieldCls} w-24 placeholder:text-[#5b6572]`} />
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="ترتيب المنتجات" className={`${fieldCls} text-[13px] font-semibold`}>
              <option value="default">الترتيب الافتراضي</option>
              <option value="asc">الأقل سعراً</option>
              <option value="desc">الأعلى سعراً</option>
            </select>
          </div>
        </div>

        {rangeInvalid && (
          <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ background: "#FFDAD6", color: "#93000A" }}>
            <span className="flex items-center gap-2 text-sm"><AlertCircle size={18} /> نطاق السعر غير صحيح: قيمة «من» لازم تكون أقل من قيمة «إلى».</span>
            <button onClick={() => { setMinPrice(""); setMaxPrice(""); }} className="font-bold text-[13px] underline">إعادة ضبط</button>
          </div>
        )}

        {results.length === 0 ? (
          <div className="shop-card p-10 text-center flex flex-col items-center gap-3">
            <span className="w-12 h-12 rounded-full flex items-center justify-center text-gray-500" style={{ background: "var(--stone)" }}><SearchX size={24} /></span>
            <h3 className="text-lg font-bold text-gray-900">لا توجد منتجات مطابقة لبحثك</h3>
            <p className="text-sm text-gray-500 max-w-md">جرّب تعديل نطاق السعر أو اختيار قسم آخر لعرض جميع المنتجات المتوفرة.</p>
            <button onClick={clearAll} className="btn-primary px-5 py-2.5 text-sm mt-1">مسح جميع الفلاتر</button>
          </div>
        ) : (
          <>
            <div key={`${category}-${collection}-${deferredQuery}-${sort}`} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 items-stretch">
              {results.slice(0, visible).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
            {visible < results.length && (
              <div className="text-center mt-8">
                <button onClick={() => setVisible((v) => v + PAGE_SIZE)} className="btn-primary px-8 py-3">عرض المزيد ({results.length - visible})</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}