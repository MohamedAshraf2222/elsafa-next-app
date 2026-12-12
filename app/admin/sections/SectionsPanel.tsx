"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus, Search, Trash2, X } from "lucide-react";
import type { Product } from "../../lib/types";
import { COLLECTIONS, discountPercent, inCollection } from "../../lib/collections";
import { imgSrc, norm, parsePrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { setOldPrice, setSection } from "../actions";

export default function SectionsPanel({ products }: { products: Product[] }) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<Product[]>(products);
  const [picker, setPicker] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [oldDraft, setOldDraft] = useState<Record<number, string>>({});

  const patch = (id: number, fn: (p: Product) => Product) => setItems((prev) => prev.map((p) => (p.id === id ? fn(p) : p)));

  const add = async (p: Product, key: string) => {
    patch(p.id, (x) => ({ ...x, tags: [...(x.tags ?? []).filter((t) => t !== key), key] }));
    const r = await setSection(p.id, key, true);
    if (r.ok) toast("تمت الإضافة للقسم");
    else { toast(r.error, "error"); router.refresh(); }
  };

  const remove = async (p: Product, key: string) => {
    patch(p.id, (x) => ({ ...x, tags: (x.tags ?? []).filter((t) => t !== key), old_price: key === "sale" ? null : x.old_price }));
    const r = await setSection(p.id, key, false);
    if (r.ok) toast("تمت الإزالة من القسم", "info");
    else { toast(r.error, "error"); router.refresh(); }
  };

  const saveOld = async (p: Product) => {
    const raw = oldDraft[p.id];
    if (raw === undefined) return;
    const r = await setOldPrice(p.id, raw);
    if (r.ok) {
      patch(p.id, (x) => ({ ...x, old_price: raw.trim() ? parsePrice(raw) : null }));
      setOldDraft((d) => { const n = { ...d }; delete n[p.id]; return n; });
      toast("تم حفظ السعر قبل التخفيض");
    } else toast(r.error, "error");
  };

  const matches = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return items.filter((p) => t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x))).slice(0, 30);
  }, [items, q]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Link href="/admin" aria-label="رجوع" className="text-gray-500 hover:text-[color:var(--forest)]"><ArrowRight size={24} /></Link>
        <h1 className="text-2xl font-extrabold text-gray-800">أقسام الصفحة الرئيسية</h1>
      </div>
      <p className="text-gray-600 mb-8">اختار المنتجات اللي تظهر في كل قسم. القسم اللي مفيهوش منتجات <b>مبيظهرش</b> في الرئيسية خالص.</p>

      <div className="space-y-6">
        {COLLECTIONS.map((c) => {
          const members = items.filter((p) => inCollection(p, c.key));
          return (
            <section key={c.key} className="card">
              <div className="p-4 flex items-center justify-between gap-3 flex-wrap" style={{ borderBottom: `3px solid ${c.color}` }}>
                <div>
                  <h2 className="text-xl font-extrabold" style={{ color: c.color }}>{c.title}</h2>
                  <p className="text-xs text-gray-500">
                    {members.length > 0 ? `${members.length} منتج · ظاهر في الرئيسية` : "فاضي · مخفي من الرئيسية"}
                  </p>
                </div>
                <button onClick={() => { setPicker(c.key); setQ(""); }} className="btn-primary px-4 py-2 flex items-center gap-2 text-sm"><Plus size={16} /> إضافة منتجات</button>
              </div>

              <div className="divide-y divide-[color:var(--line)]">
                {members.map((p) => {
                  const price = parsePrice(p.price);
                  const old = Number(p.old_price) || 0;
                  const draft = oldDraft[p.id];
                  const shownOld = draft !== undefined ? draft : old ? String(old) : "";
                  const disc = discountPercent(price, parsePrice(shownOld) || 0);
                  return (
                    <div key={p.id} className="p-3 flex items-center gap-3 flex-wrap">
                      {p.images[0] ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="w-14 h-14 rounded-lg object-cover bg-gray-100" /> : <span className="w-14 h-14 rounded-lg bg-gray-100" />}
                      <div className="flex-1 min-w-40">
                        <p className="font-semibold text-sm text-gray-800 line-clamp-1">{p.description.split("|")[0]}</p>
                        <p className="text-xs text-gray-500">{p.category} · السعر الحالي <b>{p.price}</b> ج.م</p>
                      </div>

                      {c.key === "sale" && (
                        <div className="flex items-center gap-2">
                          <input
                            className="field !w-32 !py-2 text-sm" inputMode="decimal" placeholder="السعر قبل التخفيض"
                            value={shownOld} onChange={(e) => setOldDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === "Enter") saveOld(p); }}
                          />
                          {draft !== undefined && <button onClick={() => saveOld(p)} className="btn-accent px-3 py-2 text-sm">حفظ</button>}
                          {disc > 0 && <span className="text-xs font-bold text-white rounded-full px-2 py-1" style={{ background: c.color }}>{disc}%</span>}
                        </div>
                      )}

                      <button onClick={() => remove(p, c.key)} aria-label="إزالة من القسم" title="إزالة من القسم" className="p-2 text-red-500 hover:text-red-700"><Trash2 size={18} /></button>
                    </div>
                  );
                })}
                {members.length === 0 && <p className="p-6 text-center text-gray-500 text-sm">لسه مفيش منتجات هنا. اضغط «إضافة منتجات».</p>}
              </div>
              {c.key === "sale" && members.length > 0 && (
                <p className="px-4 py-3 text-xs text-gray-500 bg-[color:var(--stone)]">اكتب «السعر قبل التخفيض» لكل منتج (لازم يكون أكبر من سعره الحالي) عشان تظهر نسبة الخصم والسعر المشطوب.</p>
              )}
            </section>
          );
        })}
      </div>

      {picker && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <div className="rise bg-white rounded-3xl p-5 w-full max-w-lg my-4 relative">
              <button onClick={() => setPicker(null)} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800 mb-1">إضافة منتجات</h2>
              <p className="text-sm text-gray-500 mb-4">قسم: {COLLECTIONS.find((c) => c.key === picker)?.title}</p>
              <div className="relative mb-4">
                <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input autoFocus className="field pr-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو القسم أو السعر" />
              </div>
              <div className="divide-y divide-[color:var(--line)] max-h-[60vh] overflow-y-auto">
                {matches.map((p) => {
                  const added = inCollection(p, picker);
                  return (
                    <div key={p.id} className="py-3 flex items-center gap-3">
                      {p.images[0] ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="w-14 h-14 rounded-lg object-cover bg-gray-100" /> : <span className="w-14 h-14 rounded-lg bg-gray-100" />}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-gray-800 truncate">{p.description.split("|")[0]}</p>
                        <p className="text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      <button onClick={() => add(p, picker)} disabled={added} className={`${added ? "chip" : "btn-primary"} px-4 py-2 text-sm disabled:opacity-60`}>{added ? "مضاف" : "إضافة"}</button>
                    </div>
                  );
                })}
                {matches.length === 0 && <p className="py-8 text-center text-gray-500">مفيش نتائج.</p>}
              </div>
              <button onClick={() => setPicker(null)} className="btn-primary w-full py-3 mt-4">تم</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
