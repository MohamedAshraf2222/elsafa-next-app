"use client";
import { useEffect, useMemo, useState } from "react";
import { norm, parsePrice } from "../lib/utils";
import type { Product } from "../lib/types";
import ProductCard from "./ProductCard";

const PAGE_SIZE = 24;
const INITIAL = { q: "", min: "", max: "", sort: "new", n: PAGE_SIZE };
const label = "text-[11.5px] font-semibold text-gray-600";

export default function CategoryGrid({ items }: { items: Product[] }) {
  const [f, setF] = useState(INITIAL);
  const [ready, setReady] = useState(false);

  // الفلاتر محفوظة في الرابط، فزرار الرجوع من صفحة المنتج بيرجّعك لنفس المكان
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setF({ q: u.get("q") ?? "", min: u.get("min") ?? "", max: u.get("max") ?? "", sort: u.get("sort") ?? "new", n: Math.max(PAGE_SIZE, Number(u.get("n")) || PAGE_SIZE) });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v !== INITIAL[k as keyof typeof INITIAL]) u.set(k, String(v));
    const qs = u.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [f, ready]);

  const set = (patch: Partial<typeof INITIAL>) => setF((p) => ({ ...p, n: PAGE_SIZE, ...patch }));

  const results = useMemo(() => {
    const tokens = norm(f.q).split(" ").filter(Boolean);
    const min = f.min ? parsePrice(f.min) : NaN;
    const max = f.max ? parsePrice(f.max) : NaN;
    const list = items.filter((p) => {
      const price = parsePrice(p.price);
      if (price < min || price > max) return false;
      const text = norm(`${p.description} ${p.category}`);
      return tokens.every((t) => text.includes(t));
    });
    if (f.sort === "asc") list.sort((a, b) => (parsePrice(a.price) || 0) - (parsePrice(b.price) || 0));
    if (f.sort === "desc") list.sort((a, b) => (parsePrice(b.price) || 0) - (parsePrice(a.price) || 0));
    return list;
  }, [items, f.q, f.min, f.max, f.sort]);

  return (
    <div>
      {/* كل خانة ليها عنوان ظاهر، والـ placeholder بقى مثال — عشان محدش يحسبه قيمة متطبّقة */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <label className="flex flex-col gap-1 col-span-2 md:col-span-1">
          <span className={label}>ابحث في القسم</span>
          <input type="search" className="field" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="مثال: طقم سرير" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>السعر من</span>
          <input className="field" inputMode="numeric" value={f.min} onChange={(e) => set({ min: e.target.value })} placeholder="مثال 500" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>السعر إلى</span>
          <input className="field" inputMode="numeric" value={f.max} onChange={(e) => set({ max: e.target.value })} placeholder="مثال 2500" />
        </label>
        <label className="flex flex-col gap-1 col-span-2 md:col-span-1">
          <span className={label}>الترتيب</span>
          <select className="field" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="new">الأحدث</option>
            <option value="asc">الأقل سعراً</option>
            <option value="desc">الأعلى سعراً</option>
          </select>
        </label>
      </div>
      <p className="text-sm text-gray-500 mb-4">{results.length} منتج</p>

      {results.length === 0 ? (
        <div className="shop-card p-10 text-center">
          <p className="text-gray-600 mb-4">مفيش منتجات مطابقة.</p>
          <button onClick={() => setF(INITIAL)} className="btn-primary btn-md">مسح الفلاتر</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 items-stretch">
          {results.slice(0, f.n).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}

      {f.n < results.length && (
        <div className="text-center mt-8">
          <button onClick={() => setF((p) => ({ ...p, n: p.n + PAGE_SIZE }))} className="btn-primary btn-md px-8">عرض المزيد ({results.length - f.n})</button>
        </div>
      )}
    </div>
  );
}
