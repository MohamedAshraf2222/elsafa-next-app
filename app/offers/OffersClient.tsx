"use client";
import { useState } from "react";
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import Link from "next/link";
import offerData from "../../public/data/offers.json";
import { parsePrice, waLink, imgSrc } from "../lib/utils";

type OfferProduct = {
  id: number;
  original_id: number;
  category: string;
  description: string;
  price: string;
  images: string[];
  quantity: number;
};

export default function OffersClient() {
  // البيانات static فمش محتاجين useEffect
  const [items, setItems] = useState<OfferProduct[]>(offerData as OfferProduct[]);

  const increaseQuantity = (id: number) =>
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, quantity: item.quantity + 1 } : item)));

  const decreaseQuantity = (id: number) =>
    setItems((prev) =>
      prev.map((item) => (item.id === id && item.quantity > 1 ? { ...item, quantity: item.quantity - 1 } : item))
    );

  const removeItem = (id: number) => setItems((prev) => prev.filter((item) => item.id !== id));

  const totalPrice = items.reduce((sum, item) => sum + (parsePrice(item.price) || 0) * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const orderText =
    "أريد طلب العروض التالية:\n" +
    items.map((i) => `• ${i.description.split("|")[0]} × ${i.quantity}`).join("\n") +
    `\nالإجمالي: ${totalPrice.toLocaleString()} ج.م`;

  return (
    <div className="max-w-6xl mx-auto pb-32">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-gray-500 hover:text-[color:var(--forest)] transition-colors" aria-label="رجوع">
          <ArrowRight size={24} />
        </Link>
        <h1 className="text-3xl font-extrabold text-gray-800">العروض</h1>
      </div>

      {items.length === 0 ? (
        <div className="rise card text-center py-20">
          <h2 className="text-xl font-bold text-gray-600 mb-4">لا توجد منتجات في العرض حالياً</h2>
          <Link href="/" className="font-semibold hover:underline" style={{ color: "var(--forest)" }}>
            العودة للكتالوج
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, i) => (
            <div
              key={item.id}
              className="rise card p-4 flex flex-col"
              style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            >
              <div className="card-img grid grid-cols-2 gap-2 mb-4">
                {item.images.slice(0, 4).map((img, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-lg overflow-hidden h-32">
                    <img
                      src={imgSrc(img)}
                      alt={`${item.description} - ${idx}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>

              <div className="flex-grow">
                <span className="text-xs font-semibold px-2 py-1 rounded-full mb-2 inline-block text-white" style={{ background: "var(--forest)" }}>
                  {item.category}
                </span>
                <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2 text-sm leading-relaxed">
                  {item.description.split("|")[0]}
                </h3>
                <p className="text-xl font-bold price mb-4">
                  {item.price} <span className="text-sm text-gray-500 font-normal">ج.م</span>
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[color:var(--line)]">
                <div className="flex items-center gap-3 bg-[color:var(--stone)] rounded-lg p-1 border border-[color:var(--line)]">
                  <button onClick={() => increaseQuantity(item.id)} className="p-1 hover:bg-white rounded text-gray-600 transition-colors" aria-label="زيادة">
                    <Plus size={18} />
                  </button>
                  {/* key بيعمل pop صغير لما الكمية تتغير */}
                  <span key={item.quantity} className="pop w-6 text-center font-bold text-gray-800">{item.quantity}</span>
                  <button
                    onClick={() => decreaseQuantity(item.id)}
                    className="p-1 hover:bg-white rounded text-gray-600 transition-colors disabled:opacity-40"
                    disabled={item.quantity <= 1}
                    aria-label="تقليل"
                  >
                    <Minus size={18} />
                  </button>
                </div>

                <button
                  onClick={() => removeItem(item.id)}
                  className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                  title="حذف من العرض"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="slide-up fixed bottom-0 left-0 right-0 nav-glass border-t border-[color:var(--line)] p-4 z-50">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full text-white" style={{ background: "var(--forest)" }}>
                <ShoppingBag size={22} />
              </div>
              <div>
                <p className="text-gray-500 text-sm">إجمالي عدد المنتجات</p>
                <p className="font-bold text-lg text-gray-800">{totalCount} منتج</p>
              </div>
            </div>

            <div className="flex items-center gap-8">
              <div>
                <p className="text-gray-500 text-sm">المجموع الكلي</p>
                <p className="text-3xl font-extrabold price">
                  {totalPrice.toLocaleString()} <span className="text-lg text-gray-500 font-normal">ج.م</span>
                </p>
              </div>
              <a href={waLink(orderText)} target="_blank" rel="noopener noreferrer" className="btn-accent px-8 py-3 inline-block text-center">تأكيد الطلب عبر واتساب</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
