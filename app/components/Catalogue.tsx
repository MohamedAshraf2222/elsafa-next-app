"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SearchX, AlertCircle, ChevronRight, ChevronLeft, X } from "lucide-react";
import { norm, parsePrice, titleOf } from "../lib/utils";
import { matchTier } from "../lib/search";
import { COLLECTIONS, inCollection } from "../lib/collections";
import type { Product } from "../lib/types";
import { useCart } from "../context/CartContext";
import { ProductCard, type Indexed } from "./ProductCard";

export const PAGE_SIZE = 24;

export type CatalogueParams = {
  q: string;
  cat: string;
  collection: string;
  min: string;
  max: string;
  sort: "default" | "asc" | "desc";
  page: number;
};

type CategoryInfo = { name: string; count: number };

// لينك الصفحة: كل حاجة محفوظة في العنوان (بحث، قسم، مجموعة، سعر، ترتيب، رقم الصفحة)
function hrefFor(p: CatalogueParams, page: number) {
  const sp = new URLSearchParams();
  if (p.q) sp.set("q", p.q);
  if (p.cat) sp.set("cat", p.cat);
  if (p.collection) sp.set("collection", p.collection);
  if (p.min) sp.set("min", p.min);
  if (p.max) sp.set("max", p.max);
  if (p.sort !== "default") sp.set("sort", p.sort);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return `/products${qs ? `?${qs}` : ""}`;
}

// أرقام الصفحات: الأولى، الأخيرة، واللي حوالي الحالية، وبينهم «…»
function pageNumbers(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "gap")[] = [];
  const push = (n: number | "gap") => out.push(n);
  push(1);
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) push("gap");
  for (let n = start; n <= end; n++) push(n);
  if (end < total - 1) push("gap");
  push(total);
  return out;
}

export default function Catalogue({ products, initial }: { products: Product[]; initial: CatalogueParams }) {
  const { addToCart } = useCart();
  const [q, setQ] = useState(initial.q);
  const [cat, setCat] = useState(initial.cat);
  const [collection, setCollection] = useState(initial.collection);
  const [minPrice, setMinPrice] = useState(initial.min);
  const [maxPrice, setMaxPrice] = useState(initial.max);
  const [sort, setSort] = useState<CatalogueParams["sort"]>(initial.sort);
  const [page, setPage] = useState(Math.max(1, initial.page || 1));
  const [addedId, setAddedId] = useState<number | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const allProducts = useMemo<(Indexed & { _nm: string; _ct: string; _ds: string })[]>(
    () => products.map((p) => ({
      ...p, _price: parsePrice(p.price), _old: Number(p.old_price) || 0, _text: norm(`${p.description} ${p.category}`),
      // نفس التقسيم اللي في فهرس البحث، عشان الصفحة والقائمة يطلّعوا نفس الترتيب
      _nm: norm(p.description.split("|")[0]), _ct: norm(p.category), _ds: norm(p.description),
    })),
    [products]
  );

  const categoryList = useMemo<CategoryInfo[]>(() => {
    const map = new Map<string, CategoryInfo>();
    for (const p of allProducts) {
      const c = map.get(p.category) ?? { name: p.category, count: 0 };
      c.count++;
      map.set(p.category, c);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [allProducts]);

  const min = minPrice ? parsePrice(minPrice) : null;
  const max = maxPrice ? parsePrice(maxPrice) : null;
  const rangeInvalid = min !== null && max !== null && !Number.isNaN(min) && !Number.isNaN(max) && min > max;

  const results = useMemo(() => {
    const tokens = norm(q).split(" ").filter(Boolean);
    // المطابقة زي الأول (الوصف داخل في البحث)، والفرق إننا بنحسب رتبة كل منتج:
    // الاسم الأول، وبعده القسم، وبعده الوصف بس.
    const rows: { p: Indexed; tier: number }[] = [];
    for (const p of allProducts) {
      if (collection && !inCollection(p, collection)) continue;
      if (cat && p.category !== cat) continue;
      if (!rangeInvalid) {
        if (min !== null && !Number.isNaN(min) && p._price < min) continue;
        if (max !== null && !Number.isNaN(max) && p._price > max) continue;
      }
      // الرقم بيدوّر في كود المنتج (= رقمه) الأول. السعر آخر احتمال بس، ومش بيظهر لو فيه مطابقة كود أو اسم.
      let tier = matchTier(
        tokens,
        { nm: p._nm, ct: p._ct, ds: p._ds },
        (tok) => /^\d+$/.test(tok) && String(p.id).startsWith(tok),
      );
      if (tier > 2) {
        const priceHit = tokens.every((tok) => /^\d+$/.test(tok) && String(p._price).startsWith(tok));
        if (!priceHit) continue;
        tier = 3; // آخر رتبة: مطابقة سعر
      }
      // كود مطابق بالظبط (أو رقم المنتج نفسه) يطلع أول حاجة، قبل أي مطابقة اسم
      const exact = tokens.some((tok) => /^\d+$/.test(tok) && String(p.id) === tok);
      rows.push({ p, tier: exact ? -1 : tier });
    }
    let list: { p: Indexed; tier: number }[] = rows;
    if (sort !== "default") {
      list = [...rows].sort((a, b) => {
        const an = Number.isNaN(a.p._price), bn = Number.isNaN(b.p._price);
        if (an || bn) return an === bn ? 0 : an ? 1 : -1;
        return sort === "asc" ? a.p._price - b.p._price : b.p._price - a.p._price;
      });
    } else if (tokens.length) {
      // نفس ترتيب القائمة المنسدلة بالظبط: الرتبة الأول، وبعدها الاسم الأقصر، وبعده الكود
      list = [...rows].sort((a, b) =>
        a.tier - b.tier ||
        titleOf(a.p.description).length - titleOf(b.p.description).length ||
        a.p.id - b.p.id
      );
    }
    return list.map((r) => r.p);
  }, [allProducts, q, cat, collection, min, max, rangeInvalid, sort]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const shown = results.slice(start, start + PAGE_SIZE);

  const params: CatalogueParams = { q, cat, collection, min: minPrice, max: maxPrice, sort, page: current };

  // أي تغيير في الفلاتر بيرجّعنا لأول صفحة، وبيتكتب في العنوان من غير تحميل الصفحة
  const syncUrl = useCallback((p: CatalogueParams, mode: "replace" | "push") => {
    const url = hrefFor(p, p.page);
    if (mode === "replace") window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }, []);

  // الانتقال لصفحة: نفس مكان الكتالوج، وبعنوان جديد في الهيستوري فالرجوع شغال
  const goToPage = (n: number) => {
    const target = Math.min(Math.max(1, n), totalPages);
    const next = { ...params, page: target };
    setPage(target);
    syncUrl(next, "push");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
    if (window.scrollX !== 0) window.scrollTo({ left: 0, top: window.scrollY });
  };

  // زرار الرجوع/التقدّم بيقرا العنوان من جديد
  useEffect(() => {
    const onPop = () => {
      const sp = new URLSearchParams(window.location.search);
      setQ(sp.get("q") ?? "");
      setCat(sp.get("cat") ?? "");
      setCollection(sp.get("collection") ?? "");
      setMinPrice(sp.get("min") ?? "");
      setMaxPrice(sp.get("max") ?? "");
      const s = sp.get("sort");
      setSort(s === "asc" || s === "desc" ? s : "default");
      setPage(Math.max(1, Number(sp.get("page")) || 1));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // البحث في الهيدر بيبعت الكلمة هنا
  useEffect(() => {
    const onQuery = (e: Event) => {
      const value = String((e as CustomEvent).detail ?? "");
      setQ(value);
      setPage(1);
      syncUrl({ ...params, q: value, page: 1 }, "replace");
    };
    window.addEventListener("safa:query", onQuery);
    return () => window.removeEventListener("safa:query", onQuery);
  }, [params, syncUrl]);

  const setFilter = (patch: Partial<CatalogueParams>) => {
    const next = { ...params, ...patch, page: 1 };
    if (patch.q !== undefined) setQ(patch.q);
    if (patch.cat !== undefined) setCat(patch.cat);
    if (patch.collection !== undefined) setCollection(patch.collection);
    if (patch.min !== undefined) setMinPrice(patch.min);
    if (patch.max !== undefined) setMaxPrice(patch.max);
    if (patch.sort !== undefined) setSort(patch.sort);
    setPage(1);
    syncUrl(next, "replace");
  };

  const clearAll = () => { setFilter({ q: "", cat: "", collection: "", min: "", max: "", sort: "default" }); window.dispatchEvent(new CustomEvent("safa:query", { detail: "" })); };

  const handleAdd = useCallback((e: React.MouseEvent, product: Indexed) => {
    e.preventDefault();
    addToCart({ id: product.id, description: product.description, price: Number.isNaN(product._price) ? 0 : product._price, image: product.images[0] || "" });
    setAddedId(product.id);
    setTimeout(() => setAddedId((cur) => (cur === product.id ? null : cur)), 1200);
  }, [addToCart]);

  const fieldCls = "bg-[color:var(--stone)] border border-[color:var(--line)] rounded-[10px] px-3 py-1.5 text-sm outline-none focus:border-[color:var(--forest)] transition-colors tabular-nums";
  const hasFilter = Boolean(q || cat || collection || minPrice || maxPrice || sort !== "default");
  const collInfo = COLLECTIONS.find((c) => c.key === collection);
  const title = collInfo ? collInfo.title : cat ? cat : q ? "نتائج البحث" : "كل المنتجات";

  return (
    <div ref={topRef} className="scroll-mt-[7.5rem]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[24px] font-extrabold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-500">
            {results.length.toLocaleString("en-US")} منتج
            {totalPages > 1 && <> · صفحة {current} من {totalPages}</>}
            {hasFilter && <> · <button onClick={clearAll} className="font-bold hover:underline" style={{ color: "var(--brass)" }}>مسح الفلاتر</button></>}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white border border-[color:var(--line)] rounded-xl p-2.5">
          <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-600">السعر من:
            <input value={minPrice} onChange={(e) => setFilter({ min: e.target.value })} inputMode="numeric" placeholder="500" className={`${fieldCls} w-24`} aria-label="أقل سعر" />
          </label>
          <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-600">إلى:
            <input value={maxPrice} onChange={(e) => setFilter({ max: e.target.value })} inputMode="numeric" placeholder="2500" className={`${fieldCls} w-24`} aria-label="أعلى سعر" />
          </label>
          <select value={sort} onChange={(e) => setFilter({ sort: e.target.value as CatalogueParams["sort"] })} aria-label="ترتيب المنتجات" className={`${fieldCls} text-[13px] font-semibold`}>
            <option value="default">الترتيب الافتراضي</option>
            <option value="asc">الأقل سعراً</option>
            <option value="desc">الأعلى سعراً</option>
          </select>
          <select value={cat} onChange={(e) => setFilter({ cat: e.target.value })} aria-label="القسم" className={`${fieldCls} text-[13px] font-semibold max-w-[190px]`}>
            <option value="">كل الأقسام</option>
            {categoryList.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
          </select>
        </div>
      </div>

      {q && (
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold" style={{ background: "var(--stone)", color: "var(--forest)" }}>
            {q}
            <button onClick={() => setFilter({ q: "" })} aria-label="مسح كلمة البحث"><X size={14} /></button>
          </span>
        </div>
      )}

      {rangeInvalid && (
        <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ background: "#FFDAD6", color: "#93000A" }}>
          <span className="flex items-center gap-2 text-sm"><AlertCircle size={18} /> نطاق السعر غير صحيح: قيمة «من» لازم تكون أقل من قيمة «إلى».</span>
          <button onClick={() => setFilter({ min: "", max: "" })} className="font-bold text-[13px] underline">إعادة ضبط</button>
        </div>
      )}

      {results.length === 0 ? (
        <div className="shop-card p-10 text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-full flex items-center justify-center text-gray-500" style={{ background: "var(--stone)" }}><SearchX size={24} /></span>
          <h2 className="text-lg font-bold text-gray-900">لا توجد منتجات مطابقة</h2>
          <p className="text-sm text-gray-500 max-w-md">جرّب تعديل نطاق السعر أو اختيار قسم آخر لعرض جميع المنتجات المتوفرة.</p>
          <button onClick={clearAll} className="btn-primary px-5 py-2.5 text-sm mt-1">مسح جميع الفلاتر</button>
        </div>
      ) : (
        <>
          <div key={`${cat}-${collection}-${q}-${sort}-${current}`} className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-stretch">
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} added={addedId === p.id} onAdd={handleAdd} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav aria-label="تصفح الصفحات" className="mt-9 flex items-center justify-center gap-1.5 flex-wrap">
              <a href={hrefFor(params, current - 1)} rel="prev" aria-disabled={current === 1}
                onClick={(e) => { e.preventDefault(); if (current > 1) goToPage(current - 1); }}
                className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-[13px] font-bold transition-colors ${current === 1 ? "border-[color:var(--line)] text-gray-300 pointer-events-none" : "border-[color:var(--line)] text-gray-700 hover:border-[color:var(--forest)] hover:text-[color:var(--forest)]"}`}>
                <ChevronRight size={16} /> السابق
              </a>

              {pageNumbers(current, totalPages).map((n, i) =>
                n === "gap" ? (
                  <span key={`g${i}`} className="px-1.5 text-gray-400 select-none">…</span>
                ) : (
                  <a key={n} href={hrefFor(params, n)} aria-current={n === current ? "page" : undefined}
                    onClick={(e) => { e.preventDefault(); goToPage(n); }}
                    className={`inline-flex items-center justify-center min-w-10 h-10 rounded-xl border text-[13px] font-extrabold tabular-nums transition-colors ${n === current ? "text-white border-transparent" : "border-[color:var(--line)] text-gray-700 hover:border-[color:var(--forest)] hover:text-[color:var(--forest)]"}`}
                    style={n === current ? { background: "var(--forest)" } : undefined}>
                    {n}
                  </a>
                )
              )}

              <a href={hrefFor(params, current + 1)} rel="next" aria-disabled={current === totalPages}
                onClick={(e) => { e.preventDefault(); if (current < totalPages) goToPage(current + 1); }}
                className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-[13px] font-bold transition-colors ${current === totalPages ? "border-[color:var(--line)] text-gray-300 pointer-events-none" : "border-[color:var(--line)] text-gray-700 hover:border-[color:var(--forest)] hover:text-[color:var(--forest)]"}`}>
                التالي <ChevronLeft size={16} />
              </a>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
