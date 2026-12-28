"use client";
import { cartKey, useCart } from "../context/CartContext";
import { Trash2, Plus, Minus, ArrowRight } from "lucide-react";
import Link from "next/link";
import { fmtPrice, imgSrc, PRICE_ON_REQUEST, waLink } from "../lib/utils";
import { SHIPPING_FROM } from "../lib/shop-config";
import SmartImg from "../components/SmartImg";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, totalPrice } = useCart();
  // سلة محفوظة من قبل ممكن يكون فيها منتج من غير سعر — بنوقّف الإتمام بدل ما الطلب يترفض في الآخر
  const unpriced = cart.filter((i) => !(i.price > 0));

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
              key={cartKey(item)}
              className="rise p-4 flex flex-col sm:flex-row items-center gap-4"
              style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            >
              <div className="relative w-24 h-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                <SmartImg
                  src={imgSrc(item.image)}
                  alt={item.description}
                  sizes="96px"
                  quality={90}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex-grow text-center sm:text-right">
                <h3 className="font-semibold text-gray-800 line-clamp-1">{item.description.split("|")[0]}</h3>
                {item.color && <p className="mt-1 text-[13px] font-semibold text-gray-500">اللون: <span className="text-gray-800">{item.color}</span></p>}
                <p className="price-card mt-1">{item.price > 0 ? <>{fmtPrice(item.price)} <span className="cur">ج.م</span></> : PRICE_ON_REQUEST}</p>
              </div>

              {/* أزرار الكمية 44×44 عشان الصباع ميجيبش غلط */}
              <div className="flex items-center gap-1 bg-[color:var(--stone)] rounded-xl p-1 border border-[color:var(--line)]">
                <button onClick={() => updateQuantity(cartKey(item), item.quantity + 1)} className="h-11 w-11 flex items-center justify-center hover:bg-white rounded-lg text-gray-700 transition-colors" aria-label="زيادة">
                  <Plus size={20} />
                </button>
                <span key={item.quantity} className="pop w-8 text-center font-semibold tabular-nums">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(cartKey(item), item.quantity - 1)}
                  className="h-11 w-11 flex items-center justify-center hover:bg-white rounded-lg text-gray-700 transition-colors disabled:opacity-40"
                  disabled={item.quantity <= 1}
                  aria-label="تقليل"
                >
                  <Minus size={20} />
                </button>
              </div>

              <button onClick={() => removeFromCart(cartKey(item))} className="h-11 w-11 flex items-center justify-center text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors" title="حذف من السلة" aria-label="حذف من السلة">
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="shop-card mt-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">المجموع الفرعي:</span>
          <span className="font-semibold">{totalPrice.toLocaleString("en-US")} ج.م</span>
        </div>
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">الشحن:</span>
          <span className="font-semibold text-right">من {SHIPPING_FROM} ج.م حسب المنطقة<span className="block text-[11px] text-gray-500 font-normal">بيتحدد في صفحة الطلب حسب محافظتك ومنطقتك</span></span>
        </div>
        <div className="flex justify-between items-center mb-6 pt-4 border-t border-[color:var(--line)]">
          <span className="text-xl font-bold text-gray-800">الإجمالي (قبل الشحن):</span>
          <span key={totalPrice} className="pop price-main">{totalPrice.toLocaleString("en-US")} <span className="cur">ج.م</span></span>
        </div>
        {unpriced.length > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold mb-1">في السلة منتج سعره عند الطلب.</p>
            <p>شيله من السلة أو كلمنا على واتساب ونحدد السعر قبل إتمام الطلب.</p>
            <a href={waLink(`مرحباً، عايز أعرف سعر: ${unpriced.map((i) => i.description.split("|")[0]).join(" / ")}`)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 font-bold underline">اسأل عن السعر على واتساب</a>
          </div>
        ) : (
          <Link data-cta href="/checkout" className="btn-accent btn-lg w-full block text-center">إتمام الطلب</Link>
        )}
      </div>
    </div>
  );
}
