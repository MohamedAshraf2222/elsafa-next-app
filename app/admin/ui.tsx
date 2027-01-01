import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, X, type LucideIcon } from "lucide-react";

// عناصر لوحة التحكم المشتركة. القاعدة: كل صفحة أدمن بتستخدم نفس الهيدر ونفس الكارت ونفس الأزرار،
// فمفيش صفحة بتطلع بشكل مختلف عن التانية. (الستايلات في globals.css تحت قسم لوحة التحكم)

// هيدر الصفحة: سهم رجوع + عنوان + وصف + أزرار على الطرف. بيتكرر في كل صفحة بنفس المقاسات.
export function PageHeader({ title, sub, actions, back = true }: { title: string; sub?: string; actions?: React.ReactNode; back?: boolean }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        {back && (
          <Link href="/admin/dashboard" aria-label="رجوع للوحة المؤشرات" title="رجوع للوحة المؤشرات" className="adm-icon-btn mt-0.5 shrink-0">
            <ArrowRight size={20} />
          </Link>
        )}
        <div>
          <h1 className="line-clamp-2 text-[18px] font-extrabold leading-7 text-gray-800">{title}</h1>
          {sub && <p className="mt-0.5 max-w-2xl text-[13px] leading-6 text-gray-500">{sub}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// نافذة موحّدة: هيدر بخط فاصل وزر إغلاق، نص، وفوتر فيه الأزرار.
export function Modal({ title, sub, onClose, children, footer, wide = false }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/55" role="dialog" aria-modal="true">
      <div className="flex min-h-full items-start justify-center p-4">
        <div className={`adm-card rise relative my-4 w-full ${wide ? "max-w-2xl" : "max-w-lg"}`}>
          <div className="flex items-start justify-between gap-3 border-b border-[color:var(--line)] px-5 py-4">
            <div>
              <h2 className="text-[17px] font-extrabold leading-6 text-gray-800">{title}</h2>
              {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="adm-icon-btn"><X size={20} /></button>
          </div>
          <div className="space-y-4 p-5">{children}</div>
          {footer && <div className="border-t border-[color:var(--line)] p-5">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export type Tone = "neutral" | "positive" | "warn" | "danger" | "brand";

const TONE: Record<Tone, string> = {
  neutral: "bg-gray-100 text-gray-600",
  positive: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-800",
  danger: "bg-red-50 text-red-700",
  brand: "bg-[color:var(--stone)] text-[color:var(--forest)]",
};

// شارة صغيرة للحالات (جديد/متأكد/اتبعتت/ظاهر...). لون واحد لكل معنى في كل الصفحات.
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`adm-badge ${TONE[tone]}`}>{children}</span>;
}

export function Panel({ title, sub, action, children, className = "" }: { title?: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`adm-card p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[15px] font-extrabold text-gray-800">{title}</h2>}
            {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Trend({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null) return <span className="inline-flex items-center gap-1 text-xs text-gray-400"><Minus size={13} /> مفيش بيانات سابقة</span>;
  const up = value >= 0, good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${good ? "text-emerald-700" : "text-red-600"}`}><Icon size={14} /> {Math.abs(value).toFixed(0)}% عن الشهر اللي قبله</span>;
}

export function StatCard({ label, value, unit, icon: Icon, foot, tone = "default" }: { label: string; value: string; unit?: string; icon: LucideIcon; foot?: React.ReactNode; tone?: "default" | "alert" }) {
  return (
    <div className={`adm-card p-5 ${tone === "alert" ? "!border-orange-300" : ""}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={tone === "alert" ? { background: "#fff1e6", color: "#c2410c" } : { background: "#e9efec", color: "var(--forest)" }}><Icon size={18} /></span>
      </div>
      <p className="mt-2 text-3xl font-extrabold tabular-nums text-gray-900">{value}{unit && <span className="mr-1.5 text-base font-semibold text-gray-400">{unit}</span>}</p>
      {foot && <div className="mt-1.5 min-h-5">{foot}</div>}
    </div>
  );
}

// حالة فاضية: نسخة "bare" جوّه كارت (صفوف/جداول)، والنسخة الافتراضية بصندوق رمادي.
export function Empty({ text, icon: Icon, action, bare = false }: { text: string; icon?: LucideIcon; action?: React.ReactNode; bare?: boolean }) {
  if (bare) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
        {Icon && <Icon size={22} className="text-gray-300" />}
        <p className="text-[13px] text-gray-500">{text}</p>
        {action}
      </div>
    );
  }
  return <p className="rounded-xl bg-[color:var(--stone)] px-4 py-8 text-center text-sm text-gray-500">{text}</p>;
}

// قايمة مرتّبة بشريط نسبة (أكتر المنتجات/الأقسام/المحافظات)
export function RankList({ rows, format = (n: number) => n.toLocaleString("en-US"), color = "var(--forest)" }: { rows: { label: string; value: number; sub?: string }[]; format?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-semibold text-gray-700">{r.label}</span>
            <span className="shrink-0 tabular-nums text-gray-500">{format(r.value)}{r.sub && <span className="mr-2 text-xs text-gray-400">{r.sub}</span>}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${Math.max(3, (r.value / max) * 100)}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}
