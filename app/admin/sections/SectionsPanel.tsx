"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageOff, Plus, Search, Trash2, X } from "lucide-react";
import type { Product } from "../../lib/types";
import { COLLECTIONS, discountPercent, inCollection } from "../../lib/collections";
import { imgSrc, norm, parsePrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { setOldPrice, setSection } from "../actions";
import { Empty, PageHeader } from "../ui";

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

  const pickerTitle = COLLECTIONS.find((c) => c.key === picker)?.title;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="أقسام الصفحة الرئيسية"
        sub="اختار المنتجات اللي تظهر في كل قسم. القسم اللي مفيهوش منتجات مبيظهرش في الرئيسية خالص."
      />

      <div className="space-y-5">
        {COLLECTIONS.map((c) => {
          const members = items.filter((p) => inCollection(p, c.key));
          return (
            <section key={c.key} className="adm-card adm-card-clip">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--line)] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: c.color }} />
                  <div>
                    <h2 className="text-[16px] font-extrabold leading-6" style={{ color: c.color }}>{c.title}</h2>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {members.length > 0 ? `${members.length} منتج · ظاهر في الرئيسية` : "فاضي · مخفي من الرئيسية"}
                    </p>
                  </div>
                </div>
                <button onClick={() => { setPicker(c.key); setQ(""); }} className="adm-btn adm-btn-ghost adm-btn-sm">
                  <Plus size={16} /> إضافة منتجات
                </button>
              </div>

              <div className="divide-y divide-[color:var(--line)]">
                {members.map((p) => {
                  const price = parsePrice(p.price);
                  const old = Number(p.old_price) || 0;
                  const draft = oldDraft[p.id];
                  const shownOld = draft !== undefined ? draft : old ? String(old) : "";
                  const disc = discountPercent(price, parsePrice(shownOld) || 0);
                  return (
                    <div key={p.id} className="adm-row flex-wrap">
                      {p.images[0]
                        ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="adm-thumb" />
                        : <span className="adm-thumb flex items-center justify-center text-gray-300"><ImageOff size={16} /></span>}

                      <div className="min-w-40 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-gray-800">{p.description.split("|")[0]}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{p.category} · السعر <b className="text-gray-700">{p.price}</b> ج.م</p>
                      </div>

                      {c.key === "sale" && (
                        <div className="flex items-center gap-2">
                          <input
                            className="adm-field adm-field-sm adm-field-num adm-num" inputMode="decimal" placeholder="السعر قبل التخفيض"
                            aria-label="السعر قبل التخفيض"
                            value={shownOld} onChange={(e) => setOldDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === "Enter") saveOld(p); }}
                          />
                          {draft !== undefined && <button onClick={() => saveOld(p)} className="adm-btn adm-btn-primary adm-btn-sm">حفظ</button>}
                          {disc > 0 && <span className="adm-badge" style={{ background: `${c.color}14`, color: c.color }}>{disc}%</span>}
                        </div>
                      )}

                      <button onClick={() => remove(p, c.key)} aria-label="إزالة من القسم" title="إزالة من القسم" className="adm-icon-btn adm-icon-btn-danger">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  );
                })}

                {members.length === 0 && (
                  <Empty
                    bare icon={ImageOff} text="لسه مفيش منتجات في القسم ده."
                    action={<button onClick={() => { setPicker(c.key); setQ(""); }} className="adm-btn adm-btn-ghost adm-btn-sm mt-1"><Plus size={16} /> إضافة منتجات</button>}
                  />
                )}
              </div>

              {c.key === "sale" && members.length > 0 && (
                <p className="adm-note m-3">
                  اكتب «السعر قبل التخفيض» لكل منتج (لازم يكون أكبر من سعره الحالي) عشان تظهر نسبة الخصم والسعر المشطوب.
                </p>
              )}
            </section>
          );
        })}
      </div>

      {picker && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/55" role="dialog" aria-modal="true">
          <div className="flex min-h-full items-start justify-center p-4">
            <div className="adm-card rise relative my-4 w-full max-w-lg">
              <div className="flex items-start justify-between gap-3 border-b border-[color:var(--line)] px-5 py-4">
                <div>
                  <h2 className="text-[17px] font-extrabold leading-6 text-gray-800">إضافة منتجات</h2>
                  <p className="mt-0.5 text-xs text-gray-500">قسم: {pickerTitle}</p>
                </div>
                <button onClick={() => setPicker(null)} aria-label="إغلاق" className="adm-icon-btn">
                  <X size={20} />
                </button>
              </div>

              <div className="p-4">
                <div className="relative">
                  <Search size={17} className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-gray-400" />
                  <input autoFocus className="adm-field adm-field-icon" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو القسم أو السعر" />
                </div>
              </div>

              <div className="max-h-[55vh] divide-y divide-[color:var(--line)] overflow-y-auto border-y border-[color:var(--line)]">
                {matches.map((p) => {
                  const added = inCollection(p, picker);
                  return (
                    <div key={p.id} className="adm-row">
                      {p.images[0]
                        ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="adm-thumb" />
                        : <span className="adm-thumb flex items-center justify-center text-gray-300"><ImageOff size={16} /></span>}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-gray-800">{p.description.split("|")[0]}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{p.category} · {p.price} ج.م</p>
                      </div>
                      {added
                        ? <span className="adm-chip opacity-60">مضاف</span>
                        : <button onClick={() => add(p, picker)} className="adm-btn adm-btn-primary adm-btn-sm">إضافة</button>}
                    </div>
                  );
                })}
                {matches.length === 0 && <Empty bare icon={Search} text="مفيش نتائج للبحث ده." />}
              </div>

              <div className="p-4">
                <button onClick={() => setPicker(null)} className="adm-btn adm-btn-primary adm-btn-lg w-full">تم</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
