"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Trash2, ImagePlus, X, LogOut, Loader2, Tag, Percent } from "lucide-react";
import type { Product } from "../lib/types";
import { norm, imgSrc, formatDate, parsePrice } from "../lib/utils";
import { COLLECTIONS } from "../lib/collections";
import { browserClient } from "../lib/supabase-browser";
import { useToast } from "../components/Toast";
import { createUploadUrls, saveProduct, deleteProduct, logout, addToOffers, adjustPrices, undoPriceChange } from "./actions";

const BUCKET = "product-images";
type NewFile = { file: File; preview: string };
type Draft = { id?: number; category: string; description: string; price: string; images: string[]; newFiles: NewFile[]; toOffers: boolean; oldPrice: string; tags: string[] };
const emptyDraft: Draft = { category: "", description: "", price: "", images: [], newFiles: [], toOffers: false, oldPrice: "", tags: [] };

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

export default function AdminPanel({ products }: { products: Product[] }) {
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

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);
  const filtered = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    return products.filter((p) => (!cat || p.category === cat) && t.every((x) => norm(`${p.description} ${p.category} ${p.price}`).includes(x)));
  }, [products, q, cat]);

  const openNew = () => setDraft({ ...emptyDraft, category: cat });
  const openEdit = (p: Product) => setDraft({ id: p.id, category: p.category, description: p.description, price: p.price, images: p.images, newFiles: [], toOffers: false, oldPrice: p.old_price ? String(p.old_price) : "", tags: p.tags ?? [] });
  const close = () => { draft?.newFiles.forEach((f) => URL.revokeObjectURL(f.preview)); setDraft(null); };

  const addFiles = (files: FileList | null) => {
    if (!files || !draft) return;
    const added = Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setDraft({ ...draft, newFiles: [...draft.newFiles, ...added].slice(0, 10) });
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
      const res = await saveProduct({ id: draft.id, category: draft.category, description: draft.description, price: draft.price, images: [...draft.images, ...uploaded], addToOffers: draft.toOffers, oldPrice: draft.oldPrice, tags: draft.tags });
      if (!res.ok) { toast(res.error, "error"); return; }
      toast(draft.id ? "تم حفظ التعديلات" : "تمت إضافة المنتج");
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
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800">لوحة التحكم</h1>
          <p className="text-sm text-gray-500">{products.length} منتج في {categories.length} قسم</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPriceOpen(true)} className="chip flex items-center gap-1.5"><Percent size={16} /> تعديل الأسعار</button>
          <Link href="/admin/sections" className="chip flex items-center">أقسام الرئيسية</Link>
          <Link href="/admin/telegram" className="chip flex items-center">منشورات تليجرام</Link>
          <Link href="/admin/bride" className="chip flex items-center">عرض العروسة</Link>
          <Link href="/offers" className="chip flex items-center">العروض</Link>
          <button onClick={openNew} className="btn-accent px-5 py-2.5 flex items-center gap-2"><Plus size={18} /> منتج جديد</button>
          <button onClick={async () => { await logout(); router.refresh(); }} className="chip flex items-center gap-2"><LogOut size={16} /> خروج</button>
        </div>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        <input className="field flex-1 min-w-48" value={q} onChange={(e) => { setQ(e.target.value); setShown(30); }} placeholder="ابحث في المنتجات" />
        <select className="field w-auto" value={cat} onChange={(e) => { setCat(e.target.value); setShown(30); }} aria-label="القسم">
          <option value="">كل الأقسام</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="card divide-y divide-[color:var(--line)]">
        {filtered.slice(0, shown).map((p) => (
          <div key={p.id} className="p-3 flex items-center gap-3">
            {p.images[0] ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="w-16 h-16 rounded-lg object-cover bg-gray-100" /> : <span className="w-16 h-16 rounded-lg bg-gray-100" />}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800 truncate">{p.description.split("|")[0]}</p>
              <p className="text-xs text-gray-500">{p.category}{p.created_at ? ` · ${formatDate(p.created_at)}` : ""}{(p.tags ?? []).length ? ` · ${(p.tags ?? []).map((t) => COLLECTIONS.find((c) => c.key === t)?.title ?? t).join("، ")}` : ""}{p.old_price ? ` · قبل: ${p.old_price}` : ""}</p>
            </div>
            <span className="font-bold price shrink-0">{p.price} ج.م</span>
            <button onClick={async () => { const r = await addToOffers(p.id); if (r.ok) toast("تمت الإضافة لصفحة العروض"); else toast(r.error, "error"); }} aria-label="إضافة للعروض" title="إضافة للعروض" className="p-2 text-gray-500 hover:text-[color:var(--brass)]"><Tag size={18} /></button>
            <button onClick={() => openEdit(p)} aria-label="تعديل" className="p-2 text-gray-500 hover:text-[color:var(--forest)]"><Pencil size={18} /></button>
            <button onClick={() => remove(p)} aria-label="حذف" className="p-2 text-red-500 hover:text-red-700"><Trash2 size={18} /></button>
          </div>
        ))}
        {filtered.length === 0 && <p className="p-8 text-center text-gray-500">مفيش منتجات.</p>}
      </div>
      {shown < filtered.length && (
        <div className="text-center mt-5"><button onClick={() => setShown((s) => s + 30)} className="btn-primary px-6 py-2.5">عرض المزيد ({filtered.length - shown})</button></div>
      )}

      {priceOpen && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <div className="rise bg-white rounded-3xl p-6 w-full max-w-md my-4 space-y-4 relative">
              <button type="button" onClick={() => setPriceOpen(false)} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800">تعديل كل الأسعار</h2>
              <p className="text-sm text-gray-600 leading-relaxed">بيتطبق على {priced.length} منتج له سعر. المنتجات اللي سعرها غير محدد مش بتتغير. بيتحفظ الأصل وتقدر ترجع بعده.</p>

              <div>
                <label className="text-sm font-semibold text-gray-600">النسبة % (اكتب رقم سالب للتخفيض)</label>
                <input className="field mt-1" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">تقريب السعر الجديد لأقرب</label>
                <select className="field mt-1" value={roundTo} onChange={(e) => setRoundTo(Number(e.target.value))}>
                  <option value={1}>جنيه</option>
                  <option value={5}>5 جنيه</option>
                  <option value={10}>10 جنيه</option>
                </select>
              </div>

              {preview !== null && sample !== null && (
                <p className="rounded-xl bg-[color:var(--stone)] px-4 py-3 text-sm text-gray-700">مثال: {sample.toLocaleString()} ← <b>{preview.toLocaleString()}</b> ج.م</p>
              )}

              <button onClick={applyPrices} disabled={priceBusy} className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-60">
                {priceBusy ? <><Loader2 size={20} className="animate-spin" /> جاري التطبيق...</> : "تطبيق على كل المنتجات"}
              </button>
              <button onClick={undoPrices} disabled={priceBusy} className="w-full text-sm font-semibold text-red-600 hover:underline disabled:opacity-60">التراجع عن آخر تعديل</button>
            </div>
          </div>
        </div>
      )}

      {draft && (
        <div className="fixed inset-0 z-[70] bg-black/55 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="min-h-full flex items-start justify-center p-4">
            <form onSubmit={save} className="rise bg-white rounded-3xl p-6 w-full max-w-lg my-4 space-y-4 relative">
              <button type="button" onClick={close} aria-label="إغلاق" className="absolute top-4 left-4 p-2 text-gray-500"><X size={22} /></button>
              <h2 className="text-xl font-extrabold text-gray-800">{draft.id ? "تعديل منتج" : "منتج جديد"}</h2>

              <div>
                <label className="text-sm font-semibold text-gray-600">القسم</label>
                <input className="field mt-1" required list="cats" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="اختار قسم أو اكتب قسم جديد" />
                <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">الاسم والوصف</label>
                <textarea className="field mt-1 min-h-28" required value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="اسم المنتج | المقاس | الخامة | الألوان المتاحة" />
                <p className="text-xs text-gray-500 mt-1">اللي بعد علامة | بيظهر في صفحة المنتج كتفاصيل.</p>
                <p className="text-xs text-gray-500 mt-1">الجزء قبل العلامة | هو اللي بيظهر كعنوان.</p>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">السعر (جنيه)</label>
                <input className="field mt-1" required inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="مثال: 685" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-600">السعر قبل التخفيض (اختياري)</label>
                <input className="field mt-1" inputMode="decimal" value={draft.oldPrice} onChange={(e) => setDraft({ ...draft, oldPrice: e.target.value })} placeholder="مثال: 800 (لازم يكون أكبر من السعر الحالي)" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">يظهر في أقسام الصفحة الرئيسية</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLLECTIONS.map((c) => {
                    const on = draft.tags.includes(c.key);
                    return (
                      <button type="button" key={c.key} onClick={() => setDraft({ ...draft, tags: on ? draft.tags.filter((t) => t !== c.key) : [...draft.tags, c.key] })} className={`chip ${on ? "chip-active" : ""}`}>
                        {c.title}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-500 mt-1">لو كتبت سعر قبل التخفيض أكبر من السعر، المنتج بيدخل قسم "تخفيضات" تلقائياً.</p>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-600">الصور (لحد 10)</label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {draft.images.map((img, i) => (
                    <div key={img} className="relative aspect-square rounded-lg overflow-hidden border border-[color:var(--line)]">
                      <img src={imgSrc(img)} alt="" className="w-full h-full object-cover" />
                      <button type="button" aria-label="حذف الصورة" onClick={() => setDraft({ ...draft, images: draft.images.filter((_, j) => j !== i) })} className="absolute top-1 left-1 bg-black/60 text-white rounded-full p-0.5"><X size={14} /></button>
                    </div>
                  ))}
                  {draft.newFiles.map((f, i) => (
                    <div key={f.preview} className="relative aspect-square rounded-lg overflow-hidden border-2 border-[color:var(--brass)]">
                      <img src={f.preview} alt="" className="w-full h-full object-cover" />
                      <button type="button" aria-label="إزالة" onClick={() => { URL.revokeObjectURL(f.preview); setDraft({ ...draft, newFiles: draft.newFiles.filter((_, j) => j !== i) }); }} className="absolute top-1 left-1 bg-black/60 text-white rounded-full p-0.5"><X size={14} /></button>
                    </div>
                  ))}
                  <label className="aspect-square rounded-lg border-2 border-dashed border-[color:var(--line)] flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-[color:var(--forest)] text-xs gap-1">
                    <ImagePlus size={22} /> إضافة
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                  </label>
                </div>
              </div>

              {!draft.id && (
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={draft.toOffers} onChange={(e) => setDraft({ ...draft, toOffers: e.target.checked })} className="w-4 h-4" />
                  أضفه كمان لصفحة العروض
                </label>
              )}

              <button disabled={busy} className="btn-primary w-full py-3.5 text-lg flex items-center justify-center gap-2 disabled:opacity-60">
                {busy ? <><Loader2 size={20} className="animate-spin" /> جاري الحفظ...</> : "حفظ"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
