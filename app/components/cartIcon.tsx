"use client";
import { useCart } from "../context/CartContext";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

export default function CartIcon() {
  const { totalItems, totalPrice } = useCart();
  return (
    <Link href="/cart" aria-label={`السلة (${totalItems} منتج)`} className="btn-primary flex items-center gap-2 px-3.5 py-2 text-sm min-h-[44px]">
      <ShoppingCart size={18} />
      <span className="hidden sm:inline">السلة</span>
      {/* key بيخلي حركة الـ pop تشتغل كل ما العدد يتغير */}
      <span key={totalItems} className={`${totalItems > 0 ? "pop" : ""} inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-xs font-bold text-white tabular-nums`} style={{ background: "var(--brass)" }}>
        {totalItems}
      </span>
      {totalPrice > 0 && <span className="hidden xl:inline text-xs text-white/80 tabular-nums">{totalPrice.toLocaleString("en-US")} ج.م</span>}
    </Link>
  );
}
