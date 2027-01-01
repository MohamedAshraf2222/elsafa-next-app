"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Search, X, MessageCircle, ArrowLeft, ShoppingBag, Check } from "lucide-react";
import { buildIndex, search as runSearch, type CompiledIndex, type SearchDoc, type SearchResult, type SearchHit } from "../lib/search";
import { parsePrice, waLink, PRICE_ON_REQUEST } from "../lib/utils";
import { useCart } from "../context/CartContext";

// الفهرس بيتجاب مرة واحدة ويتخزن في الذاكرة + sessionStorage، فالبحث بعد كده بيحصل في المتصفح
// من غير أي طلب شبكة مع كل حرف. مناسب للخطوط الضعيفة وللكتالوج الصغير (853 منتج).
const STORE_KEY = "safa-search-index-v2";
let memIndex: CompiledIndex | null = null;
let loading: Promise<CompiledIndex> | null = null;

function loadIndex(): Promise<CompiledIndex> {
  if (memIndex) return Promise.resolve(memIndex);
  if (loading) return loading;
  loading = (async () => {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) {
        const docs = JSON.parse(raw) as SearchDoc[];
        if (Array.isArray(docs) && docs.length) {
          memIndex = buildIndex(docs);
          return memIndex;
        }
      }
    } catch { /* التخزين متقفل أو الملف قديم — بنكمل بالطلب العادي */ }
    const res = await fetch("/api/search-index");
    const data = await res.json();
    const docs: SearchDoc[] = Array.isArray(data?.docs) ? data.docs : [];
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(docs)); } catch { /* مش مشكلة */ }
    memIndex = buildIndex(docs);
    return memIndex;
  })();
  return loading;
}

function Row({ hit, onPick }: { hit: SearchHit; onPick: () => void }) {
  const price = parsePrice(hit.price);
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const canAdd = Number.isFinite(price) && price > 0;
  return (
    <div className="search-row flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-[color:var(--stone)] transition-colors">
      <Link href={`/product/${hit.id}`} onClick={onPick} className="flex items-center gap-3 min-w-0 flex-1">
        <span className="s-thumb w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-gray-100">
          {hit.img ? <img src={hit.img} alt="" loading="lazy" className="w-full h-full object-cover" /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="s-name block text-[13.5px] font-bold leading-snug line-clamp-2">{hit.name}</span>
          <span className="s-meta block text-[12.5px] text-gray-500 font-semibold">كود {hit.code} · {hit.cat}</span>
        </span>
        <span className="s-price shrink-0 text-[14px] font-extrabold tabular-nums" data-price style={{ color: "var(--forest)" }}>
          {canAdd ? `${price.toLocaleString("en-US")} ج.م` : PRICE_ON_REQUEST}
        </span>
      </Link>
      {canAdd && (
        <button type="button" data-cta aria-label={`أضف ${hit.name} إلى السلة`}
          onClick={() => {
            addToCart({ id: hit.id, description: hit.name, price, image: hit.img || "" });
            setAdded(true);
            setTimeout(() => setAdded(false), 1200);
          }}
          className="s-add shrink-0 h-11 w-11 flex items-center justify-center rounded-lg text-white transition-colors"
          style={{ background: added ? "var(--brass)" : "var(--forest)" }}>
          {added ? <Check size={16} /> : <ShoppingBag size={16} />}
        </button>
      )}
    </div>
  );
}

function WhatsAppFallback({ onPick, compact }: { onPick: () => void; compact?: boolean }) {
  return (
    <div className={compact ? "border-t border-[color:var(--line)] p-3" : "border-t border-[color:var(--line)] px-4 py-3 bg-white"}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-extrabold leading-tight">مش لاقي اللي بتدور عليه؟</p>
          <p className="text-[12.5px] text-gray-500 font-semibold leading-tight">ابعت صورة أو كود على واتساب ونقولك عليه</p>
        </div>
        <a href={waLink("مش لاقي منتج على الموقع، ممكن أسأل عن")} target="_blank" rel="noopener noreferrer" onClick={onPick}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[12.5px] font-extrabold text-white"
          style={{ background: "#1faa54" }}>
          <MessageCircle size={16} /> واتساب
        </a>
      </div>
    </div>
  );
}

export default function SearchBox() {
  const [idx, setIdx] = useState<CompiledIndex | null>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult | null>(null);
  const [overlay, setOverlay] = useState(false); // شاشة كاملة على الموبايل
  const [drop, setDrop] = useState(false);       // قائمة منسدلة على الكمبيوتر
  const [mounted, setMounted] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const desktopInput = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  // الصفحة ممكن تتفتح بـ ?q=... (رابط مشترك أو «شوف كل النتائج»)، فخانة البحث بتعرض الكلمة
  // المفلتر بيها بدل ما تفضل فاضية. وبنحدّثها كمان لو العنوان اتغيّر بالرجوع/التقدّم.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setQ(q);
    };
    read();
    // والرئيسية بتقولنا لما الفلتر يتلغى (مسح الفلاتر / الضغط على الرئيسية) فبنفضّي الخانة
    const onQuery = (e: Event) => setQ(String((e as CustomEvent).detail ?? ""));
    window.addEventListener("popstate", read);
    window.addEventListener("safa:query", onQuery);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("safa:query", onQuery);
    };
  }, []);

  const warm = useCallback(() => { loadIndex().then(setIdx).catch(() => setIdx(null)); }, []);

  // البحث بيتنفذ بعد ما الزائر يبطّل يكتب 120 مللي — وفي المتصفح، مش على السيرفر
  useEffect(() => {
    if (!idx) return;
    const t = setTimeout(() => setRes(runSearch(idx, q, 8)), 120);
    return () => clearTimeout(t);
  }, [q, idx]);

  // فتح شاشة البحث على الموبايل ميمسحش الكلمة اللي اتكتبت: العميل بيرجع يزوّد على بحثه
  // (لحاف -> لحاف الفرعونية) بدل ما يكتبه من الأول. الكيرسور بيروح آخر الكلمة.
  const mobileInput = useRef<HTMLInputElement>(null);
  const openMobile = () => {
    setOverlay(true);
    warm();
    requestAnimationFrame(() => {
      const el = mobileInput.current;
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
  };
  const closeAll = useCallback(() => { setOverlay(false); setDrop(false); }, []);

  useEffect(() => {
    if (!overlay) return;
    document.body.classList.add("nav-lock");
    return () => document.body.classList.remove("nav-lock");
  }, [overlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeAll(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAll]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setDrop(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const trimmed = q.trim();
  const countLine = res && trimmed
    ? res.total > 0 ? `${res.total.toLocaleString("en-US")} نتيجة لـ «${trimmed}»` : `مفيش نتائج لـ «${trimmed}»`
    : "";

  // «شوف كل النتائج» لازم يودّي على الكلمة اللي طلعت بيها النتايج فعلاً (المصححة لو فيه تصحيح)،
  // وإلا الكتالوج يفلتر بالكلمة الغلط ويرجع صفر.
  const seeAllHref = `/products?q=${encodeURIComponent(res?.corrected || trimmed)}`;

  // Enter (أو زرار البحث في كيبورد الموبايل) = نفس وجهة «شوف كل النتائج» بالظبط.
  // بنحسب التصحيح هنا نفس اللحظة، مش بنستنى الـdebounce، عشان لو دوّر على طول يروح للكلمة الصح.
  const goToResults = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const word = q.trim();
    if (!word) return;
    const fresh = idx ? runSearch(idx, q, 8) : null;
    const dest = `/products?q=${encodeURIComponent(fresh?.corrected || word)}`;
    closeAll();
    // تحميل كامل زي لينك «شوف كل النتائج» — نفس السلوك بالظبط
    window.location.href = dest;
  }, [q, idx, closeAll]);

  const list = (onPick: () => void) => (
    <>
      {res && res.hits.length > 0 && (
        <div className="flex flex-col">
          {res.hits.map((h) => <Row key={h.id} hit={h} onPick={onPick} />)}
        </div>
      )}
    </>
  );

  return (
    <>
      {/* ===== الموبايل: خانة البحث في الهيدر، وجنبها زرار الاتصال والواتساب في نفس السطر ===== */}
      <button type="button" onClick={openMobile} aria-label="بحث"
        className="search-wrap md:hidden order-last flex-1 min-w-[180px] flex items-center gap-2 bg-white border border-[color:var(--line)] rounded-xl px-3 py-2.5">
        <Search size={17} className="text-gray-600 shrink-0" />
        <span className={`text-[15px] font-semibold truncate ${q ? "text-gray-800" : "text-gray-600"}`}>
          {q || "ابحث بالاسم أو الكود"}
        </span>
      </button>

      {/* ===== الكمبيوتر: خانة بحث في الناف بار + قائمة اقتراحات تحتها ===== */}
      <div ref={boxRef} className="relative hidden md:block shrink min-w-[200px] w-[240px] lg:w-[280px] xl:w-[280px] 2xl:w-[340px]">
        <form onSubmit={goToResults} className="search-wrap flex items-center gap-2 bg-white border border-[color:var(--line)] rounded-xl px-3 py-2 w-full">
          <Search size={16} className="text-gray-600 shrink-0" />
          <input
            ref={desktopInput}
            value={q}
            enterKeyHint="search"
            onFocus={() => { setDrop(true); warm(); }}
            onChange={(e) => { setQ(e.target.value); setDrop(true); if (!idx) warm(); }}
            placeholder="ابحث بالاسم أو الكود"
            aria-label="بحث"
            className="w-full bg-transparent text-[16px] outline-none placeholder:text-[#5f6b66]"
          />
          {q && (
            <button type="button" onClick={() => { setQ(""); setRes(null); desktopInput.current?.focus(); }} aria-label="مسح البحث" className="tap-44 rounded-lg text-gray-600 hover:text-gray-700">
              <X size={15} />
            </button>
          )}
        </form>

        {drop && trimmed && (
          <div className="absolute top-full mt-2 left-0 w-full bg-white border border-[color:var(--line)] rounded-2xl shadow-xl overflow-hidden z-[60]">
            <div className="px-4 pt-3 pb-1">
              {res?.corrected && (
                <button type="button" onClick={() => goToResults({ preventDefault() {} } as React.FormEvent)}
                  className="text-[12px] font-bold underline" style={{ color: "var(--brass-ink)" }}>هل تقصد «{res.corrected}»؟</button>
              )}
              <p className="text-[12.5px] font-extrabold text-gray-600">{countLine}</p>
            </div>
            <div className="px-2 pb-2 max-h-[60vh] overflow-y-auto">
              {list(closeAll)}
              {res && res.total === 0 && (
                <div className="px-2 py-3 text-[12.5px] text-gray-500 font-semibold">
                  جرّب تكتب جزء من اسم المنتج أو الكود بتاعه.
                </div>
              )}
            </div>
            {res && res.total > res.hits.length && (
              // لينك عادي (مش next/link): لازم تحميل كامل عشان الرئيسية تقرا ?q= من العنوان.
              // التنقل الناعم جوه الراوتر مابيعيدش تركيب الرئيسية، فالفلتر ماكانش بيتظبط.
              <a href={seeAllHref} onClick={closeAll}
                className="flex items-center justify-center gap-1.5 border-t border-[color:var(--line)] px-4 py-3 text-[13px] font-extrabold" style={{ color: "var(--forest)" }}>
                شوف كل النتائج ({res.total.toLocaleString("en-US")}) <ArrowLeft size={15} />
              </a>
            )}
            {res && res.total === 0 && <WhatsAppFallback onPick={closeAll} compact />}
          </div>
        )}
      </div>

      {/* ===== شاشة البحث الكاملة (موبايل) — بورتال على body عشان الناف بار عنده backdrop-filter ===== */}
      {mounted && overlay && createPortal((
        <div className="md:hidden fixed inset-0 z-[70] bg-white flex flex-col">
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[color:var(--line)]">
            <button type="button" onClick={closeAll} className="text-[13px] font-extrabold shrink-0" style={{ color: "var(--forest)" }}>
              إلغاء
            </button>
            <form onSubmit={goToResults} className="search-wrap flex-1 flex items-center gap-2 bg-[color:var(--stone)] border border-transparent rounded-xl px-3 py-2">
              <Search size={17} className="text-gray-500 shrink-0" />
              <input
                ref={mobileInput}
                autoFocus
                value={q}
                enterKeyHint="search"
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث بالاسم أو الكود"
                aria-label="بحث"
                className="w-full bg-transparent text-[16px] font-semibold outline-none placeholder:text-[#5f6b66]"
              />
              {q && (
                <button type="button" onClick={() => setQ("")} aria-label="مسح البحث" className="tap-44 rounded-lg text-gray-600">
                  <X size={16} />
                </button>
              )}
            </form>
          </div>

          {trimmed && (
            <div className="px-4 pt-2.5 pb-1">
              {res?.corrected && (
                <button type="button" onClick={() => goToResults({ preventDefault() {} } as React.FormEvent)}
                  className="text-[12.5px] font-bold underline" style={{ color: "var(--brass-ink)" }}>هل تقصد «{res.corrected}»؟</button>
              )}
              <p className="text-[13px] font-extrabold text-gray-700">{countLine}</p>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-2 pb-4" style={{ overscrollBehavior: "contain" }}>
            {list(closeAll)}
            {!trimmed && (
              <p className="px-3 py-6 text-center text-[12.5px] text-gray-500 font-semibold">
                اكتب اسم المنتج أو كوده، والنتايج بتبان وانت بتكتب.
              </p>
            )}
            {res && res.total === 0 && (
              <p className="px-3 py-4 text-center text-[12.5px] text-gray-500 font-semibold">
                جرّب تكتب جزء من الاسم، أو كلمة تانية، أو الكود.
              </p>
            )}
          </div>

          {res && res.total > res.hits.length && (
            <a href={seeAllHref} onClick={closeAll}
              className="flex items-center justify-center gap-1.5 border-t border-[color:var(--line)] px-4 py-3 text-[13.5px] font-extrabold" style={{ color: "var(--forest)" }}>
              شوف كل النتائج ({res.total.toLocaleString("en-US")}) <ArrowLeft size={15} />
            </a>
          )}

          <WhatsAppFallback onPick={closeAll} />
        </div>
      ), document.body)}
    </>
  );
}
