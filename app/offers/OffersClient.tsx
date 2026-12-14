"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight, Search, X } from "lucide-react";
import { parsePrice, waLink, imgSrc, norm } from "../lib/utils";
import { useToast } from "../components/Toast";
import { addToOffers, setOfferQuantity, removeFromOffers } from "../admin/actions";
import SmartImg from "../components/SmartImg";

export type OfferProduct = { id: number; category: string; description: string; price: string; images: string[] };
export type OfferItem = { quantity: number; product: OfferProduct };

export default function OffersClient({ initial, catalog }: { initial: OfferItem[]; catalog: OfferProduct[] }) {
  const toast = useToast();
  const [items, setItems] = useState<OfferItem[]>(initial);
  const [picker, setPicker] = useState(false);
  const [q, setQ] = useState("");

  const inOffers = useMemo(() => new Set(items.map((i) => i.product.id)), [items]);
  const matches = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return catalog.filter((p) => t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x))).slice(0, 30);
  }, [catalog, q]);

  const add = async (p: OfferProduct) => {
    if (inOffers.has(p.id)) return;
    setItems((prev) => [{ quantity: 1, product: p }, ...prev]);
    const r = await addToOffers(p.id);
    if (r.ok) toast("تمت الإضافة لصفحة العروض");
    else { setItems((prev) => prev.filter((i) => i.product.id !== p.id)); toast(r.error, "error"); }
  };

  const change = (id: number, delta: number) => {
    const it = items.find((i) => i.product.id === id);
    if (!it) return;
    const qty = Math.max(1, it.quantity + delta);
    if (qty === it.quantity) return;
    setItems((prev) => prev.map((i) => (i.product.id === id ? { ...i, quantity: qty } : i)));
    setOfferQuantity(id, qty).then((r) => { if (!r.ok) toast(r.error, "error"); });
  };

  const remove = async (id: number) => {
    setItems((prev) => prev.filter((i) => i.product.id !== id));
    const r = await removeFromOffers(id);
    if (r.ok) toast("تم الحذف من العروض", "info");
    else toast(r.error, "error");
  };

  const total = items.reduce((s, i) => s + (parsePrice(i.product.price) || 0) * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const orderText =
    "أريد طلب العروض التالية:\n" +
    items.map((i) => `• ${i.product.description.split("|")[0].trim()} × ${i.quantity}`).join("\n") +
    `\nالإجمالي: ${total.toLocaleString()} ج.م`;

  return (
    <div className="max-w-6xl mx-auto pb-32">
      <div className="flex items-center gap-4 mb-8 flex-wrap">
        <Link href="/admin" className="text-gray-500 hover:text-[color:var(--forest)] transition-colors" aria-label="رجوع"><ArrowRight size={24} /></Link>
        <h1 className="text-3xl font-extrabold text-gray-800">العروض</h1>
        <button onClick={() => setPicker(true)} className="btn-accent px-5 py-2.5 flex items-center gap-2 mr-auto"><Plus size={18} /> إضافة منتج</button>
      </div>

      {items.length === 0 ? (
        <div className="rise card text-center py-20">
          <h2 className="text-xl font-bold text-gray-600 mb-4">مفيش منتجات في العروض لسه</h2>
          <button onClick={() => setPicker(true)} className="btn-primary px-6 py-3">اختار منتجات من الكتالوج</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(({ product: p, quantity }, i) => (
            <div key={p.id} className="rise card p-4 flex flex-col" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
              <div className={`card-img grid gap-2 mb-4 ${p.images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                {p.images.length === 0 && <div className="bg-gray-100 rounded-lg h-32" />}
                {p.images.map((img, idx) => (
                  <div key={idx} className={`bg-gray-50 rounded-lg overflow-hidden ${p.images.length > 1 ? "h-32" : "h-48"}`}>
                    <SmartImg src={imgSrc(img)} alt={`${p.description} - ${idx}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>

              <div className="flex-grow">
                <span className="text-xs font-semibold px-2 py-1 rounded-full mb-2 inline-block text-white" style={{ background: "var(--forest)" }}>{p.category}</span>
                <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2 text-sm leading-relaxed">{p.description.split("|")[0]}</h3>
                <p className="text-xl font-bold price mb-4">{p.price} <span className="text-sm text-gray-500 font-normal">ج.م</span></p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[color:var(--line)]">
                <div className="flex items-center gap-3 bg-[color:var(--stone)] rounded-lg p-1 border border-[color:var(--line)]">
                  <button onClick={() => change(p.id, 1)} className="p-1 hover:bg-white rounded text-gray-600 transition-colors" aria-label="زيادة"><Plus size={18} /></button>
                  <span key={quantity} className="pop w-8 text-center font-bold text-gray-800">{quantity}</span>
                  <button onClick={() => change(p.id, -1)} disabled={quantity <= 1} className="p-1 hover:bg-white rounded text-gray-600 transition-colors disabled:opacity-40" aria-label="تقليل"><Minus size={18} /></button>
                </div>
                <button onClick={() => remove(p.id)} className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors" title="حذف من العروض"><Trash2 size={20} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="slide-up fixed bottom-0 left-0 right-0 nav-glass border-t border-[color:var(--line)] p-4 z-50">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full text-white" style={{ background: "var(--forest)" }}><ShoppingBag size={22} /></div>
              <div>
                <p className="text-gray-500 text-sm">إجمالي عدد القطع</p>
                <p className="font-bold text-lg text-gray-800">{count} قطعة</p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div>
                <p className="text-gray-500 text-sm">المجموع الكلي</p>
                <p className="text-3xl font-extrabold price">{total.toLocaleString()} <span className="text-lg text-gray-500 font-normal">ج.م</span></p>
              </div>
              <a href={waLink(orderText)} target="_blank" rel="noopener noreferrer" className="btn-accent px-8 py-3 inline-block text-center">تأكيد الطلب عبر واتساب</a>
            </div>
          </div>
        </div>
      )}

      {/* اختيار منتجات من الكتالوج */}
      {picker && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <div className="rise bg-white rounded-3xl p-5 w-full max-w-lg my-4 relative">
              <button onClick={() => setPicker(false)} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800 mb-4">إضافة منتج للعروض</h2>
              <div className="relative mb-4">
                <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input autoFocus className="field pr-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو القسم أو السعر" />
              </div>
              <div className="divide-y divide-[color:var(--line)] max-h-[60vh] overflow-y-auto">
                {matches.map((p) => {
                  const added = inOffers.has(p.id);
                  return (
                    <div key={p.id} className="py-3 flex items-center gap-3">
                      {p.images[0] ? <SmartImg src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="w-14 h-14 rounded-lg object-cover bg-gray-100" /> : <span className="w-14 h-14 rounded-lg bg-gray-100" />}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-gray-800 truncate">{p.description.split("|")[0]}</p>
                        <p className="text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      <button onClick={() => add(p)} disabled={added} className={`${added ? "chip" : "btn-primary"} px-4 py-2 text-sm disabled:opacity-60`}>{added ? "مضاف" : "إضافة"}</button>
                    </div>
                  );
                })}
                {matches.length === 0 && <p className="py-8 text-center text-gray-500">مفيش نتائج.</p>}
              </div>
              <Link href="/admin" className="block text-center mt-4 text-sm font-semibold hover:underline" style={{ color: "var(--brass)" }}>المنتج مش موجود؟ ضيفه من لوحة التحكم</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
