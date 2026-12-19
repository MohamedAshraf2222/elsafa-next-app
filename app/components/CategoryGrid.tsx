"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { imgSrc, norm, parsePrice, pricedOf, PRICE_ON_REQUEST } from "../lib/utils";
import SmartImg from "./SmartImg";

export type GridItem = { id: number; title: string; text: string; price: string; image: string };

const PAGE_SIZE = 24;
const INITIAL = { q: "", min: "", max: "", sort: "new", n: PAGE_SIZE };

export default function CategoryGrid({ items }: { items: GridItem[] }) {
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
      const text = norm(p.text);
      return tokens.every((t) => text.includes(t));
    });
    if (f.sort === "asc") list.sort((a, b) => (parsePrice(a.price) || 0) - (parsePrice(b.price) || 0));
    if (f.sort === "desc") list.sort((a, b) => (parsePrice(b.price) || 0) - (parsePrice(a.price) || 0));
    return list;
  }, [items, f.q, f.min, f.max, f.sort]);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <input type="search" className="field col-span-2 md:col-span-1" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="ابحث في القسم" aria-label="ابحث في القسم" />
        <input className="field" inputMode="numeric" value={f.min} onChange={(e) => set({ min: e.target.value })} placeholder="السعر من" aria-label="السعر من" />
        <input className="field" inputMode="numeric" value={f.max} onChange={(e) => set({ max: e.target.value })} placeholder="السعر إلى" aria-label="السعر إلى" />
        <select className="field col-span-2 md:col-span-1" value={f.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="الترتيب">
          <option value="new">الأحدث</option>
          <option value="asc">الأقل سعراً</option>
          <option value="desc">الأعلى سعراً</option>
        </select>
      </div>
      <p className="text-sm text-gray-500 mb-4">{results.length} منتج</p>

      {results.length === 0 ? (
        <div className="shop-card p-10 text-center">
          <p className="text-gray-600 mb-4">مفيش منتجات مطابقة.</p>
          <button onClick={() => setF(INITIAL)} className="btn-primary btn-md">مسح الفلاتر</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-stretch">
          {results.slice(0, f.n).map((p, i) => (
            <Link key={p.id} href={`/product/${p.id}`} className="group block h-full">
              <article className="shop-card h-full flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
                <div className="relative aspect-square bg-gray-100 overflow-hidden">
                  {p.image && <SmartImg src={imgSrc(p.image)} alt={p.title} priority={i < 4} sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 90vw" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                </div>
                <div className="p-4 flex flex-col gap-1.5 flex-1">
                  <h2 className="font-bold text-gray-900 line-clamp-2 leading-relaxed text-base">{p.title}</h2>
                  <span className="price-card mt-auto">{pricedOf(p.price) !== null ? <>{p.price} <span className="cur">ج.م</span></> : PRICE_ON_REQUEST}</span>
                </div>
              </article>
            </Link>
          ))}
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
