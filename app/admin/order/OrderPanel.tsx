"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, GripVertical, Loader2, RotateCcw, Search } from "lucide-react";
import type { Product } from "../../lib/types";
import { imgSrc, norm, titleOf } from "../../lib/utils";
import { saveProductOrder } from "../actions";
import { Empty, PageHeader } from "../ui";
import { useToast } from "../../components/Toast";

type Tab = "cat" | "home";
const LAST = Number.MAX_SAFE_INTEGER;

export default function OrderPanel({ products }: { products: Product[] }) {
  const router = useRouter();
  const toast = useToast();

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  // ترتيب الرئيسية الحالي: اللي ليه رقم home_order الأول، والباقي بترتيبه العادي (الترتيب مستقر)
  const homeIds = useMemo(() => [...products].sort((a, b) => (a.home_order ?? LAST) - (b.home_order ?? LAST)).map((p) => p.id), [products]);

  const [tab, setTab] = useState<Tab>("cat");
  const [cat, setCat] = useState(categories[0] ?? "");
  const [ids, setIds] = useState<number[]>([]);
  const [dirty, setDirty] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const listFor = (t: Tab, c: string) => (t === "home" ? homeIds : products.filter((p) => p.category === c).map((p) => p.id));

  // القايمة بتتبني من جديد لما نغيّر التاب أو القسم، أو لما الصفحة تحدّث بياناتها بعد الحفظ
  useEffect(() => {
    setIds(listFor(tab, cat));
    setDirty(false);
    setQ("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, cat, products]);

  const dirtyGuard = () => !dirty || confirm("فيه ترتيب متغيّر مش محفوظ. تسيبه؟");

  /* ---------- السحب: المؤشر (ماوس أو صباع) بيتحسب من المقبض بس ---------- */
  const [drag, setDrag] = useState<{ id: number; overId: number | null; below: boolean } | null>(null);
  const dragRef = useRef<{ id: number; overId: number | null; below: boolean } | null>(null);
  const pressRef = useRef<{ id: number; y: number; active: boolean } | null>(null);
  const setDragBoth = (v: { id: number; overId: number | null; below: boolean } | null) => { dragRef.current = v; setDrag(v); };

  // أقرب حاوية بتتحرك، عشان القايمة تتزحلق لوحدها لما نسحب لفوق أو لتحت
  const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
    let n = el?.parentElement ?? null;
    while (n) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 4) return n;
      n = n.parentElement;
    }
    return null;
  };

  const moveTo = (fromId: number, toId: number, below: boolean) => {
    if (fromId === toId) return;
    const from = ids.indexOf(fromId);
    if (from < 0 || !ids.includes(toId)) return;
    const next = [...ids];
    const [item] = next.splice(from, 1);
    const idx = next.indexOf(toId);
    next.splice(below ? idx + 1 : idx, 0, item);
    setIds(next);
    setDirty(true);
  };

  const nudge = (id: number, dir: -1 | 1) => {
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    setIds(next);
    setDirty(true);
  };

  const reset = () => {
    setIds(listFor(tab, cat));
    setDirty(false);
    setQ("");
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await saveProductOrder({ scope: tab === "home" ? "home" : "category", category: cat, ids });
      if (!res.ok) { toast(res.error, "error"); return; }
      setDirty(false);
      toast(tab === "home" ? "تم حفظ ترتيب الرئيسية" : `تم حفظ ترتيب قسم ${cat}`);
      router.refresh();
    } catch (err) {
      toast(`حصل خطأ: ${(err as Error).message}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const searching = q.trim() !== "";
  const tokens = norm(q).split(" ").filter(Boolean);
  const rows = searching
    ? ids.filter((id) => {
        const p = byId.get(id);
        if (!p) return false;
        const hay = norm(`${p.description} ${p.category} ${p.price} ${p.id}`);
        return tokens.every((t) => hay.includes(t));
      })
    : ids;

  return (
    <div>
      <PageHeader
        title="ترتيب المنتجات"
        sub="اسحب المنتج من المقبض، أو استخدم السهمين. الترتيب ده هو اللي الزوار بيشوفوه قبل أي فرز يختاره العميل. التغيير مايتحفظش غير لما تدوس «حفظ الترتيب»."
      />

      {/* التابين: ترتيب جوه القسم / ترتيب الرئيسية */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => { if (tab !== "cat" && dirtyGuard()) setTab("cat"); }} className={`adm-chip ${tab === "cat" ? "adm-chip-on" : ""}`}>جوه الأقسام</button>
        <button type="button" onClick={() => { if (tab !== "home" && dirtyGuard()) setTab("home"); }} className={`adm-chip ${tab === "home" ? "adm-chip-on" : ""}`}>الصفحة الرئيسية</button>
      </div>

      {tab === "cat" ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label htmlFor="order-cat" className="text-[13px] font-semibold text-gray-600">القسم:</label>
          <select id="order-cat" value={cat} onChange={(e) => { if (dirtyGuard()) setCat(e.target.value); }} className="adm-field max-w-[240px]">
            {categories.map((c) => {
              const n = products.filter((p) => p.category === c).length;
              return <option key={c} value={c}>{c} ({n})</option>;
            })}
          </select>
          <span className="text-xs text-gray-500">{ids.length} منتج في القسم</span>
        </div>
      ) : (
        <div className="mb-3 space-y-2">
          <p className="adm-note">أول ٢٤ منتج في القايمة دي هما أول اللي بيظهر في الصفحة الرئيسية. اللي مالهوش رقم بييجي بعد المرتّبين بترتيبه القديم، ومش بيختفي من حاجة.</p>
          <div className="relative max-w-sm">
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر على منتج بالاسم أو الكود" aria-label="بحث في المنتجات" className="adm-field w-full pr-9" />
          </div>
          {searching && <p className="text-xs text-gray-500">البحث بيوريك مكان المنتج بس. امسح البحث عشان تسحب وترتّب.</p>}
        </div>
      )}

      <div className="divide-y divide-[color:var(--line)] rounded-[10px] border border-[color:var(--line)] bg-white">
        {rows.length === 0 ? (
          <Empty bare text={searching ? "مفيش منتج مطابق للبحث" : "مفيش منتجات في القسم ده"} />
        ) : (
          rows.map((id) => {
            const p = byId.get(id);
            if (!p) return null;
            const pos = ids.indexOf(id) + 1;
            const over = drag?.overId === id;
            return (
              <div
                key={id}
                data-row-id={id}
                style={over ? { boxShadow: drag?.below ? "inset 0 -2px 0 0 #0f766e" : "inset 0 2px 0 0 #0f766e" } : undefined}
                className={`flex items-center gap-2 p-2 ${drag?.id === id ? "opacity-50" : ""}`}
              >
                <span className="w-8 shrink-0 text-center text-xs font-bold tabular-nums text-gray-500">{pos}</span>

                {!searching && (
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label="اسحب لترتيب المنتج"
                    title="اسحب من هنا لترتيب المنتج"
                    onPointerDown={(e) => {
                      if (e.pointerType === "mouse" && e.button !== 0) return;
                      e.preventDefault();
                      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* مش كل المتصفحات بتدعم الحبس */ }
                      pressRef.current = { id, y: e.clientY, active: false };
                    }}
                    onPointerMove={(e) => {
                      const pr = pressRef.current;
                      if (!pr || pr.id !== id) return;
                      if (!pr.active) {
                        if (Math.abs(e.clientY - pr.y) < 6) return; // نقرة عادية مش سحب
                        pr.active = true;
                        setDragBoth({ id, overId: null, below: false });
                      }
                      const el = document.elementFromPoint(e.clientX, e.clientY);
                      const row = el ? (el.closest("[data-row-id]") as HTMLElement | null) : null;
                      const overId = row ? Number(row.dataset.rowId) : null;
                      if (row && overId !== null && overId !== id) {
                        const r = row.getBoundingClientRect();
                        const below = e.clientY > r.top + r.height / 2;
                        const cur = dragRef.current;
                        if (!cur || cur.overId !== overId || cur.below !== below) setDragBoth({ id, overId, below });
                      } else if (dragRef.current?.overId !== null) {
                        setDragBoth({ id, overId: null, below: false });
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
                )}

                {p.images?.[0]
                  ? <img src={imgSrc(p.images[0])} alt="" loading="lazy" decoding="async" className="adm-thumb !h-10 !w-10" />
                  : <span className="adm-thumb !h-10 !w-10" />}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-gray-800">{titleOf(p.description)}</p>
                  <p className="truncate text-xs text-gray-500">{tab === "home" ? `${p.category} · ` : ""}{p.price} ج.م · كود {p.id}</p>
                </div>

                {!searching && (
                  <div className="flex flex-col gap-0.5">
                    <button type="button" onClick={() => nudge(id, -1)} disabled={pos <= 1} className="adm-icon-btn !h-6 !w-6 disabled:opacity-30" aria-label="طلّعه لفوق"><ChevronUp size={14} /></button>
                    <button type="button" onClick={() => nudge(id, 1)} disabled={pos >= ids.length} className="adm-icon-btn !h-6 !w-6 disabled:opacity-30" aria-label="نزّله لتحت"><ChevronDown size={14} /></button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="sticky bottom-2 z-10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color:var(--line)] bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="text-xs font-semibold text-gray-600">{dirty ? "فيه ترتيب متغيّر لسه ماتحفظش" : "الترتيب محفوظ ومطابق للموقع"}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={reset} disabled={!dirty || busy} className="adm-btn adm-btn-ghost adm-btn-sm disabled:opacity-40">
            <RotateCcw size={15} /> تراجع
          </button>
          <button type="button" onClick={save} disabled={!dirty || busy} className="adm-btn adm-btn-primary adm-btn-sm disabled:opacity-40">
            {busy ? <Loader2 size={15} className="animate-spin" /> : null} حفظ الترتيب
          </button>
        </div>
      </div>
    </div>
  );
}
