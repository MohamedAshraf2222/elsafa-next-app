import type { Dashboard } from "../admin/dashboard/metrics";

const num = (n: number) => n.toLocaleString("en-US");

// نص الملخص اليومي اللي بيتبعت على تليجرام. دالة بحتة عشان تعديل الكلام يبقى في مكان واحد.
export function summaryText(d: Dashboard, todayLabel: string): string {
  const today = d.days[d.days.length - 1];
  const top = d.topProducts[0];
  const lines: string[] = ["📊 مصنع الصفا — ملخص اليوم", "", `🗓 ${todayLabel}`];

  if (today && today.orders > 0) {
    lines.push(`🧾 طلبات النهاردة: ${today.orders}`, `💰 مبيعات النهاردة: ${num(today.revenue)} ج.م`);
  } else {
    lines.push("مفيش طلبات جديدة النهاردة.");
  }

  lines.push("");
  if (d.newOrders > 0) lines.push(`⏳ مستنية تأكيد: ${d.newOrders}`);
  if (d.unsentWhatsapp > 0) lines.push(`📵 عملوا طلب وما بعتوهوش على واتساب: ${d.unsentWhatsapp}`);
  if (top) lines.push(`🔥 أكتر منتج: ${top.label}${top.sub ? ` (${top.sub})` : ""}`);

  lines.push("", `آخر 30 يوم: ${num(Math.round(d.revenue))} ج.م من ${d.orders} طلب`);
  return lines.join("\n");
}
