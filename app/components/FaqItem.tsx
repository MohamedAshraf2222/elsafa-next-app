// سؤال وجواب بيتفتح ويتقفل بالضغط. <details>/<summary> أصلية:
// بتشتغل من غير JavaScript، الكيبورد وقارئ الشاشة فاهمينها، والنص موجود في HTML
// اللي جوجل بيقراه — وده مهم لأن نص الأجوبة نص سبب وجود الصفحات دي في البحث.
type Props = { q: string; a: string; variant?: "card" | "row"; index?: number; open?: boolean };

const Chevron = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform duration-200 group-open:rotate-180" style={{ color: "var(--brass)" }}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const summaryCls = "flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden";

export default function FaqItem({ q, a, variant = "card", index, open = false }: Props) {
  const label = typeof index === "number" ? `${index + 1}. ${q}` : q;
  if (variant === "row") {
    return (
      <details open={open} className="group border-b border-[color:var(--line)] pb-4 last:border-0 last:pb-0">
        <summary className={`${summaryCls} py-1 text-gray-800`}>
          <span>{label}</span>
          <Chevron />
        </summary>
        <p className="mt-1 text-gray-700 leading-loose">{a}</p>
      </details>
    );
  }
  return (
    <details open={open} className="shop-card group p-0">
      <summary className={`${summaryCls} px-4 py-3`}>
        <span>{label}</span>
        <Chevron />
      </summary>
      <p className="px-4 pb-4 text-gray-700 leading-relaxed">{a}</p>
    </details>
  );
}
