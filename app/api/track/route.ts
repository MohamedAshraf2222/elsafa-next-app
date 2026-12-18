import { NextResponse } from "next/server";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import { blocked, hit } from "../../lib/rate-limit";

const KINDS = new Set(["view", "cart", "wa"]);
const ok = () => NextResponse.json({ ok: true });

// استقبال أحداث المتجر (مشاهدة / إضافة للسلة / ضغط واتساب).
// صامت بالتصميم: أي مشكلة بترجع ok من غير ما تأثر على الزائر.
export async function POST(req: Request) {
  if (!serviceConfigured) return ok();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const key = "track|" + ip;
  if (blocked(key, 300)) return ok();

  let body: { sid?: unknown; events?: unknown } | null = null;
  try {
    body = (await req.json()) as { sid?: unknown; events?: unknown };
  } catch {
    return ok();
  }
  if (!body || !Array.isArray(body.events)) return ok();
  const sid = String(body.sid ?? "").slice(0, 60) || null;

  const rows = body.events.slice(0, 25).flatMap((raw) => {
    const o = raw as { id?: unknown; kind?: unknown; path?: unknown; source?: unknown };
    // الواجهة بتبعت product_id، والكود القديم كان بيقرا id بس — بنقبل الاتنين عشان العدادات تشتغل مع أي نسخة
    const id = Number(o.id ?? (o as { product_id?: unknown }).product_id);
    const kind = String(o.kind ?? "");
    if (!KINDS.has(kind) || !Number.isInteger(id) || id < 0) return [];
    return [{
      product_id: id > 0 ? id : null,
      kind,
      session_id: sid,
      path: String(o.path ?? "").slice(0, 200) || null,
      source: String(o.source ?? "").slice(0, 80) || null,
    }];
  });

  if (rows.length) {
    hit(key, 60_000);
    const sb = adminClient();
    const { error } = await sb.from("product_events").insert(rows);
    if (error) {
      // التكرار (نفس المشاهدة لنفس الجلسة) بيفشّل الدفعة كلها، فبنجرّب صف صف
      for (const r of rows) await sb.from("product_events").insert(r);
    }
  }
  return ok();
}
