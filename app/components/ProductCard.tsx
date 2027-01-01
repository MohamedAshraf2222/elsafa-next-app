"use client";
import { memo, useRef } from "react";
import Link from "next/link";
import { Check, ShoppingBag, Flame } from "lucide-react";
import { fmtPrice, imgSrc, PRICE_ON_REQUEST, titleOf } from "../lib/utils";
import { badgeFor, discountPercent } from "../lib/collections";
import type { Product } from "../lib/types";
import SmartImg from "./SmartImg";
import { useItemReveal } from "./Reveal";

export type Indexed = Product & { _text: string; _price: number; _old: number };

/* ---------- كارت المنتج ---------- */
export const ProductCard = memo(function ProductCard({
  product, index, added, onAdd, variant = "default", showCode = false, priority,
}: {
  product: Indexed; index: number; added: boolean; onAdd: (e: React.MouseEvent, p: Indexed) => void;
  /* variant="home": على الموبايل صورة أطول 4:5، اسم وسعر بس، بادج صغير في الركن،
     ومن غير زر إضافة. من 640px وطالع بيرجع زي الكارت العادي بالظبط. */
  variant?: "default" | "home";
  /* showCode: في نتايج البحث بنعرض كود المنتج عشان العميل يطابق اللي كتبه */
  showCode?: boolean;
  /* الأولوية لصورة LCP الحقيقية بس: اللي بيستدعي الكارت بيقول أي كروت تتحمّل الأول */
  priority?: boolean;
}) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  useItemReveal(cardRef, index);
  const home = variant === "home";
  const badge = badgeFor(product);
  const disc = discountPercent(product._price, product._old);
  const title = titleOf(product.description);
  // من غير تمرير صريح: نفس السلوك القديم بالظبط (أول ٤ كروت) — مفيش حاجة بقت أبطأ
  const eager = priority ?? index < 4;
  return (
    <Link ref={cardRef} href={`/product/${product.id}`} className="rise group block h-full" style={{ "--i": Math.min(index, 11) } as React.CSSProperties}>
      <article className="shop-card h-full flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
        <div data-float-avoid className={`relative bg-gray-100 overflow-hidden ${home ? "aspect-square sm:aspect-[4/5]" : "aspect-[4/5]"}`}>
          {product.images?.[0] ? (
            <SmartImg src={imgSrc(product.images[0])} alt={title} priority={eager}
              sizes="(min-width: 1536px) 358px, (min-width: 1024px) 23vw, 46vw"
              quality={90}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-600">لا توجد صورة</div>
          )}
          {badge && (
            <span className={`shop-badge absolute z-10 text-white ${home ? "shop-badge-mini top-1.5 right-1.5 sm:top-3 sm:right-3 shadow-sm sm:shadow-lg ring-1 sm:ring-2 ring-white/60" : "top-3 right-3 shadow-lg ring-2 ring-white/70"}`} style={{ background: badge.color }}>
              <Flame size={13} /> {badge.label}
            </span>
          )}
        </div>

        <div className={`flex flex-col gap-1.5 flex-1 ${home ? "px-2 pt-2 pb-0.5 sm:p-4" : "p-4"}`}>
          <span className={`text-[13px] font-bold text-gray-600${home ? " hidden sm:block" : ""}`}>{product.category}</span>
          <h3 className={`${home ? "card-title-sm " : ""}font-bold text-gray-900 line-clamp-2${home ? " text-[11px] leading-[1.45] sm:text-base sm:leading-relaxed" : " leading-relaxed line-clamp-3 sm:line-clamp-2"}`} title={title}>{title}</h3>
          {showCode && <span className="ltr-code text-[12.5px] font-bold text-gray-500" dir="ltr">{`elsafa-${product.id}`}</span>}
        </div>

        <footer className={`px-2 sm:px-4 pb-2 sm:pb-4 pt-1.5 sm:pt-3 flex items-center justify-between gap-1 sm:gap-2 border-[color:var(--line)] ${home ? "border-t-0 sm:border-t" : "border-t"}`}>
          {/* السعر والج.م على سطر واحد مهما ضاق الكارت */}
          <div className="leading-tight min-w-0" data-price>
            {disc > 0 && <span className={`price-old block whitespace-nowrap${home ? " hidden sm:block" : ""}`}>{product._old.toLocaleString("en-US")} ج.م</span>}
            {product._price > 0
              ? <span className="price-card price-card-sm whitespace-nowrap">{fmtPrice(product._price)} <span className="cur">ج.م</span></span>
              : <span className="price-card price-card-sm whitespace-nowrap">{PRICE_ON_REQUEST}</span>}
          </div>
          {product._price > 0 && (
          <button data-cta onClick={(e) => onAdd(e, product)} aria-label={added ? "تمت الإضافة" : "أضف للسلة"}
            className={`${added ? "btn-accent" : "btn-primary"} btn-sm btn-sm-card shrink-0 flex items-center justify-center gap-1.5 ${home ? "btn-icon-card" : ""}`}
            style={home ? { padding: 0, width: 26, minWidth: 26, height: 26, overflow: "visible" } : undefined}>
            <span className="card-add-icon grid shrink-0 place-items-center" style={{ width: 17, height: 17, flexShrink: 0 }}>
              {added ? <Check size={17} color="#fff" strokeWidth={2.4} /> : <ShoppingBag size={17} color="#fff" strokeWidth={2} />}
            </span>
            <span className={home ? "hidden sm:inline" : ""}>{added ? "تمت الإضافة" : "أضف"}</span>
          </button>
          )}
        </footer>
      </article>
    </Link>
  );
});

