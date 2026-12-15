// بيعرض صورة منشور معلّق للأدمن بس (من غير ما التوكن السري يوصل للمتصفح)
import { NextRequest, NextResponse } from "next/server";
import { requirePerm } from "../../../lib/admin-auth";
import { adminClient } from "../../../lib/supabase-server";
import { tgDownload } from "../../../lib/telegram";

// export const runtime = "nodejs";
// export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await requirePerm("owner"))) return new NextResponse("Unauthorized", { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id)) return new NextResponse("Bad request", { status: 400 });
  const { data } = await adminClient().from("tg_posts").select("file_id").eq("id", id).single();
  if (!data) return new NextResponse("Not found", { status: 404 });
  try {
    const img = await tgDownload(data.file_id);
    return new NextResponse(img.data, { headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=86400" } });
  } catch {
    return new NextResponse("Telegram error", { status: 502 });
  }
}
