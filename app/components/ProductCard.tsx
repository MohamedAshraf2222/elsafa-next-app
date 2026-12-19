"use client";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Check, CalendarDays, Flame } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatDate, imgSrc, parsePrice, pricedOf, PRICE_ON_REQUEST, titleOf } from "../lib/utils";
import { badgeFor, discountPercent } from "../lib/collections";
import type { Product } from "../lib/types";
import SmartImg from "./SmartImg";
import { useItemReveal } from "./Reveal";

// كارت المنتج: كارت واحد بس للرئيسية ولنتايج البحث ولصفحة القسم،
// عشان أي تعديل يبان في التلاتة مع بعض ومفيش كارت يفرق عن التاني.
const ProductCard = memo(function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const price = parsePrice(product.price);
  const hasPrice = pricedOf(product.price) !== null;
  const cardRef = useRef<HTMLAnchorElement>(null);
  useItemReveal(cardRef, index);
  const old = Number(product.old_price) || 0;
  const date = formatDate(product.created_at);
  const badge = badgeFor(product);
  const disc = discountPercent(price, old);
  const title = titleOf(product.description);

  // الزرار جوه لينك الكارت، فبنمنع الفتح ونضيف للسلة، والتوست بيطلع من نفس مكان الإضافة في كل الصفحات
  const handleAdd = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ id: product.id, description: product.description, price: Number.isNaN(price) ? 0 : price, image: product.images?.[0] || "" });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1400);
  }, [addToCart, product, price]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <Link ref={cardRef} href={`/product/${product.id}`} className="rise group block h-full" style={{ "--i": Math.min(index, 11) } as React.CSSProperties}>
      <article className="shop-card h-full flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
        <div className="relative aspect-square bg-gray-100 overflow-hidden">
          {product.images?.[0] ? (
            <SmartImg src={imgSrc(product.images[0])} alt={product.description} priority={index < 4}
              sizes="(min-width: 1024px) 300px, 46vw"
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

        <div className="p-3 sm:p-4 flex flex-col gap-1.5 flex-1">
          <span className="text-[11.5px] sm:text-[13px] font-semibold text-gray-500">{product.category}</span>
          <h3 className="font-bold text-gray-900 line-clamp-2 leading-relaxed text-[13.5px] sm:text-base" title={title}>{title}</h3>
          {date && <p className="hidden sm:flex items-center gap-1.5 text-[13px] text-gray-500 mt-auto pt-1"><CalendarDays size={14} /> أُضيف في {date}</p>}
        </div>

        <footer className="px-3 sm:px-4 pb-3 sm:pb-4 pt-2.5 sm:pt-3 border-t border-[color:var(--line)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="leading-tight">
            {disc > 0 && <span className="price-old block">{old.toLocaleString()} ج.م</span>}
            {hasPrice ? <span className="price-card">{product.price} <span className="cur">ج.م</span></span> : <span className="price-card">{PRICE_ON_REQUEST}</span>}
          </div>
          {hasPrice && (
          <button type="button" onClick={handleAdd} aria-label={`أضف ${title} للسلة`}
            className={`${added ? "btn-accent" : "btn-primary"} btn-sm w-full sm:w-auto flex items-center justify-center gap-1.5`}>
            {added ? <Check size={18} /> : <ShoppingBag size={18} />}
            {added ? "تمت الإضافة" : "أضف"}
          </button>
          )}
        </footer>
      </article>
    </Link>
  );
});

export default ProductCard;
