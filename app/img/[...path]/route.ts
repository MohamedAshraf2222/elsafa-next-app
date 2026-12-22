import type { NextRequest } from "next/server";

// صور المنتجات بتتحمل من دومين الموقع (/img/...) بدل رابط Supabase المباشر.
// الفايدة: Supabase بيتقرأ مرة واحدة لكل صورة، وبعد كده المتصفح والـCDN بيخدموها من عندهم،
// فالكارج (Cached Egress) اللي كان بيتحسب على كل زيارة بيقل جداً.
const SB_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const BUCKET = "product-images";
const UPSTREAM = SB_URL ? `${SB_URL}/storage/v1/object/public/${BUCKET}` : "";

// سنة كاملة immutable: اسم الملف فيه تاريخ ووقت ومبيتغيرش، فتغيير الصورة = اسم جديد.
const IMMUTABLE = "public, max-age=31536000, immutable, stale-while-revalidate=86400";

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const segs = path ?? [];
  // أي محاولة للخروج من مجلد الصور (.. أو شرطة مائلة مشفرة) بترجع 404
  let decoded = "";
  try { decoded = decodeURIComponent(req.nextUrl.pathname); } catch { decoded = req.nextUrl.pathname; }
  const unsafe = decoded.includes("..") || decoded.includes("\\") || decoded.includes("//");
  if (!UPSTREAM || segs.length === 0 || unsafe || segs.some((s) => !s || s === "." || s === ".." || s.includes("\\"))) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const upstream = `${UPSTREAM}/${segs.map(encodeURIComponent).join("/")}`;
  let res: Response;
  try {
    // force-cache: النسخة بتتخزن على السيرفر كمان، فلو الـCDN ماسكهاش مبنضربش Supabase كل مرة
    res = await fetch(upstream, { cache: "force-cache" });
  } catch {
    return new Response("Upstream error", { status: 502, headers: { "Cache-Control": "public, max-age=60" } });
  }

  // Supabase بيرجّع 400 للصورة المش موجودة، فبنوحّدها 404 عندنا
  if (!res.ok) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  }

  const headers = new Headers();
  const type = res.headers.get("content-type");
  headers.set("Content-Type", type && type.startsWith("image/") ? type : "image/jpeg");
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  const etag = res.headers.get("etag");
  if (etag) headers.set("ETag", etag);
  headers.set("Cache-Control", IMMUTABLE);
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(res.body, { status: 200, headers });
}
