"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Share2, Download, MessageCircle, X, Loader2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import Invoice, { type InvoiceData } from "../components/Invoice";
import { SITE, waLink } from "../lib/utils";
import { PAYMENT_METHODS, SHIPPING_NOTE } from "../lib/order";

const governorates = [
  "القاهرة","الجيزة","الإسكندرية","القليوبية","الغربية","الدقهلية","الشرقية","المنوفية","كفر الشيخ","البحيرة",
  "دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط",
  "سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح",
];

export default function CheckoutPage() {
  const { cart, totalPrice, clearCart } = useCart();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", phone: "", gov: "الغربية", address: "", notes: "", payment: PAYMENT_METHODS[0] });
  const [order, setOrder] = useState<InvoiceData | null>(null);
  const [busy, setBusy] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (cart.length === 0 && !order) {
    return (
      <div className="rise text-center py-20">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">السلة فارغة</h2>
        <Link href="/" className="btn-primary px-6 py-3 inline-flex items-center gap-2"><ArrowRight size={20} /> تصفح المنتجات</Link>
      </div>
    );
  }

  const makeOrder = (): InvoiceData => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return {
      number: `ALS-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${Math.floor(1000 + Math.random() * 9000)}`,
      dateLabel: d.toLocaleString("ar-EG-u-nu-latn", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Cairo" }),
      customer: { name: form.name, phone: form.phone, gov: form.gov, address: form.address },
      items: cart.map((i) => ({ id: i.id, name: i.description.split("|")[0].trim(), code: `elsafa-${i.id}`, qty: i.quantity, price: i.price, image: i.image })),
      total: totalPrice,
      payment: form.payment,
    };
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setOrder(makeOrder());
    toast("تم تجهيز الفاتورة");
  };

  const textMessage = (o: InvoiceData) =>
    `طلب جديد من الموقع\nرقم الفاتورة: ${o.number}\nالاسم: ${o.customer.name}\nالتليفون: ${o.customer.phone}\nالمحافظة: ${o.customer.gov}\nالعنوان: ${o.customer.address}\n\nالمنتجات:\n` +
    o.items.map((i) => `• ${i.name} × ${i.qty} = ${(i.price * i.qty).toLocaleString()} ج.م`).join("\n") +
    `\n\nإجمالي المنتجات: ${o.total.toLocaleString()} ج.م\nالشحن: ${SHIPPING_NOTE}\nطريقة الدفع: ${o.payment}` + (form.notes ? `\n\nملاحظات: ${form.notes}` : "");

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
    if (!order) return;
    setBusy(true);
    try { download(await makeBlob(), `${order.number}.png`); toast("تم تنزيل صورة الفاتورة"); }
    catch { toast("تعذر إنشاء صورة الفاتورة", "error"); }
    finally { setBusy(false); }
  };

  const onShare = async () => {
    if (!order) return;
    setBusy(true);
    try {
      const blob = await makeBlob();
      const file = new File([blob], `${order.number}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `فاتورة ${order.number}`, text: `فاتورة طلب رقم ${order.number} - ${SITE.name}` });
      } else {
        // الكمبيوتر مبيدعمش مشاركة الصور: ننزّلها ونفتح واتساب
        download(blob, `${order.number}.png`);
        window.open(waLink(`مرحباً، دي فاتورة طلبي رقم ${order.number}`), "_blank");
        toast("اتنزلت الصورة، ابعتها في محادثة واتساب", "info");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("تعذر مشاركة الصورة", "error");
    } finally { setBusy(false); }
  };

  const onWhatsApp = () => order && window.open(waLink(textMessage(order)), "_blank");

  const finish = () => { clearCart(); setOrder(null); toast("تم تفريغ السلة، شكراً لك"); };

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="rise text-2xl md:text-3xl font-extrabold text-gray-800 mb-6">إتمام الطلب</h1>

      <div className="grid md:grid-cols-5 gap-6 items-start">
        <form onSubmit={submit} className="rise card p-6 md:col-span-3 space-y-4">
          <input className="field" required value={form.name} onChange={set("name")} placeholder="الاسم" />
          <input className="field" required value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="رقم التليفون" />
          <select className="field" value={form.gov} onChange={set("gov")} aria-label="المحافظة">
            {governorates.map((g) => <option key={g}>{g}</option>)}
          </select>
          <input className="field" required value={form.address} onChange={set("address")} placeholder="العنوان بالتفصيل" />
          <textarea className="field min-h-24" value={form.notes} onChange={set("notes")} placeholder="ملاحظات (اختياري)" />
          <fieldset className="space-y-2">
            <legend className="font-bold text-gray-800 mb-2">طريقة الدفع</legend>
            {PAYMENT_METHODS.map((m) => (
              <label key={m} className="flex items-center gap-3 rounded-xl border border-[color:var(--line)] px-4 py-3 cursor-pointer">
                <input type="radio" name="payment" value={m} checked={form.payment === m} onChange={set("payment")} />
                <span className="text-gray-700">{m}</span>
              </label>
            ))}
            {form.payment !== PAYMENT_METHODS[0] && <p className="text-sm text-gray-500">هنبعتلك بيانات التحويل على واتساب بعد تأكيد الطلب. متحوّلش أي مبلغ قبل التأكيد.</p>}
          </fieldset>
          <button type="submit" className="btn-accent w-full py-3.5 text-lg">إنشاء الفاتورة</button>
          <p className="text-sm text-gray-500">هتظهر فاتورة بصورة، وتقدر تبعتها على واتساب أو تنزّلها.</p>
        </form>

        <aside className="rise card p-6 md:col-span-2" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="font-bold text-lg text-gray-800 mb-4">ملخص الطلب</h2>
          <ul className="divide-y divide-[color:var(--line)] mb-4">
            {cart.map((i) => (
              <li key={i.id} className="py-3 flex justify-between gap-3 text-sm">
                <span className="text-gray-700 line-clamp-2">{i.description.split("|")[0]} × {i.quantity}</span>
                <span className="font-semibold shrink-0">{(i.price * i.quantity).toLocaleString()}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between text-sm py-3 border-t border-[color:var(--line)]">
            <span className="text-gray-600">الشحن</span>
            <span className="font-semibold">{SHIPPING_NOTE}</span>
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-[color:var(--line)]">
            <span className="font-bold text-gray-800">الإجمالي (قبل الشحن)</span>
            <span className="text-2xl font-extrabold price">{totalPrice.toLocaleString()} ج.م</span>
          </div>
          <Link href="/cart" className="block text-center mt-4 text-sm font-semibold hover:underline" style={{ color: "var(--brass)" }}>تعديل السلة</Link>
        </aside>
      </div>

      {/* نافذة الفاتورة */}
      {order && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <div className="rise bg-white rounded-3xl p-4 w-full max-w-md relative my-4">
              <button onClick={() => setOrder(null)} aria-label="إغلاق" className="absolute top-3 left-3 p-2 text-gray-500 hover:text-gray-800"><X size={22} /></button>
              <h2 className="font-extrabold text-lg text-gray-800 text-center mb-3">فاتورة الطلب</h2>

              <div className="overflow-x-auto flex justify-center">
                <Invoice ref={invoiceRef} data={order} />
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
    </div>
  );
}
