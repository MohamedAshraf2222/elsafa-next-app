"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Gift, GripVertical, Loader2, Minus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Bundle, SlimProduct } from "../../lib/types";
import { imgSrc, norm, parsePrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { saveBundle, deleteBundle } from "../actions";
import { Badge, Empty, Modal, PageHeader } from "../ui";

type Draft = { id?: number; title: string; description: string; price: string; notes: string; products: { id: number; qty: number }[]; active: boolean; offerEndsAt: string; giftId: number | null };
const empty: Draft = { title: "", description: "", price: "", notes: "", products: [], active: true, offerEndsAt: "", giftId: null };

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
  const [pickMode, setPickMode] = useState<"products" | "gift">("products");
  const [q, setQ] = useState("");
  // السحب والترتيب: المؤشر (ماوس أو صباع) بيتحسب من المقبض بس، وبنعلّم الصف اللي هينزل فوقه أو تحته قبل ما نسيب
  const [drag, setDrag] = useState<{ id: number; overId: number | null; below: boolean } | null>(null);
  const dragRef = useRef<{ id: number; overId: number | null; below: boolean } | null>(null);
  const pressRef = useRef<{ id: number; y: number; active: boolean } | null>(null);
  const setDragBoth = (v: { id: number; overId: number | null; below: boolean } | null) => { dragRef.current = v; setDrag(v); };

  // أقرب حاوية بتتحرك (المودال) عشان الصفحة تتزحلق لوحده لما نسحب لفوق أو لتحت
  const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
    let n = el?.parentElement ?? null;
    while (n) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 4) return n;
      n = n.parentElement;
    }
    return null;
  };

  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const matches = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return catalog.filter((p) => t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x))).slice(0, 30);
  }, [catalog, q]);

  // إجمالي المنتجات = المدفوعة + الهدية (قيمة الهدية بتتحسب في سعر العرض، والزرار ده بيستخدم الإجمالي)
  const giftUnit = draft?.giftId ? parsePrice(byId.get(draft.giftId)?.price ?? "0") || 0 : 0;
  const total = (draft?.products ?? []).reduce((s, it) => s + (parsePrice(byId.get(it.id)?.price ?? "0") || 0) * it.qty, 0) + giftUnit;
  const priceNum = draft ? parsePrice(draft.price) : NaN;

  const openEdit = (b: Bundle) =>
    setDraft({ id: b.id, title: b.title, description: b.description, price: b.price, notes: b.items.join("\n"), products: b.product_items.filter((it) => byId.has(it.id)), active: b.active, offerEndsAt: toLocalInput(b.offer_ends_at), giftId: b.gift_id ?? null });

  const addProduct = (id: number) => {
    if (!draft || draft.products.some((x) => x.id === id)) return;
    // منتج واحد بس في مكان واحد: لو هو هدية العرض، مش بيتضاف كمنتج مدفوع
    if (draft.giftId === id) return;
    setDraft({ ...draft, products: [...draft.products, { id, qty: 1 }] });
  };
  // اختيار الهدية: بتتشال من المنتجات المدفوعة لو كانت موجودة فيها (بتظهر مرة واحدة بس)
  const setGift = (id: number | null) =>
    draft && setDraft({ ...draft, giftId: id, products: id ? draft.products.filter((x) => x.id !== id) : draft.products });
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

  // نقل منتج لمكان منتج تاني (سحب وإفلات): بيتشال من مكانه ويتحط فوق الهدف أو تحته
  const moveTo = (fromId: number, toId: number, below: boolean) => {
    if (!draft || fromId === toId) return;
    const from = draft.products.findIndex((x) => x.id === fromId);
    if (from < 0 || !draft.products.some((x) => x.id === toId)) return;
    const next = [...draft.products];
    const [item] = next.splice(from, 1);
    const idx = next.findIndex((x) => x.id === toId);
    next.splice(below ? idx + 1 : idx, 0, item);
    setDraft({ ...draft, products: next });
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
        giftId: draft.giftId,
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
                <button type="button" onClick={() => { setPicker(true); setPickMode("products"); setQ(""); }} className="adm-btn adm-btn-ghost adm-btn-sm"><Plus size={15} /> اختيار منتجات</button>
              </div>
              <div className="mt-2 divide-y divide-[color:var(--line)] rounded-[10px] border border-[color:var(--line)]">
                {draft.products.map((it) => {
                  const p = byId.get(it.id);
                  if (!p) return null;
                  return (
                    <div
                      key={it.id}
                      data-row-id={it.id}
                      style={drag?.overId === it.id ? { boxShadow: drag.below ? "inset 0 -2px 0 0 #0f766e" : "inset 0 2px 0 0 #0f766e" } : undefined}
                      className={`flex items-center gap-2 p-2 ${drag?.id === it.id ? "opacity-50" : ""}`}
                    >
                      <span
                        role="button"
                        tabIndex={-1}
                        aria-label="اسحب لترتيب المنتج"
                        title="اسحب من هنا لترتيب المنتج"
                        onPointerDown={(e) => {
                          if (e.pointerType === "mouse" && e.button !== 0) return;
                          e.preventDefault();
                          try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* مش كل المتصفحات بتدعم الحبس */ }
                          pressRef.current = { id: it.id, y: e.clientY, active: false };
                        }}
                        onPointerMove={(e) => {
                          const pr = pressRef.current;
                          if (!pr || pr.id !== it.id) return;
                          if (!pr.active) {
                            if (Math.abs(e.clientY - pr.y) < 6) return; // نقرة عادية مش سحب
                            pr.active = true;
                            setDragBoth({ id: it.id, overId: null, below: false });
                          }
                          const el = document.elementFromPoint(e.clientX, e.clientY);
                          const row = el ? (el.closest("[data-row-id]") as HTMLElement | null) : null;
                          const overId = row ? Number(row.dataset.rowId) : null;
                          if (row && overId !== null && overId !== it.id) {
                            const r = row.getBoundingClientRect();
                            const below = e.clientY > r.top + r.height / 2;
                            const cur = dragRef.current;
                            if (!cur || cur.overId !== overId || cur.below !== below) setDragBoth({ id: it.id, overId, below });
                          } else if (dragRef.current?.overId !== null) {
                            setDragBoth({ id: it.id, overId: null, below: false });
                          }
                          const sc = scrollParent(row ?? (e.currentTarget as HTMLElement));
                          if (sc) {
                            const rect = sc.getBoundingClientRect();
                            if (e.clientY < rect.top + 56) sc.scrollTop -= 16;
                            else if (e.clientY > rect.bottom - 56) sc.scrollTop += 16;
                          }
                        }}
                        onPointerUp={(e) => {
                          const pr = pressRef.current;
                          pressRef.current = null;
                          try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* خلاص اتحرر */ }
                          const d = dragRef.current;
                          if (pr?.active && d && d.overId !== null) moveTo(pr.id, d.overId, d.below);
                          setDragBoth(null);
                        }}
                        onPointerCancel={() => { pressRef.current = null; setDragBoth(null); }}
                        className="adm-icon-btn !h-7 !w-5 shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
                      ><GripVertical size={15} /></span>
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
                        <button type="button" onClick={() => moveProduct(it.id, -1)} disabled={draft.products[0]?.id === it.id} aria-label="تحريك لفوق" title="تحريك لفوق" className="adm-icon-btn !h-5 !w-5 text-gray-400 disabled:opacity-25"><ChevronUp size={12} /></button>
                        <button type="button" onClick={() => moveProduct(it.id, 1)} disabled={draft.products[draft.products.length - 1]?.id === it.id} aria-label="تحريك لتحت" title="تحريك لتحت" className="adm-icon-btn !h-5 !w-5 text-gray-400 disabled:opacity-25"><ChevronDown size={12} /></button>
                      </div>
                      <button type="button" onClick={() => removeProduct(it.id)} aria-label="إزالة" className="adm-icon-btn adm-icon-btn-danger !h-8 !w-8"><X size={17} /></button>
                    </div>
                  );
                })}
                {draft.products.length === 0 && <p className="p-4 text-center text-[13px] text-gray-500">لسه ما اخترتش منتجات.</p>}
              </div>
              {draft.products.length > 1 && <p className="mt-1 text-xs text-gray-600">اسحب المنتج من المقبض (⋮⋮) اللي على شماله وحدده فوق أو تحت أي منتج تاني، أو استخدم الأسهم. الترتيب ده هو اللي بيظهر في صفحة العرض.</p>}
            </div>

            {/* هدية العرض: منتج واحد بيظهر جوّا العرض بشارة «هدية» وسعر 0، ومش بيتحسب في عدد الأصناف ولا القطع */}
            <div className="rounded-[12px] border p-3" style={{ borderColor: "#eadfc8", background: "#fffdf8" }}>
              <div className="flex items-center justify-between gap-2">
                <label className={`${label} flex items-center gap-1.5`} style={{ color: "#8a5f1f" }}><Gift size={15} /> هدية العرض (اختياري)</label>
                <button type="button" onClick={() => { setPicker(true); setPickMode("gift"); setQ(""); }} className="adm-btn adm-btn-ghost adm-btn-sm"><Plus size={15} /> اختيار هدية</button>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-gray-500">الهدية بتظهر جوّا العرض بشارة «هدية» وسعر 0 ج.م، ومش بتتزود على سعر العرض. المنتج الأصلي بيفضل في الكتالوج بسعره زي ما هو.</p>
              {(() => {
                const g = draft.giftId ? byId.get(draft.giftId) : null;
                if (!draft.giftId) return null;
                return (
                  <div className="mt-2 flex items-center gap-2 rounded-[10px] border bg-white p-2" style={{ borderColor: "#e2d3b4" }}>
                    {g?.image ? <img src={imgSrc(g.image)} alt="" loading="lazy" decoding="async" className="adm-thumb !w-11 !h-11" /> : <span className="adm-thumb !w-11 !h-11" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-gray-800">{g ? g.description.split("|")[0] : `منتج ${draft.giftId}`}</p>
                      <p className="text-xs text-gray-500">{g ? `${g.category} · ${g.price} ج.م في الكتالوج` : "مش موجود في الكتالوج"}</p>
                    </div>
                    <span className="adm-badge inline-flex items-center gap-1" style={{ background: "#f7ecd9", color: "#8a5f1f" }}><Gift size={12} /> هدية · 0 ج.م</span>
                    <button type="button" onClick={() => setGift(null)} aria-label="إزالة الهدية" className="adm-icon-btn adm-icon-btn-danger !h-8 !w-8"><X size={16} /></button>
                  </div>
                );
              })()}
            </div>

            <div>
              <label className={label} htmlFor="bPrice">سعر العرض (جنيه)</label>
              <div className="mt-1 flex gap-2">
                <input id="bPrice" className="adm-field adm-num" required inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
                {total > 0 && <button type="button" onClick={() => setDraft({ ...draft, price: String(total) })} className="adm-chip shrink-0">استخدم الإجمالي</button>}
              </div>
              {total > 0 && (
                <p className="mt-1 text-xs text-gray-600">
                  إجمالي المنتجات لو اتباعت منفصلة: <b>{total.toLocaleString("en-US")}</b> ج.م
                  {giftUnit > 0 && <> (منها الهدية <b>{giftUnit.toLocaleString("en-US")}</b> ج.م)</>}
                  {Number.isFinite(priceNum) && priceNum > 0 && priceNum < total && <> · الزبون بيوفّر <b className="text-emerald-700">{(total - priceNum).toLocaleString("en-US")}</b> ج.م</>}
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
                  <h2 className="text-[17px] font-extrabold leading-6 text-gray-800">{pickMode === "gift" ? "اختيار هدية للعرض" : "اختيار منتجات للعرض"}</h2>
                  <p className="mt-0.5 text-xs text-gray-500">{pickMode === "gift" ? "اضغط «اختيار» على المنتج اللي هيكون هدية. الهدية بتظهر بسعر 0 ومش بتتحسب في عدد العرض." : "اضغط «إضافة» على المنتج اللي عايزه في العرض."}</p>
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
                  const isGift = draft.giftId === p.id;
                  return (
                    <div key={p.id} className="adm-row">
                      {p.image ? <img src={imgSrc(p.image)} alt="" loading="lazy" decoding="async" className="adm-thumb" /> : <span className="adm-thumb" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-gray-800">{p.description.split("|")[0]}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      {pickMode === "gift"
                        ? (isGift
                          ? <span className="adm-chip opacity-60">مختارة</span>
                          : <button type="button" onClick={() => { setGift(p.id); setPicker(false); }} className="adm-btn adm-btn-primary adm-btn-sm">اختيار</button>)
                        : (isGift
                          ? <span className="adm-chip opacity-60">هدية العرض</span>
                          : added
                            ? <span className="adm-chip opacity-60">مضاف</span>
                            : <button type="button" onClick={() => addProduct(p.id)} className="adm-btn adm-btn-primary adm-btn-sm">إضافة</button>)}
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
