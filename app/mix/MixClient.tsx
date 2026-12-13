// "use client";
// import { useMemo, useRef, useState } from "react";
// import Link from "next/link";
// import { ArrowRight, Check, ChevronLeft, ChevronRight, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
// import { useCart } from "../context/CartContext";
// import { imgSrc, norm, waLink } from "../lib/utils";

// export type MixProduct = { id: number; category: string; name: string; price: number; image: string };

// // الصفوف: كل صف بياخد المنتجات اللي اسم قسمها فيه واحدة من الكلمات دي. عدّل الكلمات براحتك.
// const ROWS = [
//   { key: "bed", title: "طقم السرير", keys: ["طقم سرير", "طقم مطبوع"] },
//   { key: "cover", title: "المفرش / الكوفرتة", keys: ["مفرش", "كوفرته"] },
//   { key: "warm", title: "بطانية / دفاية / لحاف", keys: ["بطانيه", "دفايه", "لحاف"] },
//   { key: "towel", title: "فوط وبرنس", keys: ["فوطه", "برنس", "بشكير"] },
// ] as const;

// // خصم لو اشترى الطقم كامل (3 قطع أو أكتر). سيبه 0 لو مش عايز خصم.
// const SET_DISCOUNT_PCT = 0;

// // مكان كل صف في لوحة المعاينة
// const SLOT: Record<string, string> = {
//   bed: "col-span-2 h-40",
//   cover: "col-span-1 h-32",
//   warm: "col-span-1 h-32",
//   towel: "col-span-2 h-28",
// };

// function Row({ title, items, selectedId, onSelect }: { title: string; items: MixProduct[]; selectedId: number | null; onSelect: (p: MixProduct) => void }) {
//   const [q, setQ] = useState("");
//   const ref = useRef<HTMLDivElement>(null);
//   const list = useMemo(() => {
//     const t = norm(q).split(" ").filter(Boolean);
//     return items.filter((p) => t.every((x) => norm(`${p.name} ${p.category} ${p.price}`).includes(x))).slice(0, 60);
//   }, [items, q]);
//   const slide = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });

//   return (
//     <section className="bg-white border border-[color:var(--line)] rounded-2xl p-4">
//       <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
//         <h2 className="font-extrabold text-gray-900">{title} <span className="text-sm font-normal text-gray-500">({items.length})</span></h2>
//         <div className="flex items-center gap-2">
//           <div className="relative">
//             <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
//             <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث" aria-label={`بحث في ${title}`}
//               className="bg-[color:var(--stone)] border border-[color:var(--line)] rounded-lg pr-8 pl-2 py-1 text-sm w-28 outline-none focus-visible:outline-none focus:border-[color:var(--forest)]" />
//           </div>
//           <button onClick={() => slide(1)} aria-label="السابق" className="hidden md:flex w-8 h-8 rounded-full border border-[color:var(--line)] items-center justify-center hover:bg-gray-50"><ChevronRight size={16} /></button>
//           <button onClick={() => slide(-1)} aria-label="التالي" className="hidden md:flex w-8 h-8 rounded-full border border-[color:var(--line)] items-center justify-center hover:bg-gray-50"><ChevronLeft size={16} /></button>
//         </div>
//       </div>

//       {list.length === 0 ? (
//         <p className="py-8 text-center text-sm text-gray-500">مفيش منتجات مطابقة.</p>
//       ) : (
//         <div ref={ref} className="flex gap-3 overflow-x-auto snap-x scroll-smooth scrollbar-hide pb-1">
//           {list.map((p) => {
//             const on = selectedId === p.id;
//             return (
//               <button key={p.id} onClick={() => onSelect(p)} aria-pressed={on}
//                 className={`relative w-36 shrink-0 snap-start rounded-xl border-2 overflow-hidden text-right bg-white transition-colors ${on ? "border-[color:var(--forest)]" : "border-[color:var(--line)] hover:border-gray-300"}`}>
//                 <div className="aspect-square bg-gray-100">
//                   {p.image && <img src={imgSrc(p.image)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />}
//                 </div>
//                 <div className="p-2">
//                   <p className="text-[13px] font-semibold text-gray-800 line-clamp-2 leading-snug min-h-[2.4em]">{p.name}</p>
//                   <p className="text-sm font-extrabold price mt-1">{p.price > 0 ? `${p.price.toLocaleString()} ج.م` : "اسأل عن السعر"}</p>
//                 </div>
//                 {on && <span className="absolute top-2 left-2 w-7 h-7 rounded-full text-white flex items-center justify-center shadow" style={{ background: "var(--forest)" }}><Check size={16} /></span>}
//               </button>
//             );
//           })}
//         </div>
//       )}
//     </section>
//   );
// }

// export default function MixClient({ products }: { products: MixProduct[] }) {
//   const { addToCart } = useCart();
//   const [sel, setSel] = useState<Record<string, number | null>>({});

//   // توزيع المنتجات على الصفوف
//   const rows = useMemo(() => {
//     const out: Record<string, MixProduct[]> = Object.fromEntries(ROWS.map((r) => [r.key, []]));
//     for (const p of products) {
//       const c = norm(p.category);
//       const row = ROWS.find((r) => r.keys.some((k) => c.includes(norm(k))));
//       if (row) out[row.key].push(p);
//     }
//     return out;
//   }, [products]);

//   const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
//   const chosen = ROWS.flatMap((r) => {
//     const id = sel[r.key];
//     const p = id ? byId.get(id) : undefined;
//     return p ? [{ row: r, p }] : [];
//   });

//   const sum = chosen.reduce((t, c) => t + c.p.price, 0);
//   const discount = SET_DISCOUNT_PCT > 0 && chosen.length >= 3 ? Math.round(sum * SET_DISCOUNT_PCT / 100) : 0;
//   const total = sum - discount;

//   const toggle = (rowKey: string, p: MixProduct) => setSel((s) => ({ ...s, [rowKey]: s[rowKey] === p.id ? null : p.id }));

//   const message =
//     "أريد طلب الطقم التالي:\n" +
//     chosen.map((c) => `• ${c.p.name} — ${c.p.price > 0 ? c.p.price.toLocaleString() + " ج.م" : "السعر عند الاستفسار"}`).join("\n") +
//     (discount > 0 ? `\nخصم الطقم: -${discount.toLocaleString()} ج.م` : "") +
//     `\nالإجمالي: ${total.toLocaleString()} ج.م`;

//   const addAll = () => chosen.forEach((c) => addToCart({ id: c.p.id, description: c.p.name, price: c.p.price, image: c.p.image }));

//   const actions = (
//     <>
//       <button onClick={addAll} disabled={chosen.length === 0} className="btn-primary px-4 py-3 flex items-center justify-center gap-2 text-sm disabled:opacity-50 flex-1">
//         <ShoppingBag size={18} /> أضف الطقم للسلة
//       </button>
//       <a href={chosen.length ? waLink(message) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={chosen.length === 0}
//         className={`btn-accent px-4 py-3 flex items-center justify-center gap-2 text-sm flex-1 ${chosen.length === 0 ? "opacity-50 pointer-events-none" : ""}`}>
//         <MessageCircle size={18} /> اطلب عبر واتساب
//       </a>
//     </>
//   );

//   return (
//     <div className="max-w-6xl mx-auto pb-28 lg:pb-0">
//       <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-[color:var(--forest)] mb-4 transition-colors"><ArrowRight size={20} /> الرئيسية</Link>
//       <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">اختار طقمك</h1>
//       <p className="text-gray-600 mt-1 mb-6">اختار قطعة من كل صف، وشوف شكل الطقم والإجمالي على طول.</p>

//       <div className="grid lg:grid-cols-12 gap-6 items-start">
//         {/* الصفوف */}
//         <div className="lg:col-span-7 space-y-4">
//           {ROWS.map((r) => (
//             <Row key={r.key} title={r.title} items={rows[r.key]} selectedId={sel[r.key] ?? null} onSelect={(p) => toggle(r.key, p)} />
//           ))}
//         </div>

//         {/* معاينة الطقم */}
//         <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[color:var(--line)] rounded-2xl p-4">
//           <h2 className="font-extrabold text-gray-900 mb-3">طقمك</h2>

//           <div className="rounded-t-[120px] rounded-b-2xl border-2 border-dashed border-[color:var(--line)] bg-[#FBF7EF] px-5 pt-10 pb-5">
//             <div className="grid grid-cols-2 gap-2.5">
//               {ROWS.map((r) => {
//                 const id = sel[r.key];
//                 const p = id ? byId.get(id) : undefined;
//                 return p ? (
//                   <div key={r.key} className={`${SLOT[r.key]} rounded-xl overflow-hidden bg-white border-2 border-white shadow-sm`}>
//                     {p.image ? <img src={imgSrc(p.image)} alt={p.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-100" />}
//                   </div>
//                 ) : (
//                   <div key={r.key} className={`${SLOT[r.key]} rounded-xl border-2 border-dashed border-[color:var(--line)] flex items-center justify-center text-[13px] text-gray-400 text-center px-2`}>
//                     {r.title}
//                   </div>
//                 );
//               })}
//             </div>
//           </div>

//           {chosen.length === 0 ? (
//             <p className="text-center text-sm text-gray-500 py-6">اختار قطعة من أي صف وهتظهر هنا.</p>
//           ) : (
//             <ul className="mt-4 divide-y divide-[color:var(--line)]">
//               {chosen.map((c) => (
//                 <li key={c.row.key} className="py-2.5 flex items-center gap-3">
//                   <div className="flex-1 min-w-0">
//                     <p className="text-[13px] text-gray-500">{c.row.title}</p>
//                     <p className="text-sm font-semibold text-gray-900 line-clamp-1">{c.p.name}</p>
//                   </div>
//                   <span className="text-sm font-bold price shrink-0">{c.p.price > 0 ? c.p.price.toLocaleString() : "—"}</span>
//                   <button onClick={() => toggle(c.row.key, c.p)} aria-label="إزالة" className="p-1 text-gray-400 hover:text-red-600"><X size={16} /></button>
//                 </li>
//               ))}
//             </ul>
//           )}

//           {chosen.length > 0 && (
//             <div className="mt-3 pt-3 border-t border-[color:var(--line)] space-y-1 text-sm">
//               {discount > 0 && <p className="flex justify-between text-green-700"><span>خصم الطقم ({SET_DISCOUNT_PCT}%)</span><b>-{discount.toLocaleString()} ج.م</b></p>}
//               <p className="flex justify-between items-center"><span className="font-bold text-gray-900">الإجمالي</span><span className="text-2xl font-extrabold price">{total.toLocaleString()} ج.م</span></p>
//             </div>
//           )}

//           <div className="hidden lg:flex gap-3 mt-4">{actions}</div>
//         </aside>
//       </div>

//       {/* شريط الموبايل */}
//       <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[color:var(--line)] p-3">
//         <div className="flex items-center justify-between mb-2 text-sm">
//           <span className="text-gray-600">{chosen.length} قطع مختارة</span>
//           <span className="font-extrabold price text-lg">{total.toLocaleString()} ج.م</span>
//         </div>
//         <div className="flex gap-3">{actions}</div>
//       </div>
//     </div>
//   );
// }