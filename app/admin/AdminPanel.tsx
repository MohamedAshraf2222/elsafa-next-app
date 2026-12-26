"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageOff, ImagePlus, Loader2, Pencil, Percent, Plus, Search, Trash2, X } from "lucide-react";
import type { Product } from "../lib/types";
import { norm, imgSrc, formatDate, parsePrice, colorsOf } from "../lib/utils";
import { COLLECTIONS } from "../lib/collections";
import { browserClient } from "../lib/supabase-browser";
import { useToast } from "../components/Toast";
import { createUploadUrls, saveProduct, deleteProduct, adjustPrices, undoPriceChange } from "./actions";
import { Empty, Modal, PageHeader } from "./ui";

const BUCKET = "product-images";
type NewFile = { file: File; preview: string };
type Draft = { id?: number; category: string; description: string; price: string; images: string[]; newFiles: NewFile[]; imageColors: string[]; oldPrice: string; tags: string[]; available: boolean; model: string };
const emptyDraft: Draft = { category: "", description: "", price: "", images: [], newFiles: [], imageColors: [], oldPrice: "", tags: [], available: true, model: "" };

// لو الطلب علّق (السيرفر وقف أو اتقطع) منفضلش على "جاري التطبيق" للأبد
const withTimeout = <T,>(p: Promise<T>, ms = 45000) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("الطلب أخد وقت طويل. شوف الأسعار في Supabase قبل ما تحاول تاني")), ms))]);

// تصغير الصورة قبل الرفع (أقصى 1200px) عشان الموقع يفضل سريع والمساحة متخلصش
async function compress(file: File, max = 1200, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("compress"))), "image/jpeg", quality));
}

const label = "text-[12.5px] font-semibold text-gray-600";

export default function AdminPanel({ products, models = {}, imageColors = {}, role = "owner" }: { products: Product[]; models?: Record<number, string>; imageColors?: Record<number, string[]>; role?: "owner" | "editor" }) {
  const isOwner = role === "owner";
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [shown, setShown] = useState(30);
  const [priceOpen, setPriceOpen] = useState(false);
  const [pct, setPct] = useState("10");
  const [roundTo, setRoundTo] = useState(5);
  const [priceBusy, setPriceBusy] = useState(false);

  // ألوان المنتج اللي مكتوبة في الوصف — دي الاختيارات اللي بتظهر تحت كل صورة
  const draftColors = useMemo(() => (draft ? colorsOf(draft.description) : []), [draft]);
  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);
  const filtered = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return products.filter((p) => (!cat || p.category === cat) && t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x)));
  }, [products, q, cat]);

  const openNew = () => setDraft({ ...emptyDraft, category: cat });
  const openEdit = (p: Product) => setDraft({ id: p.id, category: p.category, description: p.description, price: p.price, images: p.images, newFiles: [], imageColors: p.images.map((_, i) => imageColors[p.id]?.[i] ?? ""), oldPrice: p.old_price ? String(p.old_price) : "", tags: p.tags ?? [], available: p.available !== false, model: models[p.id] ?? "" });
  const close = () => { draft?.newFiles.forEach((f) => URL.revokeObjectURL(f.preview)); setDraft(null); };

  const addFiles = (files: FileList | null) => {
    if (!files || !draft) return;
    const added = Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    const newFiles = [...draft.newFiles, ...added].slice(0, 10);
    // اللون بيفضل متطابق مع ترتيب الصور: القديمة الأول وبعدها الجديدة (فاضية لحد ما تتحفظ)
    const imageColors = [...draft.imageColors, ...added.map(() => "")].slice(0, draft.images.length + newFiles.length);
    setDraft({ ...draft, newFiles, imageColors });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.images.length + draft.newFiles.length === 0 && !confirm("المنتج ده من غير صور. تكمّل؟")) return;
    setBusy(true);
    try {
      const uploaded: string[] = [];
      if (draft.newFiles.length) {
        const blobs = await Promise.all(draft.newFiles.map((f) => compress(f.file)));
        const targets = await createUploadUrls(blobs.length);
        const sb = browserClient();
        for (let i = 0; i < blobs.length; i++) {
          const { error } = await sb.storage.from(BUCKET).uploadToSignedUrl(targets[i].path, targets[i].token, blobs[i], { contentType: "image/jpeg", cacheControl: "31536000" });
          if (error) throw new Error(error.message);
          uploaded.push(targets[i].publicUrl);
        }
      }
      const res = await saveProduct({ id: draft.id, category: draft.category, description: draft.description, price: draft.price, images: [...draft.images, ...uploaded], oldPrice: draft.oldPrice, tags: draft.tags, available: draft.available, model: draft.model, imageColors: draft.imageColors.slice(0, draft.images.length + uploaded.length) });
      if (!res.ok) { toast(res.error, "error"); return; }
      toast(draft.id ? "تم حفظ التعديلات" : "تمت إضافة المنتج");
      if (res.warning) toast(res.warning, "info");
      close();
      router.refresh();
    } catch (err) {
      toast(`حصل خطأ: ${(err as Error).message}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`حذف «${p.description.split("|")[0]}» نهائياً؟`)) return;
    const res = await deleteProduct(p.id);
    if (res.ok) { toast("تم حذف المنتج", "info"); router.refresh(); } else toast(res.error, "error");
  };

  const priced = products.filter((p) => parsePrice(p.price) > 0);
  const sample = priced[0] ? parsePrice(priced[0].price) : null;
  const pctNum = Number(pct);
  const preview = sample !== null && Number.isFinite(pctNum) ? Math.round((sample * (1 + pctNum / 100)) / roundTo) * roundTo : null;

  const applyPrices = async () => {
    if (!Number.isFinite(pctNum) || pctNum === 0) { toast("اكتب نسبة صحيحة", "error"); return; }
    if (!confirm(`هتغيّر ${priced.length} سعر بنسبة ${pctNum}%. تكمّل؟`)) return;
    setPriceBusy(true);
    try {
      const r = await withTimeout(adjustPrices(pctNum, roundTo));
      if (r.ok) { toast(`تم تعديل ${r.count} سعر`); setPriceOpen(false); router.refresh(); }
      else toast(r.error, "error");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setPriceBusy(false);
    }
  };

  const undoPrices = async () => {
    if (!confirm("الرجوع للأسعار اللي كانت قبل آخر تعديل؟ (أي تعديل يدوي بعده على الأسعار هيتلغي)")) return;
    setPriceBusy(true);
    try {
      const r = await withTimeout(undoPriceChange());
      if (r.ok) { toast(r.count ? `تم الرجوع للأسعار القديمة (${r.count})` : "مفيش تعديل للتراجع عنه", r.count ? "success" : "info"); setPriceOpen(false); router.refresh(); }
      else toast(r.error, "error");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setPriceBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="المنتجات"
        sub={`${products.length} منتج في ${categories.length} قسم`}
        actions={
          <>
            {isOwner && <button onClick={() => setPriceOpen(true)} className="adm-btn adm-btn-ghost"><Percent size={16} /> تعديل الأسعار</button>}
            <button onClick={openNew} className="adm-btn adm-btn-primary"><Plus size={17} /> منتج جديد</button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search size={17} className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-gray-400" />
          <input className="adm-field adm-field-icon" value={q} onChange={(e) => { setQ(e.target.value); setShown(30); }} placeholder="ابحث في المنتجات" aria-label="ابحث في المنتجات" />
        </div>
        <select className="adm-field adm-field-role" value={cat} onChange={(e) => { setCat(e.target.value); setShown(30); }} aria-label="القسم">
          <option value="">كل الأقسام</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="adm-card adm-card-clip">
        <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-3">
          <p className="text-xs font-semibold text-gray-500">{filtered.length} منتج{cat ? ` في «${cat}»` : ""}{q ? ` · بحث: ${q}` : ""}</p>
          <p className="text-xs text-gray-400">معروض {Math.min(shown, filtered.length)}</p>
        </div>

        <div className="divide-y divide-[color:var(--line)]">
          {filtered.slice(0, shown).map((p) => (
            <div key={p.id} className="adm-row">
              {p.images[0]
                ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="adm-thumb" />
                : <span className="adm-thumb flex items-center justify-center text-gray-300"><ImageOff size={16} /></span>}

              <div className="min-w-40 flex-1">
                <p className="flex items-center gap-2 truncate text-[13.5px] font-semibold text-gray-800">
                  <span className="truncate">{p.description.split("|")[0]}</span>
                  {p.available === false && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">غير متاح</span>}
                </p>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {p.category}{p.created_at ? ` · ${formatDate(p.created_at)}` : ""}{(p.tags ?? []).length ? ` · ${(p.tags ?? []).map((t) => COLLECTIONS.find((c) => c.key === t)?.title ?? t).join("، ")}` : ""}{p.old_price ? ` · قبل: ${p.old_price}` : ""}
                </p>
              </div>

              <span className="shrink-0 whitespace-nowrap text-[13.5px] font-bold" style={{ color: "var(--forest)" }}>
                {p.price} <span className="text-[11.5px] font-semibold text-gray-400">ج.م</span>
              </span>

              <button onClick={() => openEdit(p)} aria-label="تعديل" title="تعديل" className="adm-icon-btn"><Pencil size={18} /></button>
              <button onClick={() => remove(p)} aria-label="حذف" title="حذف" className="adm-icon-btn adm-icon-btn-danger"><Trash2 size={18} /></button>
            </div>
          ))}

          {filtered.length === 0 && <Empty bare icon={ImageOff} text={q || cat ? "مفيش منتجات مطابقة للبحث ده." : "مفيش منتجات لسه. اضغط «منتج جديد»."} />}
        </div>
      </div>

      {shown < filtered.length && (
        <div className="mt-4 text-center">
          <button onClick={() => setShown((s) => s + 30)} className="adm-btn adm-btn-ghost">عرض المزيد ({filtered.length - shown})</button>
        </div>
      )}

      {priceOpen && (
        <Modal
          title="تعديل كل الأسعار"
          sub={`بيتطبق على ${priced.length} منتج له سعر. المنتجات اللي سعرها غير محدد مش بتتغير.`}
          onClose={() => setPriceOpen(false)}
          footer={
            <div className="space-y-2">
              <button onClick={applyPrices} disabled={priceBusy} className="adm-btn adm-btn-primary adm-btn-lg w-full">
                {priceBusy ? <><Loader2 size={18} className="animate-spin" /> جاري التطبيق...</> : "تطبيق على كل المنتجات"}
              </button>
              <button onClick={undoPrices} disabled={priceBusy} className="adm-btn adm-btn-danger w-full disabled:opacity-60">التراجع عن آخر تعديل</button>
            </div>
          }
        >
          <div>
            <label className={label} htmlFor="pct">النسبة % (اكتب رقم سالب للتخفيض)</label>
            <input id="pct" className="adm-field mt-1" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="roundTo">تقريب السعر الجديد لأقرب</label>
            <select id="roundTo" className="adm-field mt-1" value={roundTo} onChange={(e) => setRoundTo(Number(e.target.value))}>
              <option value={1}>جنيه</option>
              <option value={5}>5 جنيه</option>
              <option value={10}>10 جنيه</option>
            </select>
          </div>
          {preview !== null && sample !== null && (
            <p className="adm-note">مثال: {sample.toLocaleString("en-US")} ← <b>{preview.toLocaleString("en-US")}</b> ج.م</p>
          )}
        </Modal>
      )}

      {draft && (
        <Modal
          title={draft.id ? "تعديل منتج" : "منتج جديد"}
          onClose={close}
          footer={
            <button type="submit" form="productForm" disabled={busy} className="adm-btn adm-btn-primary adm-btn-lg w-full disabled:opacity-60">
              {busy ? <><Loader2 size={18} className="animate-spin" /> جاري الحفظ...</> : "حفظ"}
            </button>
          }
        >
          <form id="productForm" onSubmit={save} className="space-y-4">
            <div>
              <label className={label} htmlFor="cat">القسم</label>
              <input id="cat" className="adm-field mt-1" required list="cats" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="اختار قسم أو اكتب قسم جديد" />
              <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <div>
              <label className={label} htmlFor="model">الموديل (اختياري)</label>
              <input id="model" className="adm-field mt-1" value={draft.model} onChange={(e) => setDraft({ ...draft, model: e.target.value })} placeholder="مثال: SF-204" maxLength={120} />
              <p className="mt-1 text-xs text-gray-500">كود المنتج عندك. بيتحفظ في قاعدة البيانات بس ومش بيظهر في الموقع.</p>
            </div>
            <div>
              <label className={label} htmlFor="desc">الاسم والوصف</label>
              <textarea id="desc" className="adm-field mt-1 min-h-28" required value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="اسم المنتج | تفاصيل إضافية" />
              <p className="mt-1 text-xs text-gray-500">الجزء قبل العلامة | هو اللي بيظهر كعنوان.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="price">السعر (جنيه)</label>
                <input id="price" className="adm-field mt-1 adm-num" required inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="مثال: 685" />
              </div>
              <div>
                <label className={label} htmlFor="oldPrice">قبل التخفيض (اختياري)</label>
                <input id="oldPrice" className="adm-field mt-1 adm-num" inputMode="decimal" value={draft.oldPrice} onChange={(e) => setDraft({ ...draft, oldPrice: e.target.value })} placeholder="مثال: 800" />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[color:var(--line)] px-3.5 py-3">
              <input type="checkbox" className="mt-0.5 shrink-0" checked={draft.available} onChange={(e) => setDraft({ ...draft, available: e.target.checked })} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[13px] font-semibold text-gray-700">متاح للبيع</span>
                <span className="text-[12px] leading-relaxed text-gray-500">لو شلت العلامة، المنتج بيتشال من الموقع وماينفعش يتحط في السلة ولا في الطلبات</span>
              </span>
            </label>

            <div>
              <label className={label}>يظهر في أقسام الصفحة الرئيسية</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLLECTIONS.map((c) => {
                  const on = draft.tags.includes(c.key);
                  return (
                    <button type="button" key={c.key} onClick={() => setDraft({ ...draft, tags: on ? draft.tags.filter((t) => t !== c.key) : [...draft.tags, c.key] })} className={`adm-chip ${on ? "adm-chip-on" : ""}`}>
                      {c.title}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-gray-500">لو كتبت سعر قبل التخفيض أكبر من السعر، المنتج بيدخل قسم «تخفيضات» تلقائياً.</p>
            </div>

            <div>
              <label className={label}>الصور (لحد 10)</label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {draft.images.map((img, i) => (
                  <div key={img} className="flex flex-col gap-1">
                    <div className="relative aspect-square overflow-hidden rounded-[10px] border border-[color:var(--line)]">
                      <img src={imgSrc(img)} alt="" className="h-full w-full object-cover" />
                      <button type="button" aria-label="حذف الصورة" onClick={() => setDraft({ ...draft, images: draft.images.filter((_, j) => j !== i), imageColors: draft.imageColors.filter((_, j) => j !== i) })} className="absolute left-1 top-1 rounded-full bg-black/60 p-0.5 text-white"><X size={14} /></button>
                    </div>
                    {/* لون الصورة: بيظهر للعميل كدايرة، ولما يختاره الصورة بتتغير للصورة دي */}
                    <select
                      aria-label={`لون الصورة ${i + 1}`}
                      value={draft.imageColors[i] ?? ""}
                      onChange={(e) => {
                        const next = [...draft.imageColors];
                        next[i] = e.target.value;
                        setDraft({ ...draft, imageColors: next });
                      }}
                      className="adm-field !px-1.5 !py-1 text-[11px]"
                    >
                      <option value="">بدون لون</option>
                      {draftColors.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                ))}
                {draft.newFiles.map((f, i) => {
                  const at = draft.images.length + i;
                  return (
                    <div key={f.preview} className="flex flex-col gap-1">
                      <div className="relative aspect-square overflow-hidden rounded-[10px] border-2 border-[color:var(--brass)]">
                        <img src={f.preview} alt="" className="h-full w-full object-cover" />
                        <button type="button" aria-label="إزالة" onClick={() => { URL.revokeObjectURL(f.preview); setDraft({ ...draft, newFiles: draft.newFiles.filter((_, j) => j !== i), imageColors: draft.imageColors.filter((_, j) => j !== at) }); }} className="absolute left-1 top-1 rounded-full bg-black/60 p-0.5 text-white"><X size={14} /></button>
                      </div>
                      <select
                        aria-label={`لون الصورة ${at + 1}`}
                        value={draft.imageColors[at] ?? ""}
                        onChange={(e) => {
                          const next = [...draft.imageColors];
                          next[at] = e.target.value;
                          setDraft({ ...draft, imageColors: next });
                        }}
                        className="adm-field !px-1.5 !py-1 text-[11px]"
                      >
                        <option value="">بدون لون</option>
                        {draftColors.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  );
                })}
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-[color:var(--line)] text-xs text-gray-500 hover:border-[color:var(--forest)]">
                  <ImagePlus size={20} /> إضافة
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                </label>
              </div>
              {draftColors.length === 0 ? (
                <p className="mt-1 text-xs text-gray-500">عشان تحدد لون لكل صورة، اكتب سطر «الألوان: أحمر، كحلي، ...» في الوصف الأول.</p>
              ) : (
                <p className="mt-1 text-xs text-gray-500">تحت كل صورة اختار اللون اللي فيها. العميل لما يختار اللون ده، الصورة دي هي اللي تظهر.</p>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
