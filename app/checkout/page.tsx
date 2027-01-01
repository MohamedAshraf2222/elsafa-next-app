"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Share2, Download, MessageCircle, X, Loader2, AlertCircle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import Invoice, { type InvoiceData } from "../components/Invoice";
import { SITE, waLink } from "../lib/utils";
import { areasOf, GOVERNORATES, needsArea, PAYMENT_METHODS, paymentNote, shippingFor, SHIPPING_FROM, type PaymentKey } from "../lib/shop-config";
import { checkCoupon, createOrder, markOrderSent } from "./actions";
import { SHIPPING_AGREED, type PlacedOrder } from "../lib/order";
import { orderMessage } from "../lib/order-text";

const govLabel = (n: number | null) => (n === null ? SHIPPING_AGREED : n === 0 ? "مجاني" : `${n.toLocaleString("en-US")} ج.م`);

export default function CheckoutPage() {
  const { cart, totalPrice, clearCart } = useCart();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", phone: "", gov: "", area: "", address: "", email: "", notes: "", payment: "cod" as PaymentKey });
  const [placed, setPlaced] = useState<PlacedOrder | null>(null); // الطلب المسجّل على السيرفر
  const [open, setOpen] = useState(false); // نافذة الفاتورة بعد التأكيد
  const [previewOpen, setPreviewOpen] = useState(false); // معاينة الفاتورة قبل التأكيد
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);
  // مفيش أي خانة إجبارية في الصفحة: العميل يقدر يبعت الطلب وهو فاضي.
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };
  // المحافظة اتغيرت؟ المنطقة بتتصفّر، لأن مناطق كل محافظة غير التانية
  const setGov = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gov = e.target.value;
    setForm((f) => ({ ...f, gov, area: "" }));
  };
  // كود الخصم اللي اتطبق في السلة بيوصل هنا في الرابط (?coupon=) — بنطبقه تلقائيًا مرة واحدة.
  // بنستنى لحد ما السلة تتحمّل من المتصفح، لأن الحساب على إجمالي صفر بيرجّع «السلة فاضية».
  const couponFromUrl = useRef(false);
  useEffect(() => {
    if (couponFromUrl.current || cart.length === 0) return;
    const fromUrl = new URLSearchParams(window.location.search).get("coupon");
    if (!fromUrl) return;
    couponFromUrl.current = true;
    setCoupon(fromUrl);
    (async () => {
      const r = await checkCoupon(fromUrl, totalPrice);
      if (r.ok) { setApplied({ code: r.code, discount: r.discount }); setCouponMsg("تم تطبيق الخصم: " + r.discount.toLocaleString("en-US") + " ج.م"); }
      else setCouponMsg(r.error);
    })();
  }, [cart.length, totalPrice]);

  // السلة اتغيرت؟ الخصم القديم مبقاش صح — بنعيد حسابه على الإجمالي الجديد بدل ما يفضل راكب غلط
  const cartTotalRef = useRef(totalPrice);
  useEffect(() => {
    if (cartTotalRef.current === totalPrice) return;
    cartTotalRef.current = totalPrice;
    const code = applied?.code;
    if (!code) return;
    let cancel = false;
    (async () => {
      const r = await checkCoupon(code, totalPrice);
      if (cancel) return;
      if (r.ok) { setApplied({ code: r.code, discount: r.discount }); setCouponMsg("تم تحديث الخصم: " + r.discount.toLocaleString("en-US") + " ج.م"); }
      else { setApplied(null); setCouponMsg("الخصم اتشال: " + r.error); }
    })();
    return () => { cancel = true; };
  }, [totalPrice, applied?.code]);

  if (cart.length === 0 && !placed) {
    return (
      <div className="rise text-center py-20">
        <h2 className="sec-title text-2xl font-bold text-gray-700 mb-4">السلة فارغة</h2>
        <Link href="/" className="btn-primary btn-md inline-flex items-center gap-2"><ArrowRight size={20} /> تصفح المنتجات</Link>
      </div>
    );
  }

  const shipping = shippingFor(form.gov, form.area);
  // مناطق المحافظة اللي العميل ممكن يختار منها. لو المحافظة كلها بسعر واحد مفيش اختيار أصلًا.
  const areaChoices = areasOf(form.gov);
  const areaRequired = needsArea(form.gov);
  // السعر مبيظهرش غير لما المنطقة تتحدد، ومبنخترعش سعر في النص
  // قبل ما يختار محافظة بنقول «من أقل سعر» بدل «يُحسب بعد تأكيد الطلب»:
  // السلة بتوعد برقم والطلب مينفعش يسحبه في لحظة التأكيد.
  const shippingText = !form.gov
    ? `من ${SHIPPING_FROM.toLocaleString("en-US")} ج.م`
    : areaRequired && !form.area ? "اختار المنطقة" : govLabel(shipping);
  const shippingHint = !form.gov ? "حسب المحافظة والمنطقة" : "";

  // الفاتورة بتتبني من الطلب اللي رجع من السيرفر (رقم وأسعار من قاعدة البيانات)
  const invoiceOf = (o: PlacedOrder): InvoiceData => ({
    number: o.number,
    dateLabel: new Date(o.createdAt).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Cairo" }),
    customer: o.customer,
    items: o.items.map((i) => ({
      id: i.id, name: i.name, code: `elsafa-${i.id}`, qty: i.qty, price: i.price,
      image: cart.find((c) => c.id === i.id && (c.color ?? "") === (i.color ?? ""))?.image ?? "",
      color: i.color,
    })),
    subtotal: o.subtotal,
    discount: o.discount,
    couponCode: o.couponCode,
    shipping: o.shipping,
    paymentLabel: PAYMENT_METHODS[o.payment],
    paymentNote: paymentNote(o.payment),
    total: o.total,
  });

  // معاينة الفاتورة قبل التأكيد: نفس شكل الفاتورة اللي هتتسجل، بس من بيانات الفورم والسلة الحالية.
  // الرقم لسه مش موجود (بيتعمل على السيرفر)، فبنكتب «معاينة» بدل رقم مزيّف.
  const previewData: InvoiceData = {
    number: "معاينة",
    dateLabel: new Date().toLocaleString("ar-EG-u-nu-latn", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Cairo" }),
    customer: { name: form.name || "—", phone: form.phone || "—", gov: form.gov || "—", area: form.area, address: form.address || "—" },
    items: cart.map((i) => ({
      id: i.id, name: i.description.split("|")[0].trim(), code: `elsafa-${i.id}`,
      qty: i.quantity, price: i.price, image: i.image, color: i.color,
    })),
    subtotal: totalPrice,
    discount: applied?.discount ?? 0,
    couponCode: applied?.code ?? null,
    shipping,
    paymentLabel: PAYMENT_METHODS[form.payment],
    paymentNote: paymentNote(form.payment),
    total: Math.max(0, totalPrice + (shipping ?? 0) - (applied?.discount ?? 0)),
  };

  const textMessage = (o: PlacedOrder) => orderMessage(o, form.notes);

  // نص احتياطي لو السيرفر وقع: نفس الرسالة من السلة اللي في المتصفح
  const fallbackText = () =>
    `طلب جديد من الموقع\nالاسم: ${form.name}\nالتليفون: ${form.phone}\nالمحافظة: ${form.gov}${form.area ? ` — ${form.area}` : ""}\nالعنوان: ${form.address}\n\nالمنتجات:\n` +
    cart.map((i) => `• ${i.description.split("|")[0].trim()}${i.color ? ` — اللون: ${i.color}` : ""} × ${i.quantity} = ${(i.price * i.quantity).toLocaleString("en-US")} ج.م`).join("\n") +
    `\n\nإجمالي المنتجات: ${totalPrice.toLocaleString("en-US")} ج.م` +
    (applied && applied.discount > 0 ? `\nخصم (${applied.code}): -${applied.discount.toLocaleString("en-US")} ج.م` : "") +
    `\nالشحن: ${shipping === null ? SHIPPING_AGREED : `${shipping.toLocaleString("en-US")} ج.م`}\nالإجمالي: ${Math.max(0, totalPrice + (shipping ?? 0) - (applied?.discount ?? 0)).toLocaleString("en-US")} ج.م\nطريقة الدفع: ${PAYMENT_METHODS[form.payment]}` +
    (form.notes ? `\n\nملاحظات: ${form.notes}` : "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (placed) { setOpen(true); return; } // الطلب اتسجل قبل كده، منعملش واحد تاني
    setBusy(true);
    setError(null);
    try {
      const res = await createOrder({
        customer: { name: form.name, phone: form.phone, gov: form.gov, area: form.area.trim() || undefined, address: form.address, email: form.email.trim() || undefined },
        notes: form.notes,
        payment: form.payment,
        items: cart.map((i) => ({ id: i.id, qty: i.quantity, color: i.color })),
        expectedSubtotal: totalPrice,
        coupon: applied?.code,
      });
      if (res.ok) {
        setPlaced(res.order);
        setOpen(true);
        toast(`تم تسجيل الطلب رقم ${res.order.number}`);
      } else {
        setError(res.error);
        toast(res.error, "error");
      }
    } catch {
      setError("مقدرناش نسجل الطلب. ابعتّه على واتساب وهنظبطه من عندنا.");
      toast("مقدرناش نسجل الطلب", "error");
    } finally {
      setBusy(false);
    }
  };

  // الصورة بتتعمل من الفاتورة الظاهرة، والمكتبة بتتحمل وقت الاستخدام بس (مش بتتقل الموقع)
  const makeBlob = async () => {
    const { toBlob } = await import("html-to-image");
    const blob = await toBlob(invoiceRef.current!, { pixelRatio: 2, cacheBust: true, backgroundColor: "#ffffff" });
    if (!blob) throw new Error("no blob");
    return blob;
  };

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const onDownload = async () => {
    if (!placed) return;
    setBusy(true);
    try { download(await makeBlob(), `${placed.number}.png`); toast("تم تنزيل صورة الفاتورة"); }
    catch { toast("تعذر إنشاء صورة الفاتورة", "error"); }
    finally { setBusy(false); }
  };

  const onShare = async () => {
    if (!placed) return;
    setBusy(true);
    try {
      const blob = await makeBlob();
      const file = new File([blob], `${placed.number}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `فاتورة ${placed.number}`, text: `فاتورة طلب رقم ${placed.number} - ${SITE.name}` });
      } else {
        // الكمبيوتر مبيدعمش مشاركة الصور: ننزّلها ونفتح واتساب
        download(blob, `${placed.number}.png`);
        window.open(waLink(`مرحباً، دي فاتورة طلبي رقم ${placed.number}`), "_blank");
        toast("اتنزلت الصورة، ابعتها في محادثة واتساب", "info");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("تعذر مشاركة الصورة", "error");
    } finally { setBusy(false); }
  };

  // بنفتح واتساب الأول (عشان المتصفح ميمنعش النافذة) وبعدين بنعلّم الطلب إنه خرج
  const onWhatsApp = () => {
    if (!placed) return;
    window.open(waLink(textMessage(placed)), "_blank");
    markOrderSent(placed.id, placed.number).catch(() => {});
  };

  const finish = () => { clearCart(); setPlaced(null); setOpen(false); setError(null); toast("تم تفريغ السلة، شكراً لك"); };

  return (
    <div className="max-w-5xl mx-auto pb-24 md:pb-0">
      <h1 className="page-h1 rise text-2xl md:text-3xl font-extrabold text-gray-800 mb-6">إتمام الطلب</h1>

      <div className="grid md:grid-cols-5 gap-6 items-start">
        <form id="checkout-form" onSubmit={submit} noValidate className="rise shop-card p-6 md:col-span-3 space-y-4 order-2 md:order-1">
          <div>
            <label htmlFor="co-name" className="mb-1.5 block text-[13px] font-bold text-gray-700">الاسم</label>
            <input id="co-name" autoComplete="name" className="field" value={form.name} onChange={set("name")} placeholder="الاسم" aria-label="الاسم" />
          </div>
          <div>
            <label htmlFor="co-phone" className="mb-1.5 block text-[13px] font-bold text-gray-700">رقم التليفون</label>
            <input id="co-phone" autoComplete="tel" className="field" value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="رقم التليفون" aria-label="رقم التليفون" />
          </div>
          <div>
            <label htmlFor="co-gov" className="mb-1.5 block text-[13px] font-bold text-gray-700">المحافظة</label>
            <select id="co-gov" autoComplete="address-level1" className="field" value={form.gov} onChange={setGov} aria-label="المحافظة">
              <option value="">اختار المحافظة</option>
              {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          {areaRequired && (
            <div>
              <label htmlFor="co-area" className="mb-1.5 block text-[13px] font-bold text-gray-700">المنطقة</label>
              <select id="co-area" className="field" value={form.area} onChange={set("area")} aria-label="المنطقة" aria-describedby="hint-area">
                <option value="">اختار المنطقة</option>
                {areaChoices.map((a) => <option key={a.area}>{a.area}</option>)}
              </select>
              <p id="hint-area" className="mt-1.5 text-[12.5px] text-gray-500">سعر الشحن بيختلف جوه المحافظة، فاختار منطقتك عشان يتحسب صح.</p>
            </div>
          )}
          <div>
            <label htmlFor="co-address" className="mb-1.5 block text-[13px] font-bold text-gray-700">العنوان بالتفصيل</label>
            <input id="co-address" autoComplete="street-address" className="field" value={form.address} onChange={set("address")} placeholder="العنوان بالتفصيل" aria-label="العنوان بالتفصيل" />
          </div>
          <div>
            <label htmlFor="co-email" className="mb-1.5 block text-[13px] font-bold text-gray-700">الإيميل (اختياري)</label>
            <input id="co-email" className="field" value={form.email} onChange={set("email")} type="email" inputMode="email" dir="ltr" autoComplete="email"
              placeholder="الإيميل (اختياري)" aria-label="الإيميل (اختياري)" aria-describedby="hint-email" />
            <p id="hint-email" className="mt-1.5 text-[12.5px] text-gray-500">لو كتبت إيميلك، هيوصلك تأكيد الطلب عليه.</p>
          </div>
          <label htmlFor="co-notes" className="mb-1.5 block text-[13px] font-bold text-gray-700">ملاحظات (اختياري)</label>
          <textarea id="co-notes" className="field min-h-24" value={form.notes} onChange={set("notes")} placeholder="ملاحظات (اختياري)" aria-label="ملاحظات (اختياري)" />
          <fieldset className="space-y-2">
            <legend className="font-bold text-gray-800 mb-2">طريقة الدفع</legend>
            {(Object.keys(PAYMENT_METHODS) as PaymentKey[]).map((k) => (
              <label key={k} className="flex items-center gap-3 rounded-xl border border-[color:var(--line)] px-4 py-3 cursor-pointer">
                <input type="radio" name="payment" value={k} checked={form.payment === k} onChange={set("payment")} />
                <span className="text-gray-700">{PAYMENT_METHODS[k]}</span>
              </label>
            ))}
            {form.payment !== "cod" && <p className="text-sm text-gray-500">{paymentNote(form.payment)}. متحوّلش أي مبلغ قبل التأكيد.</p>}
          </fieldset>

          {error && (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 text-amber-900 p-3 text-sm space-y-2">
              <p className="flex items-start gap-2"><AlertCircle size={18} className="shrink-0 mt-0.5" /> {error}</p>
              <a href={waLink(fallbackText())} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold underline">
                <MessageCircle size={16} /> ابعت الطلب على واتساب
              </a>
            </div>
          )}

          <button data-cta type="submit" disabled={busy} className="btn-accent btn-lg w-full disabled:opacity-60 inline-flex items-center justify-center gap-2">
            {busy && <Loader2 size={20} className="animate-spin" />}
            {placed ? "عرض الفاتورة" : busy ? "جاري تسجيل الطلب..." : "تأكيد الطلب"}
          </button>
          {!placed && (
            <button type="button" onClick={() => setPreviewOpen(true)} className="w-full rounded-full border border-[color:var(--line)] bg-white py-3 font-bold text-[color:var(--forest)] hover:bg-[color:var(--stone)]">
              معاينة الفاتورة قبل التأكيد
            </button>
          )}
          <p className="text-sm text-gray-500">
            {placed ? `الطلب رقم ${placed.number} اتسجل. لو عايز تطلب حاجة تانية، أفرّغ السلة وابدأ من جديد.` : "هيتسجل طلبك برقم فاتورة، وتقدر تبعته على واتساب أو تنزّله."}
          </p>
        </form>

        <aside className="rise shop-card p-6 md:col-span-2 order-1 md:order-2" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="font-bold text-lg text-gray-800 mb-4">ملخص الطلب</h2>
          <ul className="divide-y divide-[color:var(--line)] mb-4">
            {cart.map((i) => (
              <li key={`${i.id}|${i.color ?? ""}`} className="py-3 flex justify-between gap-3 text-sm">
                <span className="text-gray-700 line-clamp-2">{i.description.split("|")[0]}{i.color ? ` — ${i.color}` : ""} × {i.quantity}</span>
                <span className="font-semibold shrink-0">{(i.price * i.quantity).toLocaleString("en-US")}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 py-3 border-t border-[color:var(--line)]">
            <input value={coupon} onChange={(e) => { const v = e.target.value.toUpperCase(); setCoupon(v); setCouponMsg(null); if (applied && v.trim() !== applied.code) setApplied(null); }} placeholder="كود الخصم" dir="ltr" className="adm-field flex-1 text-center uppercase tracking-wide" aria-label="كود الخصم" />
            <button type="button" data-cta disabled={couponBusy || !coupon.trim()} className="btn-primary btn-sm shrink-0"
              onClick={async () => {
                setCouponBusy(true);
                const r = await checkCoupon(coupon, totalPrice);
                setCouponBusy(false);
                if (r.ok) { setApplied({ code: r.code, discount: r.discount }); setCouponMsg("تم تطبيق الخصم: " + r.discount.toLocaleString("en-US") + " ج.م"); }
                else { setApplied(null); setCouponMsg(r.error); }
              }}>
              {couponBusy ? "..." : "طبّق"}
            </button>
          </div>
          {couponMsg && <p className={"pb-2 text-[12.5px] " + (applied ? "text-emerald-700" : "text-red-700")}>{couponMsg}</p>}
          {applied && (
            <div className="flex justify-between text-sm py-1">
              <span className="text-gray-600">خصم ({applied.code})</span>
              <span className="font-semibold text-emerald-700">- {applied.discount.toLocaleString("en-US")} ج.م</span>
            </div>
          )}
          <div className="flex justify-between text-sm py-3 border-t border-[color:var(--line)]">
            <span className="text-gray-600">الشحن</span>
            <span className="font-semibold text-right">
              {shippingText}
              {shippingHint && <span className="block text-[11.5px] text-gray-500 font-normal">{shippingHint}</span>}
            </span>
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-[color:var(--line)]">
            <span className="font-bold text-gray-800">الإجمالي {shipping === null ? "(قبل الشحن)" : ""}</span>
            <span className="price-main">{Math.max(0, totalPrice + (shipping ?? 0) - (applied?.discount ?? 0)).toLocaleString("en-US")} <span className="cur">ج.م</span></span>
          </div>
          <Link href="/cart" className="block text-center mt-4 text-sm font-semibold hover:underline" style={{ color: "var(--brass-ink)" }}>تعديل السلة</Link>
        </aside>
      </div>

      {/* شريط سفلي ثابت على الموبايل: الإجمالي وزر التأكيد في وش العميل طول الوقت */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[color:var(--line)] bg-white/95 px-4 py-3 backdrop-blur md:hidden"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}>
        <div className="flex items-center justify-between gap-3">
          <div className="leading-tight">
            <p className="text-[11.5px] font-semibold text-gray-500">الإجمالي {shipping === null ? "(قبل الشحن)" : ""}</p>
            <p className="text-[17px] font-extrabold tabular-nums" style={{ color: "var(--forest)" }}>
              {Math.max(0, totalPrice + (shipping ?? 0) - (applied?.discount ?? 0)).toLocaleString("en-US")} <span className="text-[12px] font-semibold text-gray-500">ج.م</span>
            </p>
          </div>
          <button data-cta type="submit" form="checkout-form" disabled={busy}
            className="btn-accent btn-md inline-flex shrink-0 items-center justify-center gap-2 disabled:opacity-60">
            {busy ? <Loader2 size={18} className="animate-spin" /> : null}
            {placed ? "عرض الفاتورة" : "تأكيد الطلب"}
          </button>
        </div>
      </div>

      {/* نافذة الفاتورة */}
      {placed && open && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-2">
            <div className="rise bg-white rounded-3xl p-4 w-full max-w-md relative my-4">
              <button onClick={() => setOpen(false)} aria-label="إغلاق" className="absolute top-3 left-3 p-2 text-gray-500 hover:text-gray-800"><X size={22} /></button>
              <h2 className="font-extrabold text-lg text-gray-800 text-center mb-3">فاتورة الطلب</h2>

              <div className="overflow-x-auto flex justify-center -mx-4">
                <Invoice ref={invoiceRef} data={invoiceOf(placed)} />
              </div>

              <div className="mt-4 space-y-3">
                <button onClick={onShare} disabled={busy} className="w-full rounded-full py-3.5 font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#1c1f1d" }}>
                  {busy ? <Loader2 size={20} className="animate-spin" /> : <Share2 size={20} />} مشاركة الصورة (واتساب)
                </button>
                <button onClick={onDownload} disabled={busy} className="w-full rounded-full py-3.5 font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60 btn-accent">
                  <Download size={20} /> تنزيل صورة الفاتورة
                </button>
                <button onClick={onWhatsApp} className="w-full rounded-full py-3.5 font-bold text-white flex items-center justify-center gap-2" style={{ background: "#128c6a" }}>
                  <MessageCircle size={20} /> إرسال الطلب على واتساب
                </button>
                <button onClick={finish} className="w-full text-sm font-semibold text-gray-500 hover:text-gray-800 pt-1">تم الإرسال، أفرّغ السلة</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* نافذة المعاينة: نفس الفاتورة بالظبط، من غير أي تسجيل للطلب */}
      {previewOpen && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true" aria-label="معاينة الفاتورة">
          <div className="min-h-full flex items-start justify-center p-2">
            <div className="rise bg-white rounded-3xl p-4 w-full max-w-md relative my-4">
              <button onClick={() => setPreviewOpen(false)} aria-label="إغلاق" className="absolute top-3 left-3 p-2 text-gray-500 hover:text-gray-800"><X size={22} /></button>
              <h2 className="font-extrabold text-lg text-gray-800 text-center mb-1">معاينة الفاتورة</h2>
              <p className="mb-3 text-center text-[12.5px] text-gray-500">دي معاينة بس — الطلب لسه ماتسجلش. رقم الفاتورة بيتحدد بعد التأكيد.</p>
              <div className="overflow-x-auto flex justify-center -mx-4">
                <Invoice data={previewData} />
              </div>
              <button onClick={() => setPreviewOpen(false)} className="btn-accent btn-lg w-full mt-4">رجوع للتأكيد</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
