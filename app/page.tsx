"use client";
import { useState, useMemo, useDeferredValue, useEffect, useCallback, memo } from "react";
import { useCart } from "./context/CartContext";
import {
  ShoppingBag, Check, Search, X, LayoutGrid, ChevronLeft, MapPin, MessageCircle, Phone, Factory, BadgePercent, Truck,
} from "lucide-react";
import Link from "next/link";
import productsData from "../public/data/all-products.json";
import { norm, parsePrice, SITE, telLink, waLink } from "./lib/utils";

type Product = { id: number; category: string; description: string; price: string; images: string[] };
type Indexed = Product & { _text: string; _price: number };

/* ---------- تجهيز البيانات (مرة واحدة برا الكومبوننت) ---------- */
const allProducts: Indexed[] = (productsData as Product[]).map((p) => {
  const category = p.category ? p.category.trim() : "غير مصنف";
  return { ...p, category, _price: parsePrice(p.price), _text: norm(`${p.description} ${category}`) };
});

type CategoryInfo = { name: string; count: number; cover: string };
const categoryList: CategoryInfo[] = (() => {
  const map = new Map<string, CategoryInfo>();
  for (const p of allProducts) {
    const c = map.get(p.category) ?? { name: p.category, count: 0, cover: "" };
    c.count++;
    if (!c.cover && p.images?.[0]) c.cover = p.images[0];
    map.set(p.category, c);
  }
  return Array.from(map.values());
})();

const heroImages = categoryList.filter((c) => c.cover).slice(0, 3).map((c) => c.cover);
const PAGE_SIZE = 24;
const ALL = "__all__";

const trust = [
  { icon: Factory, title: "من المصنع مباشرة", text: "من غير وسطاء" },
  { icon: BadgePercent, title: "أسعار جملة", text: "للتجار وأصحاب المحلات" },
  { icon: Truck, title: "شحن لكل المحافظات", text: "توصيل لحد عندك" },
  { icon: MessageCircle, title: "طلب سريع", text: "كلمنا واتساب في أي وقت" },
];

/* ---------- كارت المنتج ---------- */
const ProductCard = memo(function ProductCard({
  product, index, added, onAdd,
}: { product: Indexed; index: number; added: boolean; onAdd: (e: React.MouseEvent, p: Indexed) => void }) {
  return (
    <Link href={`/product/${product.id}`} className="rise group" style={{ "--i": Math.min(index, 11) } as React.CSSProperties}>
      <div className="card flex flex-col h-full">
        <div className="card-img h-64 bg-gray-100 relative overflow-hidden">
          {product.images?.[0] ? (
            <img src={`/${product.images[0]}`} alt={product.description} loading={index < 4 ? "eager" : "lazy"} decoding="async" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">لا توجد صورة</div>
          )}
          <span className="absolute top-3 right-3 bg-white/90 text-[color:var(--forest)] text-xs font-semibold px-3 py-1 rounded-full">{product.category}</span>
        </div>
        <div className="p-4 flex flex-col flex-grow">
          <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2 text-sm leading-relaxed" title={product.description}>
            {product.description.split("|")[0]}
          </h3>
          <div className="mt-auto flex items-center justify-between pt-3 border-t border-[color:var(--line)]">
            <span className="text-xl font-bold price">
              {product.price} <span className="text-sm text-gray-500 font-normal">ج.م</span>
            </span>
            <button onClick={(e) => onAdd(e, product)} className={`${added ? "btn-accent" : "btn-primary"} px-3 py-2 flex items-center gap-2 text-sm`}>
              {added ? <Check size={18} /> : <ShoppingBag size={18} />}
              {added ? "تمت" : "أضف"}
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
});

/* ---------- الصفحة ---------- */
export default function Home() {
  const { addToCart } = useCart();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null); // null = صفحة الأقسام، ALL = كل المنتجات
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<"default" | "asc" | "desc">("default");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [addedId, setAddedId] = useState<number | null>(null);

  const deferredQuery = useDeferredValue(query);
  const min = minPrice ? parsePrice(minPrice) : null;
  const max = maxPrice ? parsePrice(maxPrice) : null;

  const hasFilter = deferredQuery.trim() !== "" || min !== null || max !== null;
  const isLanding = category === null && !hasFilter;

  const results = useMemo(() => {
    const tokens = norm(deferredQuery).split(" ").filter(Boolean);
    let list = allProducts.filter((p) => {
      if (category && category !== ALL && p.category !== category) return false;
      if (min !== null && !Number.isNaN(min) && p._price < min) return false;
      if (max !== null && !Number.isNaN(max) && p._price > max) return false;
      return tokens.every((t) => p._text.includes(t) || (/^\d+$/.test(t) && String(p._price).startsWith(t)));
    });
    if (sort !== "default") {
      // المنتجات اللي سعرها مش مفهوم بتروح في الآخر في الاتجاهين
      list = [...list].sort((a, b) => {
        const an = Number.isNaN(a._price), bn = Number.isNaN(b._price);
        if (an || bn) return an === bn ? 0 : an ? 1 : -1;
        return sort === "asc" ? a._price - b._price : b._price - a._price;
      });
    }
    return list;
  }, [deferredQuery, category, min, max, sort]);

  useEffect(() => setVisible(PAGE_SIZE), [deferredQuery, category, minPrice, maxPrice, sort]);

  const handleAdd = useCallback((e: React.MouseEvent, product: Indexed) => {
    e.preventDefault();
    addToCart({ id: product.id, description: product.description, price: Number.isNaN(product._price) ? 0 : product._price, image: product.images[0] || "" });
    setAddedId(product.id);
    setTimeout(() => setAddedId((cur) => (cur === product.id ? null : cur)), 1200);
  }, [addToCart]);

  const clearAll = () => { setQuery(""); setMinPrice(""); setMaxPrice(""); setSort("default"); setCategory(null); };
  const fieldCls = "bg-white border border-[color:var(--line)] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[color:var(--forest)] transition-colors";

  return (
    <div>
      {/* الهيدر */}
      <section className="hero-weave rise rounded-3xl overflow-hidden mb-6 text-white">
        <div className="grid md:grid-cols-5 gap-8 items-center px-6 py-10 md:px-12 md:py-14">
          <div className="md:col-span-3">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm mb-4">
              <MapPin size={14} /> {SITE.address}
            </p>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-[1.3] mb-3">مفروشات بسعر المصنع، وشحن لكل المحافظات</h1>
            <p className="text-white/75 mb-6 max-w-xl leading-relaxed">
              {SITE.name} لتجارة الجملة. اختار من {allProducts.length} منتج في {categoryList.length} قسم، واطلب مباشرة على واتساب.
            </p>

            <div className="relative max-w-xl mb-5">
              <Search size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المنتج أو القسم أو السعر"
                aria-label="بحث"
                className="w-full rounded-2xl bg-white text-gray-800 py-3.5 pr-12 pl-12 outline-none focus:ring-2 focus:ring-[color:var(--brass)]"
              />
              {query && (
                <button onClick={() => setQuery("")} aria-label="مسح البحث" className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700">
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <a href={waLink("مرحباً، أريد الاستفسار عن أسعار الجملة")} target="_blank" rel="noopener noreferrer" className="btn-accent px-5 py-3 inline-flex items-center gap-2">
                <MessageCircle size={20} /> اطلب على واتساب
              </a>
              <a href={telLink} className="btn-ghost px-5 py-3 inline-flex items-center gap-2" dir="ltr">
                <Phone size={18} /> {SITE.phoneLocal}
              </a>
            </div>
          </div>

          {heroImages.length === 3 && (
            <div className="hidden md:grid md:col-span-2 h-80 grid-cols-2 grid-rows-2 gap-3">
              <img src={`/${heroImages[0]}`} alt="" decoding="async" className="row-span-2 w-full h-full object-cover rounded-[28px]" />
              <img src={`/${heroImages[1]}`} alt="" decoding="async" className="w-full h-full object-cover rounded-2xl" />
              <img src={`/${heroImages[2]}`} alt="" decoding="async" className="w-full h-full object-cover rounded-2xl" />
            </div>
          )}
        </div>
      </section>

      {isLanding && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
          {trust.map((t, i) => (
            <div key={t.title} className="rise card p-4 flex items-center gap-3" style={{ "--i": i } as React.CSSProperties}>
              <span className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center" style={{ background: "var(--stone)", color: "var(--forest)" }}>
                <t.icon size={22} />
              </span>
              <span className="leading-snug">
                <span className="block font-bold text-sm text-gray-800">{t.title}</span>
                <span className="block text-xs text-gray-500">{t.text}</span>
              </span>
            </div>
          ))}
        </section>
      )}

      {/* فلتر السعر والترتيب */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <span className="text-sm font-semibold text-gray-600">السعر:</span>
        <input value={minPrice} onChange={(e) => setMinPrice(e.target.value)} inputMode="numeric" placeholder="من" aria-label="أقل سعر" className={`${fieldCls} w-24`} />
        <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} inputMode="numeric" placeholder="إلى" aria-label="أعلى سعر" className={`${fieldCls} w-24`} />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="الترتيب" className={fieldCls}>
          <option value="default">الترتيب الافتراضي</option>
          <option value="asc">الأقل سعراً</option>
          <option value="desc">الأعلى سعراً</option>
        </select>
        {(hasFilter || category !== null || sort !== "default") && (
          <button onClick={clearAll} className="text-sm font-semibold hover:underline" style={{ color: "var(--brass)" }}>مسح الكل</button>
        )}
      </div>

      {isLanding ? (
        <section>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-5">تصفح حسب القسم</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <button onClick={() => setCategory(ALL)} className="rise card text-right flex flex-col justify-end cursor-pointer p-5 min-h-44 text-white" style={{ background: "var(--brass)", borderColor: "var(--brass)" }}>
              <LayoutGrid size={28} className="mb-auto" />
              <span className="font-bold text-lg">كل المنتجات</span>
              <span className="text-sm text-white/80">{allProducts.length} منتج</span>
            </button>
            {categoryList.map((c, i) => (
              <button key={c.name} onClick={() => setCategory(c.name)} className="rise card card-img group relative text-right min-h-44 cursor-pointer" style={{ "--i": Math.min(i + 1, 11) } as React.CSSProperties}>
                {c.cover && <img src={`/${c.cover}`} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <span className="relative flex h-full min-h-44 flex-col justify-end p-4 text-white">
                  <span className="font-bold leading-snug">{c.name}</span>
                  <span className="text-xs text-white/80">{c.count} منتج</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <button onClick={() => setCategory(null)} className="chip flex items-center gap-1" title="كل الأقسام"><LayoutGrid size={16} /> الأقسام</button>
            <ChevronLeft size={16} className="text-gray-400" />
            <span className="font-bold text-gray-800">{category && category !== ALL ? category : "كل المنتجات"}</span>
            <span className="text-sm text-gray-500 mr-auto">{results.length} نتيجة</span>
          </div>

          <div className="flex overflow-x-auto pb-4 mb-2 gap-2 scrollbar-hide">
            <button onClick={() => setCategory(ALL)} className={`chip ${category === ALL || category === null ? "chip-active" : ""}`}>الكل</button>
            {categoryList.map((c) => (
              <button key={c.name} onClick={() => setCategory(c.name)} className={`chip ${category === c.name ? "chip-active" : ""}`}>{c.name}</button>
            ))}
          </div>

          {results.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-600 text-lg mb-3">مفيش منتجات مطابقة للبحث.</p>
              <button onClick={clearAll} className="btn-primary px-5 py-2.5">مسح البحث والفلاتر</button>
            </div>
          ) : (
            <>
              <div key={`${category}-${deferredQuery}-${sort}`} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {results.slice(0, visible).map((p, i) => (
                  <ProductCard key={p.id + p.category} product={p} index={i} added={addedId === p.id} onAdd={handleAdd} />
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
      )}
    </div>
  );
}