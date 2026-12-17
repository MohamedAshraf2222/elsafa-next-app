// مصدر الطلب: بيتحفظ أول زيارة في كوكي على نفس الدومين، وبيتكتب مع الطلب وقت الشراء.
export const SOURCE_COOKIE = "safa_src";
export const SOURCE_DAYS = 30;

export type OrderSource = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
  landing_path?: string;
  at?: string;
};

export function parseSource(raw: string | null | undefined): OrderSource | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(decodeURIComponent(raw)) as OrderSource;
    return o && typeof o === "object" ? o : null;
  } catch {
    return null;
  }
}

export function referrerHost(ref: string | null | undefined): string {
  if (!ref) return "";
  try {
    return new URL(ref).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// اسم مقروء للمصدر: الحملة لو موجودة، وإلا القناة، وإلا موقع الإحالة، وإلا "مباشر"
export function sourceLabel(o: { utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; referrer?: string | null }): string {
  const camp = (o.utm_campaign ?? "").trim();
  const src = (o.utm_source ?? "").trim();
  const host = referrerHost(o.referrer);
  if (camp && src) return camp + " · " + src;
  if (camp) return camp;
  if (src) return src;
  if (host) return host;
  return "مباشر";
}
