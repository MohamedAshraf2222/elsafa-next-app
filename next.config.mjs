/** @type {import('next').NextConfig} */

// هوست Supabase اللي next/image مسموح له يصغّر منه الصور.
// بناخده من المتغير، وبنضيف المشروع الحالي كاحتياط لو المتغير مش متاح وقت قراءة الإعدادات.
const SUPABASE_HOSTS = Array.from(
  new Set(
    [
      (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname; } catch { return ""; }
      })(),
      "cbupsiwbtahvqsjmvcfu.supabase.co",
    ].filter(Boolean)
  )
);

// هيدرز أمان على كل الردود. مفيش script-src هنا عن قصد:
// مع cacheComponents والتحميل الثابت، أي CSP للسيناريو بيحتاج nonce وده بيحوّل الصفحات لديناميكية.
// اللي تحت بيقفل النقر فوق الصفحة (clickjacking) واختطاف الفورمز من غير ما يأثر على التحميل.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { agentFeedback: true },
  images: {
    // محسّن الصور بتاع Next شغّال تاني. كان متقفل بـ unoptimized: true، وده اللي كان بيخلي
    // كل صورة تتنزّل بالحجم الأصلي 750×1000 مهما كان حجمها على الشاشة.
    // التصغير والتحويل (AVIF الأول وبعده WebP) بيحصلوا مرة واحدة لكل (رابط + عرض + جودة)،
    // والنتيجة بتتكاش على السيرفر ٣١ يوم، فمفيش شغل متكرر على المعالج.
    qualities: [75, 90, 95],
    remotePatterns: SUPABASE_HOSTS.map((hostname) => ({ protocol: "https", hostname, pathname: "/storage/v1/**" })),
    // WebP بس: أودي طلبها بعد ما حس إن AVIF باهت. شيلنا avif من القايمة عشان المتصفح مايطلبهاش.
    formats: ["image/webp"],
    minimumCacheTTL: 2678400, // 31 يوم
  },
  // www → الدومين الأساسي، 301 دائم، من طبقة الـrouting بتاعة Next نفسها.
  // مكانه هنا مش في proxy.ts عن قصد: البروكسي بيمشي على كل طلب وبيتضاف على TTFB،
  // والتحويل ده بيحصل قبل ما أي صفحة تشتغل، ومن غير أي كود زيادة على الريكوستات.
  // الـpath والـquery بيتنقلوا زي ما هما: الوجهة فيها :path*، والكويري بيتحافظ عليها لوحده.
  // 301 بالكود الصريح مش permanent:true — لأن Next بيحوّل permanent لـ308، والمطلوب 301.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.elsafafactory.com" }],
        destination: "https://elsafafactory.com/:path*",
        statusCode: 301,
      },
    ];
  },
  async headers() {
    // القاعدة العامة الأول: كل صفحة في الموقع no-store زي ما كانت بالظبط،
    // وبعدها القاعدتين اللي مسموح ليهم بالكاش. القاعدة الأخيرة هي اللي بتفوز،
    // فالسلة والدفع والأدمن والـAPI كلهم بيفضلوا no-store حتى لو دخلوا في /:path*.
    return [
      {
        source: "/:path*",
        headers: [...securityHeaders, { key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" }],
      },
      // كاش ٦٠ ثانية (الحد الأقصى) لصفحات المنتج والقسم بس.
      // max-age=0: المتصفح مايخزّنش نسخة، فمفيش زائر بيشوف صفحة قديمة من جهازه.
      // s-maxage=60: أي كاش مشترك (CDN/بروكسي قدام السيرفر) يخزّن ٦٠ ثانية بالكتير.
      // الصفحات دي HTML واحد لكل الزوار — مفيش أي حاجة شخصية جوّاها (جلسة الأدمن بقت بتتقرأ
      // من البراوزر)، فالكاش المشترك مايقدرش يخدم بيانات مستخدم لمستخدم تاني.
      { source: "/product/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60" }] },
      { source: "/category/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60" }] },
    ];
  },
};
export default nextConfig;
