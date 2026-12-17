"use client";
import { useCart } from "../context/CartContext";
import { Trash2, Plus, Minus, ArrowRight } from "lucide-react";
import Link from "next/link";
import { imgSrc } from "../lib/utils";
import { SHIPPING_NOTE } from "../lib/order";
import SmartImg from "../components/SmartImg";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, totalPrice } = useCart();

  if (cart.length === 0) {
    return (
      <div className="rise text-center py-20">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">سلة المشتريات فارغة</h2>
        <p className="text-gray-500 mb-8">لم تقم بإضافة أي منتجات حتى الآن.</p>
        <Link href="/" className="btn-primary btn-md inline-flex items-center gap-2">
          <ArrowRight size={20} />
          تصفح المنتجات
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-extrabold text-gray-800 mb-6">سلة المشتريات</h1>

      <div className="shop-card">
        <div className="divide-y divide-[color:var(--line)]">
          {cart.map((item, i) => (
            <div
              key={item.id}
              className="rise p-4 flex flex-col sm:flex-row items-center gap-4"
              style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            >
              <SmartImg
                src={imgSrc(item.image)}
                alt={item.description}
                loading="lazy"
                decoding="async"
                className="w-24 h-24 object-cover rounded-lg bg-gray-100"
              />

              <div className="flex-grow text-center sm:text-right">
                <h3 className="font-semibold text-gray-800 line-clamp-1">{item.description.split("|")[0]}</h3>
                <p className="price-card mt-1">{item.price} <span className="cur">ج.م</span></p>
              </div>

              {/* أزرار الكمية 44×44 عشان الصباع ميجيبش غلط */}
              <div className="flex items-center gap-1 bg-[color:var(--stone)] rounded-xl p-1 border border-[color:var(--line)]">
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="h-11 w-11 flex items-center justify-center hover:bg-white rounded-lg text-gray-700 transition-colors" aria-label="زيادة">
                  <Plus size={20} />
                </button>
                <span key={item.quantity} className="pop w-8 text-center font-semibold tabular-nums">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="h-11 w-11 flex items-center justify-center hover:bg-white rounded-lg text-gray-700 transition-colors disabled:opacity-40"
                  disabled={item.quantity <= 1}
                  aria-label="تقليل"
                >
                  <Minus size={20} />
                </button>
              </div>

              <button onClick={() => removeFromCart(item.id)} className="h-11 w-11 flex items-center justify-center text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors" title="حذف من السلة" aria-label="حذف من السلة">
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="shop-card mt-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">المجموع الفرعي:</span>
          <span className="font-semibold">{totalPrice.toLocaleString()} ج.م</span>
        </div>
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">الشحن:</span>
          <span className="font-semibold">{SHIPPING_NOTE}</span>
        </div>
        <div className="flex justify-between items-center mb-6 pt-4 border-t border-[color:var(--line)]">
          <span className="text-xl font-bold text-gray-800">الإجمالي (قبل الشحن):</span>
          <span key={totalPrice} className="pop price-main">{totalPrice.toLocaleString()} <span className="cur">ج.م</span></span>
        </div>
        <Link data-cta href="/checkout" className="btn-accent btn-lg w-full block text-center">إتمام الطلب</Link>
      </div>
    </div>
  );
}
