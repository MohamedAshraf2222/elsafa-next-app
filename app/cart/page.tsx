"use client";
import { useEffect, useRef, useState } from "react";
import { cartKey, useCart, type CartItem } from "../context/CartContext";
import { Trash2, Plus, Minus, ArrowRight, MessageCircle, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { fmtPrice, imgSrc, PRICE_ON_REQUEST, waLink } from "../lib/utils";
import { SHIPPING_FROM } from "../lib/shop-config";
import { checkCoupon } from "../checkout/actions";
import SmartImg from "../components/SmartImg";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, addToCart, totalPrice } = useCart();
  // سلة محفوظة من قبل ممكن يكون فيها منتج من غير سعر — بنوقّف الإتمام بدل ما الطلب يترفض في الآخر
  const unpriced = cart.filter((i) => !(i.price > 0));

  // ===== كود الخصم: بيتحقق منه على السيرفر، وبيتنقل مع الطلب لصفحة الدفع =====
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const applyCoupon = async () => {
    const word = code.trim();
    if (!word) return;
    setCouponBusy(true);
    const r = await checkCoupon(word, totalPrice);
    setCouponBusy(false);
    if (r.ok) {
      setApplied({ code: r.code, discount: r.discount });
      setCouponMsg(`تم تطبيق الخصم: ${r.discount.toLocaleString("en-US")} ج.م`);
    } else {
      setApplied(null);
      setCouponMsg(r.error);
    }
  };

  // السلة اتغيرت؟ الخصم بيتحسب من جديد على الإجمالي الجديد، ولو مبقاش صالح بيتشال
  const lastTotal = useRef(totalPrice);
  useEffect(() => {
    if (lastTotal.current === totalPrice) return;
    lastTotal.current = totalPrice;
    if (!applied) return;
    let cancelled = false;
    (async () => {
      const r = await checkCoupon(applied.code, totalPrice);
      if (cancelled) return;
      if (r.ok) { setApplied({ code: r.code, discount: r.discount }); setCouponMsg(`تم تحديث الخصم: ${r.discount.toLocaleString("en-US")} ج.م`); }
      else { setApplied(null); setCouponMsg(`الخصم اتشال: ${r.error}`); }
    })();
    return () => { cancelled = true; };
  }, [totalPrice, applied]);

  const discount = applied?.discount ?? 0;
  const payable = Math.max(0, totalPrice - discount);

  // ===== تراجع بعد الحذف: بنحتفظ بالسطر اللي اتشال ونرجّعه بنفس الكمية =====
  const [undo, setUndo] = useState<CartItem | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearUndoTimer = () => { if (undoTimer.current) { clearTimeout(undoTimer.current); undoTimer.current = null; } };
  useEffect(() => clearUndoTimer, []);
  const remove = (item: CartItem) => {
    clearUndoTimer();
    setUndo(item);
    removeFromCart(cartKey(item));
    undoTimer.current = setTimeout(() => setUndo(null), 10000);
  };
  const undoRemove = () => {
    if (!undo) return;
    const { quantity, ...rest } = undo;
    addToCart(rest);
    if (quantity > 1) updateQuantity(cartKey(undo), quantity);
    clearUndoTimer();
    setUndo(null);
  };

  // ===== رسالة واتساب: نفس صيغة الطلب المستخدمة في صفحة الدفع =====
  const waText = () => {
    const lines = cart.map((i) => `• ${i.description.split("|")[0].trim()}${i.color ? ` — اللون: ${i.color}` : ""} × ${i.quantity} = ${(i.price * i.quantity).toLocaleString("en-US")} ج.م`).join("\n");
    return `مرحباً، عايز أطلب:\n${lines}\n\nإجمالي المنتجات: ${totalPrice.toLocaleString("en-US")} ج.م` +
      (discount > 0 ? `\nخصم (${applied?.code}): -${discount.toLocaleString("en-US")} ج.م\nالإجمالي بعد الخصم: ${payable.toLocaleString("en-US")} ج.م` : "");
  };

  if (cart.length === 0) {
    return (
      <div className="rise text-center py-20">
        <h2 className="sec-title text-2xl font-bold text-gray-700 mb-4">سلة المشتريات فارغة</h2>
        <p className="text-gray-500 mb-8">لم تقم بإضافة أي منتجات حتى الآن.</p>
        <Link href="/" className="btn-primary btn-md inline-flex items-center gap-2">
          <ArrowRight size={20} />
          تصفح المنتجات
        </Link>
      </div>
    );
  }

  const checkoutHref = applied ? `/checkout?coupon=${encodeURIComponent(applied.code)}` : "/checkout";

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="page-h1 text-2xl font-extrabold text-gray-800">سلة المشتريات</h1>
        <Link href="/products" className="page-sub shrink-0 text-sm font-bold hover:underline" style={{ color: "var(--forest)" }}>متابعة التسوق ←</Link>
      </div>

      {/* شريط التراجع: بيظهر بعد الحذف ويفضل ١٠ ثواني */}
      {undo && (
        <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[color:var(--line)] bg-white px-4 py-3">
          <span className="min-w-0 truncate text-sm font-semibold text-gray-700">اتشال «{undo.description.split("|")[0]}» من السلة</span>
          <button type="button" onClick={undoRemove} className="shrink-0 rounded-lg px-3 py-2 text-sm font-extrabold underline" style={{ color: "var(--forest)" }}>تراجع</button>
        </div>
      )}

      <div className="shop-card">
        <div className="divide-y divide-[color:var(--line)]">
          {cart.map((item, i) => (
            <div
              key={cartKey(item)}
              className="rise p-3 sm:p-4 flex items-start gap-3 sm:gap-4 sm:items-center"
              style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            >
              {/* سطر الفاتورة: الصورة على جنب والبيانات كلها في نفس الصف جمبها */}
              <div className="relative w-[76px] h-[76px] sm:w-24 sm:h-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                <SmartImg
                  src={imgSrc(item.image)}
                  alt={item.description}
                  sizes="(max-width: 639px) 76px, 96px"
                  quality={90}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 text-right">
                <h3 className="font-semibold text-gray-800 text-[14px] sm:text-base leading-snug">{item.description.split("|")[0]}</h3>
                {item.color && <p className="mt-0.5 text-[12px] sm:text-[13px] font-semibold text-gray-500">اللون: <span className="text-gray-800">{item.color}</span></p>}

                {/* السعر + إجمالي السطر + الكمية: بيلفّوا سطر تاني لو المساحة ضيقة، ومش بيتقصّوا */}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="price-card price-card-sm">
                    {item.price > 0 ? <>{fmtPrice(item.price)} <span className="cur">ج.م</span></> : PRICE_ON_REQUEST}
                  </span>
                  {item.price > 0 && (
                    <span className="text-[12px] sm:text-[13px] font-semibold text-gray-600 tabular-nums">
                      {item.quantity} × {fmtPrice(item.price)} = <b className="text-gray-900">{fmtPrice(item.price * item.quantity)} ج.م</b>
                    </span>
                  )}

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
                </div>
              </div>

              <button onClick={() => remove(item)} className="h-11 w-11 shrink-0 self-start sm:self-center flex items-center justify-center text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors" title="حذف من السلة" aria-label="حذف من السلة">
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="shop-card mt-6 p-6">
        {/* كود الخصم */}
        <div className="mb-5">
          <label htmlFor="cart-coupon" className="mb-1.5 block text-[13px] font-bold text-gray-700">كود الخصم</label>
          <div className="flex items-stretch gap-2">
            <input
              id="cart-coupon"
              value={code}
              onChange={(e) => { setCode(e.target.value); setCouponMsg(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
              placeholder="كود الخصم"
              aria-label="كود الخصم"
              className="field min-w-0 flex-1"
            />
            {applied ? (
              <button type="button" onClick={() => { setApplied(null); setCouponMsg(null); setCode(""); }}
                className="shrink-0 rounded-xl border border-[color:var(--line)] px-4 text-sm font-bold text-gray-700 hover:bg-gray-50">إزالة</button>
            ) : (
              <button type="button" onClick={applyCoupon} disabled={couponBusy || !code.trim()}
                className="btn-primary btn-sm shrink-0 disabled:opacity-60 inline-flex items-center gap-1.5">
                {couponBusy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} تطبيق
              </button>
            )}
          </div>
          {couponMsg && <p className={`mt-2 text-[13px] font-semibold ${applied ? "text-emerald-700" : "text-red-700"}`}>{couponMsg}</p>}
        </div>

        <div className="border-t border-[color:var(--line)] pt-4">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-600">المجموع الفرعي:</span>
            <span className="font-semibold tabular-nums">{totalPrice.toLocaleString("en-US")} ج.م</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between items-center mb-3">
              <span className="text-gray-600">خصم ({applied?.code}):</span>
              <span className="font-semibold tabular-nums text-emerald-700">- {discount.toLocaleString("en-US")} ج.م</span>
            </div>
          )}
          <div className="flex justify-between items-center mb-4">
            <span className="text-gray-600">الشحن:</span>
            <span className="font-semibold text-right">من {SHIPPING_FROM} ج.م حسب المنطقة<span className="block text-[11px] text-gray-500 font-normal">بيتحدد في صفحة الطلب حسب محافظتك ومنطقتك</span></span>
          </div>
          <div className="flex justify-between items-center mb-6 pt-4 border-t border-[color:var(--line)]">
            <span className="text-xl font-bold text-gray-800">الإجمالي (قبل الشحن):</span>
            <span key={payable} className="pop price-main">{payable.toLocaleString("en-US")} <span className="cur">ج.م</span></span>
          </div>
        </div>

        {unpriced.length > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold mb-1">في السلة منتج سعره عند الطلب.</p>
            <p>شيله من السلة أو كلمنا على واتساب ونحدد السعر قبل إتمام الطلب.</p>
            <a href={waLink(`مرحباً، عايز أعرف سعر: ${unpriced.map((i) => i.description.split("|")[0]).join(" / ")}`)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 font-bold underline">اسأل عن السعر على واتساب</a>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <Link data-cta href={checkoutHref} className="btn-accent btn-lg w-full block text-center">إتمام الطلب</Link>
            <a href={waLink(waText())} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[14px] font-extrabold text-white transition-colors hover:brightness-95" style={{ background: "#1faa54" }}>
              <MessageCircle size={18} /> اطلب على واتساب
            </a>
          </div>
        )}

        <Link href="/products" className="mt-4 block text-center text-sm font-semibold hover:underline" style={{ color: "var(--forest)" }}>متابعة التسوق</Link>
      </div>
    </div>
  );
}
