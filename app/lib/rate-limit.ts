// حد محاولات بسيط في الذاكرة (كفاية لسيرفر واحد). بيتصفّر لو السيرفر اتعمله restart.
type E = { n: number; reset: number };
const m = new Map<string, E>();

export function hit(key: string, windowMs: number) {
  const now = Date.now();
  if (m.size > 5000) for (const [k, v] of m) if (v.reset < now) m.delete(k);
  let e = m.get(key);
  if (!e || e.reset < now) { e = { n: 0, reset: now + windowMs }; m.set(key, e); }
  e.n++;
}
export const blocked = (key: string, max: number) => {
  const e = m.get(key);
  return !!e && e.reset > Date.now() && e.n >= max;
};
export const clearHits = (key: string) => { m.delete(key); };
