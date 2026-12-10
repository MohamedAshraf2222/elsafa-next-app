"use client";
import { useCart } from "../context/CartContext";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

export default function CartIcon() {
  const { totalItems, totalPrice } = useCart();
  return (
    <Link
      href="/cart"
      aria-label="السلة"
      className="flex items-center gap-2 rounded-full border border-[color:var(--line)] bg-white px-3 py-2 text-gray-700 hover:border-[color:var(--forest)] transition-colors"
    >
      <span className="relative">
        <ShoppingCart size={22} />
        {totalItems > 0 && (
          // الـ key بيخلي الأنيميشن يشتغل كل ما العدد يتغير
          <span
            key={totalItems}
            className="pop absolute -top-2 -right-2 bg-[color:var(--brass)] text-white text-[11px] font-bold rounded-full h-5 min-w-5 px-1 flex items-center justify-center"
          >
            {totalItems}
          </span>
        )}
      </span>
      {totalPrice > 0 && (
        <span className="text-sm font-bold price">{totalPrice.toLocaleString()} ج.م</span>
      )}
    </Link>
  );
}
