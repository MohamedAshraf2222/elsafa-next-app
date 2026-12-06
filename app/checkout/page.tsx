"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { waLink } from "../lib/utils";

const governorates = [
  "القاهرة","الجيزة","الإسكندرية","القليوبية","الغربية","الدقهلية","الشرقية","المنوفية","كفر الشيخ","البحيرة",
  "دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط",
  "سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح",
];

export default function CheckoutPage() {
  const { cart, totalPrice } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", gov: "الغربية", address: "", notes: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (cart.length === 0) {
    return (
      <div className="rise text-center py-20">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">السلة فارغة</h2>
        <Link href="/" className="btn-primary px-6 py-3 inline-flex items-center gap-2"><ArrowRight size={20} /> تصفح المنتجات</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = cart.map((i) => `• ${i.description.split("|")[0]} × ${i.quantity} = ${(i.price * i.quantity).toLocaleString()} ج.م`);
    const text =
      `طلب جديد من الموقع\n` +
      `الاسم: ${form.name}\nالتليفون: ${form.phone}\nالمحافظة: ${form.gov}\nالعنوان: ${form.address}\n\n` +
      `المنتجات:\n${lines.join("\n")}\n\nالإجمالي: ${totalPrice.toLocaleString()} ج.م` +
      (form.notes ? `\n\nملاحظات: ${form.notes}` : "");
    window.open(waLink(text), "_blank");
  };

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
          <button type="submit" className="btn-accent w-full py-3.5 text-lg flex items-center justify-center gap-2">
            <MessageCircle size={22} /> إرسال الطلب عبر واتساب
          </button>
          <p className="text-sm text-gray-500">هيتفتح واتساب برسالة جاهزة فيها تفاصيل طلبك، وبنأكد معاك بعد ما توصلنا.</p>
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
          <div className="flex justify-between items-center pt-3 border-t border-[color:var(--line)]">
            <span className="font-bold text-gray-800">الإجمالي</span>
            <span className="text-2xl font-extrabold price">{totalPrice.toLocaleString()} ج.م</span>
          </div>
          <Link href="/cart" className="block text-center mt-4 text-sm font-semibold hover:underline" style={{ color: "var(--brass)" }}>تعديل السلة</Link>
        </aside>
      </div>
    </div>
  );
}