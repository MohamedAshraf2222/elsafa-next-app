"use client";
import { memo, useRef } from "react";
import Link from "next/link";
import { Check, ShoppingBag, Flame } from "lucide-react";
import { imgSrc, PRICE_ON_REQUEST, titleOf } from "../lib/utils";
import { badgeFor, discountPercent } from "../lib/collections";
import type { Product } from "../lib/types";
import SmartImg from "./SmartImg";
import { useItemReveal } from "./Reveal";

export type Indexed = Product & { _text: string; _price: number; _old: number };

/* ---------- كارت المنتج ---------- */
export const ProductCard = memo(function ProductCard({
  product, index, added, onAdd,
}: { product: Indexed; index: number; added: boolean; onAdd: (e: React.MouseEvent, p: Indexed) => void }) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  useItemReveal(cardRef, index);
  const badge = badgeFor(product);
  const disc = discountPercent(product._price, product._old);
  const title = titleOf(product.description);
  return (
    <Link ref={cardRef} href={`/product/${product.id}`} className="rise group block h-full" style={{ "--i": Math.min(index, 11) } as React.CSSProperties}>
      <article className="shop-card h-full flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
        <div className="relative aspect-square bg-gray-100 overflow-hidden">
          {product.images?.[0] ? (
            <SmartImg src={imgSrc(product.images[0])} alt={product.description} priority={index < 4}
              sizes="(min-width: 1536px) 358px, (min-width: 1024px) 23vw, 46vw"
              quality={90}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">لا توجد صورة</div>
          )}
          {badge && (
            <span className="shop-badge absolute top-3 right-3 z-10 text-white shadow-lg ring-2 ring-white/70" style={{ background: badge.color }}>
              <Flame size={13} /> {badge.label}
            </span>
          )}
        </div>

        <div className="p-4 flex flex-col gap-1.5 flex-1">
          <span className="text-[13px] font-semibold text-gray-500">{product.category}</span>
          <h3 className="font-bold text-gray-900 line-clamp-2 leading-relaxed" title={title}>{title}</h3>
        </div>

        <footer className="px-3 sm:px-4 pb-3 sm:pb-4 pt-3 border-t border-[color:var(--line)] flex items-center justify-between gap-1.5 sm:gap-2">
          {/* السعر والج.م على سطر واحد مهما ضاق الكارت */}
          <div className="leading-tight min-w-0">
            {disc > 0 && <span className="price-old block whitespace-nowrap">{product._old.toLocaleString()} ج.م</span>}
            {product._price > 0
              ? <span className="price-card price-card-sm whitespace-nowrap">{product.price} <span className="cur">ج.م</span></span>
              : <span className="price-card price-card-sm whitespace-nowrap">{PRICE_ON_REQUEST}</span>}
          </div>
          {product._price > 0 && (
          <button onClick={(e) => onAdd(e, product)} className={`${added ? "btn-accent" : "btn-primary"} btn-sm btn-sm-card shrink-0 flex items-center gap-1.5`}>
            {added ? <Check size={17} /> : <ShoppingBag size={17} />}
            {added ? "تمت الإضافة" : "أضف"}
          </button>
          )}
        </footer>
      </article>
    </Link>
  );
});

