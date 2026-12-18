"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Gift, Loader2, Minus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Bundle, SlimProduct } from "../../lib/types";
import { imgSrc, norm, parsePrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { saveBundle, deleteBundle } from "../actions";
import { Badge, Empty, Modal, PageHeader } from "../ui";

type Draft = { id?: number; title: string; description: string; price: string; notes: string; products: { id: number; qty: number }[]; active: boolean; offerEndsAt: string };
const empty: Draft = { title: "", description: "", price: "", notes: "", products: [], active: true, offerEndsAt: "" };

// بنحوّل وقت العرض لصيغة input datetime-local (وقت الجهاز المحلي)
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const label = "text-[12.5px] font-semibold text-gray-600";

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
    setDraft({ id: b.id, title: b.title, description: b.description, price: b.price, notes: b.items.join("\n"), products: b.product_items.filter((it) => byId.has(it.id)), active: b.active, offerEndsAt: toLocalInput(b.offer_ends_at) });

  const addProduct = (id: number) => {
    if (!draft || draft.products.some((x) => x.id === id)) return;
    setDraft({ ...draft, products: [...draft.products, { id, qty: 1 }] });
  };
  const setQty = (id: number, d: number) =>
    draft && setDraft({ ...draft, products: draft.products.map((x) => (x.id === id ? { ...x, qty: Math.min(99, Math.max(1, x.qty + d)) } : x)) });
  const removeProduct = (id: number) => draft && setDraft({ ...draft, products: draft.products.filter((x) => x.id !== id) });
  // ترتيب المنتجات جوه العرض: بيتبدّل مكان المنتج مع اللي فوقه أو تحته، والترتيب ده هو اللي بيتحفظ وبيظهر للزوار
  const moveProduct = (id: number, dir: -1 | 1) => {
    if (!draft) return;
    const i = draft.products.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= draft.products.length) return;
    const products = [...draft.products];
    [products[i], products[j]] = [products[j], products[i]];
    setDraft({ ...draft, products });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.products.length === 0) { toast("اختار منتج واحد على الأقل", "error"); return; }
    setBusy(true);
    try {
      const res = await saveBundle({
        id: draft.id, title: draft.title, description: draft.description, price: draft.price,
        productItems: draft.products, notes: draft.notes.split("\n"), active: draft.active, offerEndsAt: draft.offerEndsAt,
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
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="عروض العروسة"
        sub={`${bundles.length} عرض · بتتكوّن من منتجاتك، وبتظهر في صفحة العروض والرئيسية`}
        actions={<button onClick={() => setDraft({ ...empty })} className="adm-btn adm-btn-primary"><Plus size={17} /> عرض جديد</button>}
      />

      <div className="adm-card adm-card-clip">
        <div className="divide-y divide-[color:var(--line)]">
          {bundles.map((b) => {
            const covers = b.product_items.map((it) => byId.get(it.id)?.image).filter(Boolean).slice(0, 3) as string[];
            return (
              <div key={b.id} className="adm-row">
                <div className="flex -space-x-3 rtl:space-x-reverse">
                  {covers.map((c, i) => <img key={i} src={imgSrc(c)} alt="" loading="lazy" decoding="async" className="adm-thumb !w-12 !h-12 border-2 border-white" />)}
                  {covers.length === 0 && <span className="adm-thumb !w-12 !h-12 flex items-center justify-center text-gray-300"><Gift size={16} /></span>}
                </div>

                <div className="min-w-40 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-gray-800">{b.title}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                    {b.product_items.length} منتج
                    <Badge tone={b.active ? "positive" : "danger"}>{b.active ? "ظاهر" : "مخفي"}</Badge>
                  </p>
                </div>

                <span className="shrink-0 whitespace-nowrap text-[13.5px] font-bold" style={{ color: "var(--forest)" }}>
                  {b.price} <span className="text-[11.5px] font-semibold text-gray-400">ج.م</span>
                </span>

                <button onClick={() => openEdit(b)} aria-label="تعديل" title="تعديل" className="adm-icon-btn"><Pencil size={18} /></button>
                <button onClick={() => remove(b)} aria-label="حذف" title="حذف" className="adm-icon-btn adm-icon-btn-danger"><Trash2 size={18} /></button>
              </div>
            );
          })}

          {bundles.length === 0 && (
            <Empty bare icon={Gift} text="مفيش عروض لسه." action={<button onClick={() => setDraft({ ...empty })} className="adm-btn adm-btn-ghost adm-btn-sm mt-1"><Plus size={16} /> عرض جديد</button>} />
          )}
        </div>
      </div>

      {draft && (
        <Modal
          title={draft.id ? "تعديل عرض" : "عرض جديد"}
          onClose={() => setDraft(null)}
          footer={
            <button type="submit" form="bundleForm" disabled={busy} className="adm-btn adm-btn-primary adm-btn-lg w-full disabled:opacity-60">
              {busy ? <><Loader2 size={18} className="animate-spin" /> جاري الحفظ...</> : "حفظ"}
            </button>
          }
        >
          <form id="bundleForm" onSubmit={save} className="space-y-4">
            <div>
              <label className={label} htmlFor="bTitle">اسم العرض</label>
              <input id="bTitle" className="adm-field mt-1" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="مثال: جهاز عروسة 12 قطعة" />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className={label}>منتجات العرض ({draft.products.length})</label>
                <button type="button" onClick={() => { setPicker(true); setQ(""); }} className="adm-btn adm-btn-ghost adm-btn-sm"><Plus size={15} /> اختيار منتجات</button>
              </div>
              <div className="mt-2 divide-y divide-[color:var(--line)] rounded-[10px] border border-[color:var(--line)]">
                {draft.products.map((it) => {
                  const p = byId.get(it.id);
                  if (!p) return null;
                  return (
                    <div key={it.id} className="flex items-center gap-2 p-2">
                      {p.image ? <img src={imgSrc(p.image)} alt="" className="adm-thumb !w-11 !h-11" /> : <span className="adm-thumb !w-11 !h-11" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-gray-800">{p.description.split("|")[0]}</p>
                        <p className="text-xs text-gray-500">{p.price} ج.م للقطعة</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-[10px] bg-[color:var(--stone)] p-1">
                        <button type="button" onClick={() => setQty(it.id, 1)} className="adm-icon-btn !h-7 !w-7" aria-label="زيادة"><Plus size={15} /></button>
                        <span className="w-6 text-center text-[13px] font-bold">{it.qty}</span>
                        <button type="button" onClick={() => setQty(it.id, -1)} disabled={it.qty <= 1} className="adm-icon-btn !h-7 !w-7 disabled:opacity-40" aria-label="تقليل"><Minus size={15} /></button>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <button type="button" onClick={() => moveProduct(it.id, -1)} disabled={draft.products[0]?.id === it.id} aria-label="تحريك لفوق" title="تحريك لفوق" className="adm-icon-btn !h-6 !w-6 disabled:opacity-30"><ChevronUp size={14} /></button>
                        <button type="button" onClick={() => moveProduct(it.id, 1)} disabled={draft.products[draft.products.length - 1]?.id === it.id} aria-label="تحريك لتحت" title="تحريك لتحت" className="adm-icon-btn !h-6 !w-6 disabled:opacity-30"><ChevronDown size={14} /></button>
                      </div>
                      <button type="button" onClick={() => removeProduct(it.id)} aria-label="إزالة" className="adm-icon-btn adm-icon-btn-danger !h-8 !w-8"><X size={17} /></button>
                    </div>
                  );
                })}
                {draft.products.length === 0 && <p className="p-4 text-center text-[13px] text-gray-500">لسه ما اخترتش منتجات.</p>}
              </div>
              {draft.products.length > 1 && <p className="mt-1 text-xs text-gray-600">بترتيب اللي فوق: ده ترتيب ظهور المنتجات في صفحة العرض.</p>}
            </div>

            <div>
              <label className={label} htmlFor="bPrice">سعر العرض (جنيه)</label>
              <div className="mt-1 flex gap-2">
                <input id="bPrice" className="adm-field adm-num" required inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
                {total > 0 && <button type="button" onClick={() => setDraft({ ...draft, price: String(total) })} className="adm-chip shrink-0">استخدم الإجمالي</button>}
              </div>
              {total > 0 && (
                <p className="mt-1 text-xs text-gray-600">
                  إجمالي المنتجات لو اتباعت منفصلة: <b>{total.toLocaleString()}</b> ج.م
                  {Number.isFinite(priceNum) && priceNum > 0 && priceNum < total && <> · الزبون بيوفّر <b className="text-emerald-700">{(total - priceNum).toLocaleString()}</b> ج.م</>}
                </p>
              )}
            </div>

            <div>
              <label className={label} htmlFor="bDesc">وصف قصير (اختياري)</label>
              <textarea id="bDesc" className="adm-field mt-1 min-h-20" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="bNotes">إضافات أخرى (اختياري، بند في كل سطر)</label>
              <textarea id="bNotes" className="adm-field mt-1 min-h-20" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="مثال: هدية مجانية" />
            </div>

            <div>
              <label className={label} htmlFor="bEnds">العرض ينتهي امتى؟ (اختياري)</label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input id="bEnds" type="datetime-local" className="adm-field adm-num max-w-60" value={draft.offerEndsAt} onChange={(e) => setDraft({ ...draft, offerEndsAt: e.target.value })} />
                {draft.offerEndsAt && <button type="button" onClick={() => setDraft({ ...draft, offerEndsAt: "" })} className="adm-chip">شيل الوقت</button>}
              </div>
              <p className="mt-1 text-xs text-gray-600">لو حددت وقت، عدّاد تنازلي بيظهر للزوار تحت العرض، والعرض بيتشال من الموقع لوحده بعد الوقت ده. سيبها فاضية لو العرض مفتوح.</p>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-gray-700">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="h-4 w-4" />
              ظاهر للزوار
            </label>
          </form>
        </Modal>
      )}

      {draft && picker && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/55" role="dialog" aria-modal="true">
          <div className="flex min-h-full items-start justify-center p-4">
            <div className="adm-card rise relative my-4 w-full max-w-lg">
              <div className="flex items-start justify-between gap-3 border-b border-[color:var(--line)] px-5 py-4">
                <div>
                  <h2 className="text-[17px] font-extrabold leading-6 text-gray-800">اختيار منتجات للعرض</h2>
                  <p className="mt-0.5 text-xs text-gray-500">اضغط «إضافة» على المنتج اللي عايزه في العرض.</p>
                </div>
                <button onClick={() => setPicker(false)} aria-label="إغلاق" className="adm-icon-btn"><X size={20} /></button>
              </div>

              <div className="p-4">
                <div className="relative">
                  <Search size={17} className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-gray-400" />
                  <input autoFocus className="adm-field adm-field-icon" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو القسم أو السعر" />
                </div>
              </div>

              <div className="max-h-[55vh] divide-y divide-[color:var(--line)] overflow-y-auto border-y border-[color:var(--line)]">
                {matches.map((p) => {
                  const added = draft.products.some((x) => x.id === p.id);
                  return (
                    <div key={p.id} className="adm-row">
                      {p.image ? <img src={imgSrc(p.image)} alt="" loading="lazy" decoding="async" className="adm-thumb" /> : <span className="adm-thumb" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-gray-800">{p.description.split("|")[0]}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      {added
                        ? <span className="adm-chip opacity-60">مضاف</span>
                        : <button type="button" onClick={() => addProduct(p.id)} className="adm-btn adm-btn-primary adm-btn-sm">إضافة</button>}
                    </div>
                  );
                })}
                {matches.length === 0 && <Empty bare icon={Search} text="مفيش نتائج للبحث ده." />}
              </div>

              <div className="p-4">
                <button type="button" onClick={() => setPicker(false)} className="adm-btn adm-btn-primary adm-btn-lg w-full">تم</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
