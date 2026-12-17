import { NextRequest, NextResponse } from "next/server";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import { getSession } from "../../admin/_auth";
import { blocked, hit } from "../../lib/rate-limit";

// نبضة الحضور: المتصفح بيبعت معرّف جلسة كل ٤٥ ثانية، والصف بيتحدّث.
// القراءة (GET) للأدمن بس، وهي اللي بتغذّي رقم «دلوقتي على الموقع».

const WINDOW_MINUTES = 3;
const STALE_HOURS = 12;

const BOTS = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|embedly|whatsapp|telegram|monitor|uptime|pingdom|lighthouse|pagespeed|curl|wget|python-requests|axios|go-http/i;

// معرّف الجلسة جاي من المتصفح، فبنتأكد إنه معرّف بسيط ومش أي حاجة غريبة
const idOk = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(v);

export async function POST(req: NextRequest) {
  if (!serviceConfigured) return new NextResponse(null, { status: 204 });

  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return new NextResponse(null, { status: 204 }); // الزواحف والبوتات مش بتتحسب

  let body: { id?: unknown; path?: unknown; bye?: unknown };
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  if (!idOk(body.id)) return new NextResponse(null, { status: 204 });

  const path = typeof body.path === "string" ? body.path.slice(0, 200) : "";
  if (path.startsWith("/admin")) return new NextResponse(null, { status: 204 }); // لوحة التحكم مش بتتحسب

  const sb = adminClient();

  // خروج: المتصفح بيبعت دي وقت ما الصفحة تتقفل، فنشيل الصف فوراً بدل ما يستنى الـ٣ دقايق.
  // الخروج مش بيتحدّ بحد المحاولات، عشان الصف مايفضلش عالق.
  if (body.bye === true) {
    await sb.from("site_presence").delete().eq("session_id", body.id);
    return new NextResponse(null, { status: 204 });
  }

  // حد بسيط لكل جلسة: النبضة كل ٤٥ ثانية، فـ٣ في الدقيقة كفاية وأي زيادة بتتجاهل
  const rk = "presence|" + body.id;
  if (blocked(rk, 3)) return new NextResponse(null, { status: 204 });
  hit(rk, 60_000);

  const { error } = await sb.from("site_presence").upsert(
    { session_id: body.id, last_seen: new Date().toISOString(), path, is_admin: false },
    { onConflict: "session_id" },
  );
  if (error) return new NextResponse(null, { status: 204 }); // الزائر مش لازم يشوف أي حاجة

  // تنظيف نادر: مرة كل حوالي ٥٠ نبضة، نشيل الجلسات اللي عدّى عليها نص يوم
  if (Math.random() < 0.02) {
    const cut = new Date(Date.now() - STALE_HOURS * 3_600_000).toISOString();
    await sb.from("site_presence").delete().lt("last_seen", cut);
  }

  return new NextResponse(null, { status: 204 });
}

// الرقم اللي بيظهر في لوحة التحكم
export async function GET() {
  if (!serviceConfigured) return NextResponse.json({ count: 0, ready: false });

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const sb = adminClient();
  const { count, error } = await sb
    .from("site_presence")
    .select("session_id", { count: "exact", head: true })
    .gte("last_seen", since)
    .eq("is_admin", false);

  if (error) return NextResponse.json({ count: 0, ready: false, error: error.message }, { status: 200 });
  return NextResponse.json({ count: count ?? 0, ready: true, windowMinutes: WINDOW_MINUTES });
}
