"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Minus, Pencil, Trash2, X, Search, Loader2, ArrowRight } from "lucide-react";
import type { Bundle, SlimProduct } from "../../lib/types";
import { imgSrc, norm, parsePrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { saveBundle, deleteBundle } from "../actions";

type Draft = { id?: number; title: string; description: string; price: string; notes: string; products: { id: number; qty: number }[]; active: boolean };
const empty: Draft = { title: "", description: "", price: "", notes: "", products: [], active: true };

export default function BundlesPanel({ bundles, catalog }: { bundles: Bundle[]; catalog: SlimProduct[] }) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [q, setQ] = useState("");

  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const matches = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return catalog.filter((p) => t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x))).slice(0, 30);
  }, [catalog, q]);

  const total = (draft?.products ?? []).reduce((s, it) => s + (parsePrice(byId.get(it.id)?.price ?? "0") || 0) * it.qty, 0);
  const priceNum = draft ? parsePrice(draft.price) : NaN;

  const openEdit = (b: Bundle) =>
    setDraft({ id: b.id, title: b.title, description: b.description, price: b.price, notes: b.items.join("\n"), products: b.product_items.filter((it) => byId.has(it.id)), active: b.active });

  const addProduct = (id: number) => {
    if (!draft || draft.products.some((x) => x.id === id)) return;
    setDraft({ ...draft, products: [...draft.products, { id, qty: 1 }] });
  };
  const setQty = (id: number, d: number) =>
    draft && setDraft({ ...draft, products: draft.products.map((x) => (x.id === id ? { ...x, qty: Math.min(99, Math.max(1, x.qty + d)) } : x)) });
  const removeProduct = (id: number) => draft && setDraft({ ...draft, products: draft.products.filter((x) => x.id !== id) });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.products.length === 0) { toast("اختار منتج واحد على الأقل", "error"); return; }
    setBusy(true);
    try {
      const res = await saveBundle({
        id: draft.id, title: draft.title, description: draft.description, price: draft.price,
        productItems: draft.products, notes: draft.notes.split("\n"), active: draft.active,
      });
      if (!res.ok) { toast(res.error, "error"); return; }
      toast(draft.id ? "تم حفظ العرض" : "تمت إضافة العرض");
      setDraft(null);
      router.refresh();
    } catch (err) {
      toast(`حصل خطأ: ${(err as Error).message}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: Bundle) => {
    if (!confirm(`حذف عرض «${b.title}» نهائياً؟`)) return;
    const res = await deleteBundle(b.id);
    if (res.ok) { toast("تم حذف العرض", "info"); router.refresh(); } else toast(res.error, "error");
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/admin" aria-label="رجوع" className="text-gray-500 hover:text-[color:var(--forest)]"><ArrowRight size={24} /></Link>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-800">عروض العروسة</h1>
            <p className="text-sm text-gray-500">{bundles.length} عرض · بتتكوّن من منتجاتك، وبتظهر في صفحة العروض والرئيسية</p>
          </div>
        </div>
        <button onClick={() => setDraft({ ...empty })} className="btn-accent px-5 py-2.5 flex items-center gap-2"><Plus size={18} /> عرض جديد</button>
      </div>

      <div className="card divide-y divide-[color:var(--line)]">
        {bundles.map((b) => {
          const covers = b.product_items.map((it) => byId.get(it.id)?.image).filter(Boolean).slice(0, 3) as string[];
          return (
            <div key={b.id} className="p-3 flex items-center gap-3">
              <div className="flex -space-x-3 rtl:space-x-reverse">
                {covers.map((c, i) => <img key={i} src={imgSrc(c)} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded-lg object-cover bg-gray-100 border-2 border-white" />)}
                {covers.length === 0 && <span className="w-12 h-12 rounded-lg bg-gray-100" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 truncate">{b.title}</p>
                <p className="text-xs text-gray-500">{b.product_items.length} منتج · <span className={b.active ? "text-green-700" : "text-red-600"}>{b.active ? "ظاهر" : "مخفي"}</span></p>
              </div>
              <span className="font-bold price shrink-0">{b.price} ج.م</span>
              <button onClick={() => openEdit(b)} aria-label="تعديل" className="p-2 text-gray-500 hover:text-[color:var(--forest)]"><Pencil size={18} /></button>
              <button onClick={() => remove(b)} aria-label="حذف" className="p-2 text-red-500 hover:text-red-700"><Trash2 size={18} /></button>
            </div>
          );
        })}
        {bundles.length === 0 && <p className="p-8 text-center text-gray-500">مفيش عروض لسه. اضغط «عرض جديد» واختار منتجاتك.</p>}
      </div>

      {draft && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <form onSubmit={save} className="rise bg-white rounded-3xl p-6 w-full max-w-lg my-4 space-y-4 relative">
              <button type="button" onClick={() => setDraft(null)} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800">{draft.id ? "تعديل عرض" : "عرض جديد"}</h2>

              <div>
                <label className="text-sm font-semibold text-gray-600">اسم العرض</label>
                <input className="field mt-1" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="مثال: جهاز عروسة 12 قطعة" />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-gray-600">منتجات العرض ({draft.products.length})</label>
                  <button type="button" onClick={() => { setPicker(true); setQ(""); }} className="btn-primary px-3 py-1.5 text-sm flex items-center gap-1"><Plus size={16} /> اختيار منتجات</button>
                </div>
                <div className="mt-2 divide-y divide-[color:var(--line)] border border-[color:var(--line)] rounded-xl">
                  {draft.products.map((it) => {
                    const p = byId.get(it.id);
                    if (!p) return null;
                    return (
                      <div key={it.id} className="p-2 flex items-center gap-2">
                        {p.image ? <img src={imgSrc(p.image)} alt="" className="w-12 h-12 rounded-lg object-cover bg-gray-100" /> : <span className="w-12 h-12 rounded-lg bg-gray-100" />}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{p.description.split("|")[0]}</p>
                          <p className="text-xs text-gray-500">{p.price} ج.م للقطعة</p>
                        </div>
                        <div className="flex items-center gap-2 bg-[color:var(--stone)] rounded-lg p-1">
                          <button type="button" onClick={() => setQty(it.id, 1)} className="p-1" aria-label="زيادة"><Plus size={16} /></button>
                          <span className="w-6 text-center font-bold text-sm">{it.qty}</span>
                          <button type="button" onClick={() => setQty(it.id, -1)} disabled={it.qty <= 1} className="p-1 disabled:opacity-40" aria-label="تقليل"><Minus size={16} /></button>
                        </div>
                        <button type="button" onClick={() => removeProduct(it.id)} aria-label="إزالة" className="p-1.5 text-red-500"><X size={18} /></button>
                      </div>
                    );
                  })}
                  {draft.products.length === 0 && <p className="p-4 text-center text-sm text-gray-500">لسه ما اخترتش منتجات.</p>}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-600">سعر العرض (جنيه)</label>
                <div className="mt-1 flex gap-2">
                  <input className="field" required inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
                  {total > 0 && <button type="button" onClick={() => setDraft({ ...draft, price: String(total) })} className="chip shrink-0">استخدم الإجمالي</button>}
                </div>
                {total > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    إجمالي المنتجات لو اتباعت منفصلة: <b>{total.toLocaleString()}</b> ج.م
                    {Number.isFinite(priceNum) && priceNum > 0 && priceNum < total && <> · الزبون بيوفّر <b className="text-green-700">{(total - priceNum).toLocaleString()}</b> ج.م</>}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-600">وصف قصير (اختياري)</label>
                <textarea className="field mt-1 min-h-20" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">إضافات أخرى (اختياري، بند في كل سطر)</label>
                <textarea className="field mt-1 min-h-20" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="مثال: هدية مجانية" />
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
                <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="w-4 h-4" />
                ظاهر للزوار
              </label>

              <button disabled={busy} className="btn-primary w-full py-3.5 text-lg flex items-center justify-center gap-2 disabled:opacity-60">
                {busy ? <><Loader2 size={20} className="animate-spin" /> جاري الحفظ...</> : "حفظ"}
              </button>
            </form>
          </div>
        </div>
      )}

      {draft && picker && (
        <div className="fixed inset-0 z-[80] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <div className="rise bg-white rounded-3xl p-5 w-full max-w-lg my-4 relative">
              <button onClick={() => setPicker(false)} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800 mb-4">اختيار منتجات للعرض</h2>
              <div className="relative mb-4">
                <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input autoFocus className="field pr-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو القسم أو السعر" />
              </div>
              <div className="divide-y divide-[color:var(--line)] max-h-[60vh] overflow-y-auto">
                {matches.map((p) => {
                  const added = draft.products.some((x) => x.id === p.id);
                  return (
                    <div key={p.id} className="py-3 flex items-center gap-3">
                      {p.image ? <img src={imgSrc(p.image)} alt="" loading="lazy" decoding="async" className="w-14 h-14 rounded-lg object-cover bg-gray-100" /> : <span className="w-14 h-14 rounded-lg bg-gray-100" />}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-gray-800 truncate">{p.description.split("|")[0]}</p>
                        <p className="text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      <button type="button" onClick={() => addProduct(p.id)} disabled={added} className={`${added ? "chip" : "btn-primary"} px-4 py-2 text-sm disabled:opacity-60`}>{added ? "مضاف" : "إضافة"}</button>
                    </div>
                  );
                })}
                {matches.length === 0 && <p className="py-8 text-center text-gray-500">مفيش نتائج.</p>}
              </div>
              <button type="button" onClick={() => setPicker(false)} className="btn-primary w-full py-3 mt-4">تم</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
