"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ShoppingBag } from "lucide-react";
import { fmtPrice, imgSrc, parsePrice, pricedOf, PRICE_ON_REQUEST } from "../lib/utils";
import { pageHref, pageWindow, type Filters } from "../lib/category-filter";
import { useCart } from "../context/CartContext";
import SmartImg from "./SmartImg";

export type GridItem = { id: number; title: string; text: string; price: string; image: string };

type Props = {
  items: GridItem[]; // منتجات الصفحة الحالية بس — السيرفر هو اللي بيقطّعها
  total: number;
  page: number;
  pages: number;
  filters: Filters;
  facets: { pieces: [number, number][]; sizes: { key: string; label: string; count: number }[] };
  basePath: string; // /category/<slug>
};

export default function CategoryGrid({ items, total, page, pages, filters, facets, basePath }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Filters>(filters);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sig = JSON.stringify(filters);
  // زر «أضف» في شبكة القسم: نفس سلوك كارت الرئيسية والكتالوج
  const { addToCart } = useCart();
  const [addedId, setAddedId] = useState<number | null>(null);
  const addItem = (p: GridItem) => {
    const n = parsePrice(p.price);
    addToCart({ id: p.id, description: p.text, price: Number.isFinite(n) ? n : 0, image: p.image || "" });
    setAddedId(p.id);
    setTimeout(() => setAddedId((cur) => (cur === p.id ? null : cur)), 1200);
  };

  // الفلاتر جاية من الرابط، فلما الرابط يتغيّر (زرار صفحة أو رجوع) الخانات بتتزامن معاه
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // أي تغيير في فلتر بيرجّع لصفحة ١، عشان مايبقاش فيه ?page=5 مع نتيجة فيها صفحتين.
  // التنقل جوه startTransition عشان الشبكة الحالية تفضل ظاهرة لحد ما الجديدة تجهز
  // (من غير ما الصفحة تتحول لسكلتون في وش العميل).
  const push = (next: Filters, wait = 0) => {
    setDraft(next);
    if (timer.current) clearTimeout(timer.current);
    // push مش replace: كل فلتر بيبقى خطوة، والرجوع بيرجع للفلتر اللي قبله وبعده للكتالوج،
    // بدل ما الرجوع يطير بره الكتالوج من أول ضغطة.
    timer.current = setTimeout(() => startTransition(() => router.push(pageHref(basePath, next, 1), { scroll: false })), wait);
  };

  return (
    <div>
      {/* الموبايل: البحث في سطر، والسعر والترتيب في سطر واحد تحته — كانوا ٣ سطور
          وبيزقّوا أول منتج بسعره تحت الشاشة */}
      <div className="mb-3 grid grid-cols-6 gap-2 md:mb-4 md:grid-cols-4 md:gap-3">
        <input type="search" className="field col-span-6 md:col-span-1" value={draft.q} onChange={(e) => push({ ...draft, q: e.target.value }, 400)} placeholder="ابحث في القسم" aria-label="ابحث في القسم" />
        <input className="field col-span-2 md:col-span-1" inputMode="numeric" value={draft.min} onChange={(e) => push({ ...draft, min: e.target.value }, 500)} placeholder="السعر من" aria-label="السعر من" />
        <input className="field col-span-2 md:col-span-1" inputMode="numeric" value={draft.max} onChange={(e) => push({ ...draft, max: e.target.value }, 500)} placeholder="السعر إلى" aria-label="السعر إلى" />
        <select className="field col-span-2 md:col-span-1" value={draft.sort} onChange={(e) => push({ ...draft, sort: e.target.value as Filters["sort"] })} aria-label="الترتيب">
          <option value="new">الترتيب</option>
          <option value="asc">الأقل سعراً</option>
          <option value="desc">الأعلى سعراً</option>
        </select>
      </div>
      {/* شيبس المقاس وعدد القطع: لينكات جاهزة محسوبة من فلتر السيرفر (props) — مفيش حالة كلاينت هنا.
          المقاس وعدد القطع اختيار واحد بس في المرة: لينك أي شيب بيفضّي المجموعة التانية،
          ولينك الشيب الشغال بيفضّيه هو نفسه (toggle off). */}
      {(facets.pieces.length > 0 || facets.sizes.length > 0) && (
        <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 md:mb-4 md:flex-wrap md:overflow-visible md:pb-0">
          {facets.sizes.map((s) => {
            const on = filters.size === s.key;
            const href = pageHref(basePath, on ? { ...filters, size: "" } : { ...filters, size: s.key, pieces: "" }, 1);
            return (
              <Link key={s.key} href={href} prefetch={false} scroll={false} aria-current={on ? "true" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center px-3 py-1.5 rounded-full border text-sm font-semibold ${on ? "text-white border-transparent" : "bg-white border-[color:var(--line)] text-gray-700"}`}
                style={on ? { background: "var(--forest)" } : undefined}>
                {s.label} ({s.count})
              </Link>
            );
          })}
          {facets.pieces.map(([n, c]) => {
            const on = filters.pieces === String(n);
            const href = pageHref(basePath, on ? { ...filters, pieces: "" } : { ...filters, pieces: String(n), size: "" }, 1);
            return (
              <Link key={n} href={href} prefetch={false} scroll={false} aria-current={on ? "true" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center px-3 py-1.5 rounded-full border text-sm font-semibold ${on ? "text-white border-transparent" : "bg-white border-[color:var(--line)] text-gray-700"}`}
                style={on ? { background: "var(--forest)" } : undefined}>
                {n} قطع ({c})
              </Link>
            );
          })}
        </div>
      )}

      <p className="mb-3 text-sm text-gray-500 md:mb-4">
        {total} منتج{pages > 1 ? ` — صفحة ${page} من ${pages}` : ""}
      </p>

      {items.length === 0 ? (
        <div className="shop-card p-10 text-center">
          <p className="text-gray-600 mb-4">مفيش منتجات مطابقة.</p>
          <Link href={basePath} className="btn-primary btn-md">مسح الفلاتر</Link>
        </div>
      ) : (
        <div aria-busy={pending} className={`grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-stretch transition-opacity duration-150 ${pending ? "opacity-60" : "opacity-100"}`}>
          {items.map((p, i) => (
            <article key={p.id} className="shop-card h-full flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
              <Link href={`/product/${p.id}`} className="group block">
                <div data-float-avoid className="relative aspect-square bg-gray-100 overflow-hidden">
                  {p.image && <SmartImg src={imgSrc(p.image)} alt={p.title} priority={i < 2} sizes="(min-width: 1536px) 358px, (min-width: 1024px) 23vw, 46vw" quality={90} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                </div>
              </Link>
              <div className="p-4 flex flex-col gap-1.5 flex-1">
                <Link href={`/product/${p.id}`} className="group block">
                  <h2 className="font-bold text-gray-900 line-clamp-2 leading-relaxed text-base min-h-[3.25rem] group-hover:underline">{p.title}</h2>
                </Link>
                <div className="mt-auto pt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="price-card" data-price>{pricedOf(p.price) !== null ? <>{fmtPrice(p.price)} <span className="cur">ج.م</span></> : PRICE_ON_REQUEST}</span>
                  {pricedOf(p.price) !== null && (
                    <button type="button" data-cta onClick={() => addItem(p)} aria-label={`أضف ${p.title} إلى السلة`}
                      className={`${addedId === p.id ? "btn-accent" : "btn-primary"} btn-sm btn-sm-card w-full justify-center flex items-center gap-1.5 sm:w-auto shrink-0`}>
                      {addedId === p.id ? <Check size={17} /> : <ShoppingBag size={17} />}
                      {addedId === p.id ? "تمت الإضافة" : "أضف"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="صفحات القسم" className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {page > 1 ? (
            <Link href={pageHref(basePath, filters, page - 1)} rel="prev" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">
              السابق
            </Link>
          ) : (
            <span aria-hidden="true" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white text-sm font-semibold text-gray-300">السابق</span>
          )}
          {pageWindow(page, pages).map((n, i) =>
            n === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-gray-600">…</span>
            ) : n === page ? (
              <span key={n} aria-current="page" className="min-w-10 text-center px-3 py-2 rounded-full text-sm font-bold text-white" style={{ background: "var(--forest)" }}>{n}</span>
            ) : (
              <Link key={n} href={pageHref(basePath, filters, n)} className="min-w-10 text-center px-3 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">{n}</Link>
            )
          )}
          {page < pages ? (
            <Link href={pageHref(basePath, filters, page + 1)} rel="next" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">
              التالي
            </Link>
          ) : (
            <span aria-hidden="true" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white text-sm font-semibold text-gray-300">التالي</span>
          )}
        </nav>
      )}
    </div>
  );
}
