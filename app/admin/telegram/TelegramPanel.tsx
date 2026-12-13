"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, Loader2, X } from "lucide-react";
import { formatDate } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { approvePost, rejectPost } from "./actions";

export type PendingPost = {
  key: string; ids: number[]; channel: string; date: string; caption: string;
  description: string; price: string; category: string;
};

const labelCls = "block text-xs font-semibold text-gray-500 mb-1";

// كل منشور له كارت مستقل بحالته الخاصة (الاسم والسعر والقسم والصور المستبعدة)
function PostCard({ post, categories, onDone }: { post: PendingPost; categories: string[]; onDone: () => void }) {
  const toast = useToast();
  const [description, setDescription] = useState(post.description ?? "");
  const [price, setPrice] = useState(post.price ?? "");
  const [category, setCategory] = useState(post.category ?? "");
  const [dropped, setDropped] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const kept = post.ids.filter((id) => !dropped.includes(id));
  const toggle = (id: number) => setDropped((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));

  const approve = async () => {
    if (kept.length === 0) { toast("لازم تسيب صورة واحدة على الأقل", "error"); return; }
    setBusy(true);
    try {
      const r = await approvePost({ ids: kept, dropIds: dropped, category, description, price });
      if (r.ok) { toast("تم نشر المنتج على الموقع"); onDone(); }
      else toast(r.error, "error");
    } catch (e) {
      toast(`حصل خطأ: ${(e as Error).message}`, "error");
    } finally { setBusy(false); }
  };

  const reject = async () => {
    if (!confirm("رفض المنشور ده؟ مش هينزل على الموقع.")) return;
    setBusy(true);
    const r = await rejectPost(post.ids);
    setBusy(false);
    if (r.ok) { toast("تم الرفض", "info"); onDone(); }
    else toast(r.error, "error");
  };

  return (
    <div className="card p-4 md:p-5">
      <div className="flex gap-2 overflow-x-auto pb-3">
        {post.ids.map((id) => {
          const off = dropped.includes(id);
          return (
            <div key={id} className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/telegram/photo?id=${id}`} alt="" loading="lazy" className={`h-44 w-auto rounded-lg bg-gray-100 object-cover transition-opacity ${off ? "opacity-30" : ""}`} />
              {post.ids.length > 1 && (
                <button type="button" onClick={() => toggle(id)} aria-label={off ? "رجّع الصورة" : "شيل الصورة"}
                  className="absolute top-1.5 left-1.5 text-xs font-bold rounded-full px-2.5 py-1 shadow bg-white/95 text-gray-700 hover:bg-white">
                  {off ? "رجّعها" : "شيلها ✕"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-gray-500 mb-3">من قناة «{post.channel || "؟"}» • {formatDate(post.date)} • {kept.length} صورة هتنزل</p>
      {post.caption && <p className="text-xs text-gray-400 mb-3 whitespace-pre-line bg-[color:var(--stone)] rounded-lg p-2">النص الأصلي في تليجرام:{"\n"}{post.caption}</p>}

      <div className="grid md:grid-cols-5 gap-3">
        <div className="md:col-span-3">
          <label className={labelCls}>اسم المنتج (من غير إيموشن)</label>
          <input className="field" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اكتب اسم المنتج" />
        </div>
        <div>
          <label className={labelCls}>السعر (ج.م)</label>
          <input className="field" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="السعر" />
        </div>
        <div>
          <label className={labelCls}>القسم اللي هينزل فيه</label>
          <input className="field" list={`cats-${post.key}`} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="القسم" />
          <datalist id={`cats-${post.key}`}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
      </div>

      <div className="flex gap-2 mt-4 justify-end">
        <button onClick={reject} disabled={busy} className="chip flex items-center gap-1.5 disabled:opacity-50"><X size={16} /> رفض</button>
        <button onClick={approve} disabled={busy} className="btn-accent px-6 py-2.5 flex items-center gap-2 disabled:opacity-60">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} موافقة ونشر
        </button>
      </div>
    </div>
  );
}

export default function TelegramPanel({ posts, categories }: { posts: PendingPost[]; categories: string[] }) {
  const router = useRouter();
  const [gone, setGone] = useState<Set<string>>(new Set());
  const list = posts.filter((p) => !gone.has(p.key));
  const done = (key: string) => { setGone((g) => new Set(g).add(key)); router.refresh(); };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="text-gray-500 hover:text-[color:var(--forest)] transition-colors" aria-label="رجوع"><ArrowRight size={24} /></Link>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800">منشورات تليجرام</h1>
          <p className="text-sm text-gray-500">{list.length} منشور مستني موافقتك. راجع الاسم والسعر والقسم (وتقدر تشيل أي صورة) وبعدها وافق.</p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card text-center py-16 px-6 text-gray-500">مفيش منشورات جديدة دلوقتي. أول ما تنزل بوست في القناة هيظهر هنا.</div>
      ) : (
        <div className="space-y-5">
          {list.map((p) => <PostCard key={p.key} post={p} categories={categories} onDone={() => done(p.key)} />)}
        </div>
      )}
    </div>
  );
}
