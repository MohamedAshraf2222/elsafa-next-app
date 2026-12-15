import type { Dashboard } from "./metrics";

// رسم أعمدة بسيط بـ SVG من غير أي مكتبة: كل عمود = يوم، والتلميح (hover) بيظهر التاريخ والمبلغ.
export function SalesChart({ days }: { days: Dashboard["days"] }) {
  const W = 720, H = 230, L = 8, R = 8, T = 12, B = 26;
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
  const bw = (W - L - R) / days.length;
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="المبيعات اليومية في آخر 30 يوم" style={{ direction: "ltr" }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const y = T + (H - T - B) * (1 - f);
        return <g key={f}><line x1={L} x2={W - R} y1={y} y2={y} stroke="#e2e5df" strokeDasharray={f ? "3 4" : undefined} /><text x={W - R} y={y - 3} textAnchor="end" fontSize="10" fill="#8a938f">{f ? fmt(nice * f) : ""}</text></g>;
      })}
      {days.map((d, i) => {
        const h = (d.revenue / nice) * (H - T - B), x = L + i * bw + bw * 0.16, y = H - B - h;
        return (
          <g key={d.key}>
            <rect x={x} y={d.revenue ? y : H - B - 2} width={bw * 0.68} height={Math.max(d.revenue ? h : 2, 2)} rx="3" fill={d.revenue ? "#14352e" : "#e2e5df"}>
              <title>{`${d.label}: ${fmt(d.revenue)} ج.م (${d.orders} طلب)`}</title>
            </rect>
            {(i === 0 || i === 9 || i === 19 || i === 29) && <text x={x + bw * 0.34} y={H - 8} textAnchor="middle" fontSize="10.5" fill="#6b7571">{d.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}
