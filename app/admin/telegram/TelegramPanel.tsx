"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Send, X } from "lucide-react";
import { formatDate, fmtPrice } from "../../lib/utils";
import { useToast } from "../../components/Toast";
import { approvePost, rejectPost } from "./actions";
import { Empty, PageHeader } from "../ui";

export type PendingPost = {
  key: string; ids: number[]; channel: string; date: string; caption: string;
  description: string; price: string; category: string;
  rawPrice?: string; // السعر المكتوب في بوست تليجرام قبل الزيادة (للعرض بس)
  categoryWhy?: string; // ليه اقترحنا القسم ده (من الاسم/من الكلمة/من اسم القناة)
};

const labelCls = "text-[12.5px] font-semibold text-gray-600";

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
    <div className="adm-card adm-card-clip">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--line)] px-5 py-3">
        <p className="text-xs font-semibold text-gray-500">من قناة «{post.channel || "؟"}» · {formatDate(post.date)}</p>
        <p className="text-xs text-gray-400">{kept.length} صورة هتنزل من {post.ids.length}</p>
      </div>

      <div className="flex gap-2 overflow-x-auto p-4">
        {post.ids.map((id) => {
          const off = dropped.includes(id);
          return (
            <div key={id} className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/telegram/photo?id=${id}`} alt="" loading="lazy" className={`h-40 w-auto rounded-[10px] bg-gray-100 object-cover transition-opacity ${off ? "opacity-30" : ""}`} />
              {post.ids.length > 1 && (
                <button type="button" onClick={() => toggle(id)} aria-label={off ? "رجّع الصورة" : "شيل الصورة"}
                  className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-bold text-gray-700 shadow hover:bg-white">
                  {off ? "رجّعها" : "شيلها ✕"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {post.caption && <p className="mx-4 mb-3 whitespace-pre-line rounded-[10px] bg-[color:var(--stone)] p-2.5 text-xs text-gray-500">النص الأصلي في تليجرام:{"\n"}{post.caption}</p>}

      <div className="grid gap-3 px-4 pb-4 md:grid-cols-5">
        <div className="md:col-span-3">
          <label className={labelCls} htmlFor={`d-${post.key}`}>اسم المنتج (من غير إيموشن)</label>
          <input id={`d-${post.key}`} className="adm-field mt-1" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اكتب اسم المنتج" />
        </div>
        <div>
          <label className={labelCls} htmlFor={`p-${post.key}`}>السعر اللي هينزل على الموقع (ج.م)</label>
          <input id={`p-${post.key}`} className="adm-field mt-1 adm-num" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="السعر" />
          {post.rawPrice && (
            <p className="mt-1 text-[11.5px] font-semibold text-gray-400">
              في تليجرام {fmtPrice(post.rawPrice)} ج.م · زايد 10% ومقرّب لأقرب 5 جنيه. اللي في الخانة هو اللي هينزل.
            </p>
          )}
        </div>
        <div>
          <label className={labelCls} htmlFor={`c-${post.key}`}>القسم اللي هينزل فيه</label>
          <input id={`c-${post.key}`} className="adm-field mt-1" list={`cats-${post.key}`} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="القسم" />
          <datalist id={`cats-${post.key}`}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
          {post.categoryWhy && <p className="mt-1 text-[11.5px] font-semibold text-gray-400">اقتراح {post.categoryWhy}</p>}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--line)] px-4 py-3">
        <button onClick={reject} disabled={busy} className="adm-btn adm-btn-danger adm-btn-sm"><X size={16} /> رفض</button>
        <button onClick={approve} disabled={busy} className="adm-btn adm-btn-primary adm-btn-sm">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} موافقة ونشر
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
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="منشورات تليجرام"
        sub={`${list.length} منشور مستني موافقتك. السعر بيفتح على سعر البوست + 10% ومقرّب لأقرب 5 جنيه — راجعه وعدّله لو حبّ (وتقدر تشيل أي صورة) وبعدها وافق.`}
      />

      {list.length === 0 ? (
        <div className="adm-card">
          <Empty bare icon={Send} text="مفيش منشورات جديدة دلوقتي. أول ما تنزل بوست في القناة هيظهر هنا." />
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((p) => <PostCard key={p.key} post={p} categories={categories} onDone={() => done(p.key)} />)}
        </div>
      )}
    </div>
  );
}
