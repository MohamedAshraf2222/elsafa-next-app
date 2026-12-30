import { Suspense, cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { getProducts } from "../../lib/products";
import { categoriesOf, safeDecode } from "../../lib/categories";
import { SITE_URL, abs, productTitle } from "../../lib/seo";
import { SITE, imgSrc, waLink } from "../../lib/utils";
import CategoryGrid from "../../components/CategoryGrid";
import CategoryGuide from "../../components/CategoryGuide";
import { NO_FILTERS, PER_PAGE, applyFilters, facetsFor, filtersFrom, hasFilters, pageFrom, pageHref } from "../../lib/category-filter";

type SP = Record<string, string | string[] | undefined>;

// أقسام عنوانها بيلف ٣ سطور على الموبايل (فيدفع أول منتج تحت الشاشة): بنقص «بالمحلة الكبرى»
// من الـH1 فيها. الكلمة لسه موجودة في بلوك المحتوى وفي لينكات «مفروشات المحلة الكبرى».
// تلات أقسام أسماؤها طويلة لدرجة إن حتى بعد شيل «بالمحلة الكبرى» العنوان بيلف ٣ سطور،
// فبنشيل «من مصنع الصفا» كمان. البراند موجود في الـtitle والـschema بعد v22.
const SHORTEST_H1 = new Set(["فوطه-تواليت-ومطبخ", "مفرش-قطيفه", "مفرش-سوفت"]);

const SHORT_H1 = new Set(["بطانيه", "دفايه", "كوفرته-فايبر", "برنس-وبشكير", "فوطه-تواليت-ومطبخ", "كوفرته-بيكا", "مفرش-قطيفه", "مفرش-سوفت", "طقم-مطبوع"]);

// cache() بتخلي generateMetadata وContent يستخدموا نفس نتيجة التحميل في نفس الريكوست
// (قبل كده كان كل واحد فيهم بيجيب كل المنتجات ويعمل categoriesOf من الأول)
const load = cache(async (name: string) => {
  const cats = categoriesOf(await getProducts());
  const slug = safeDecode(name);
  return { cats, cat: cats.find((c) => c.slug === slug) };
});

export async function generateStaticParams() {
  const cats = categoriesOf(await getProducts());
  return cats.length ? cats.map((c) => ({ name: c.slug })) : [{ name: "x" }];
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Promise<SP> }): Promise<Metadata> {
  const { cat } = await load((await params).name);
  if (!cat) return { title: "القسم غير موجود", robots: { index: false, follow: false } };
  const sp = await searchParams;
  const f = filtersFrom(sp);
  const page = pageFrom(sp);
  const filtered = hasFilters(f);
  const total = filtered ? applyFilters(cat.items, f).length : cat.count;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const base = `/category/${cat.slug}`;
  // الصفحة ١ = المسار النضيف، وكل صفحة N بتشاور على نفسها. أي فلتر بيرجّع الـcanonical للأصل
  // وبيتحط noindex عشان نسخ الفلترة ما تتنافسش مع الصفحة الأصلية.
  const canonical = filtered ? base : pageHref(base, NO_FILTERS, Math.min(page, pages));
  // سعر البداية الحقيقي من الكتالوج بيدخل العنوان: «بطاطين جملة من 460 ج.م» بيقول للعميل
  // قبل ما يدوس إن عنده حاجة في ميزانيته. الرقم بييجي من الداتا نفسها، مفيش رقم مكتوب بالإيد.
  const priceBit = Number.isFinite(cat.min) && cat.min > 0 ? ` من ${cat.min.toLocaleString("en-US")} ج.م` : "";
  const from = Number.isFinite(cat.min) ? ` بأسعار تبدأ من ${cat.min.toLocaleString("en-US")} ج.م` : "";
  const title = page > 1 && !filtered ? `${cat.label} جملة${priceBit} بالمحلة الكبرى — صفحة ${page}` : `${cat.label} جملة${priceBit} بالمحلة الكبرى`;
  const description = `${cat.label} بسعر المصنع من مصنع الصفا بالمحلة الكبرى: ${cat.count} منتج${from}. جملة للتجار وقطاعي لتجهيز العرائس، وشحن لكل المحافظات. اطلب على واتساب.${page > 1 && !filtered ? ` صفحة ${page} من ${pages}.` : ""}`;
  const img = cat.cover ? abs(imgSrc(cat.cover)) : undefined;
  return {
    title, description,
    alternates: { canonical },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: "website", locale: "ar_EG", title, description, url: canonical, ...(img ? { images: [{ url: img }] } : {}) },
  };
}

async function Content({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Promise<SP> }) {
  const { cats, cat } = await load((await params).name);
  if (!cat) notFound();
  const sp = await searchParams;
  const f = filtersFrom(sp);
  const filtered = hasFilters(f);
  const all = filtered ? applyFilters(cat.items, f) : cat.items;
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  // أي رقم صفحة بره المدى بيتثبت على آخر صفحة (بدل 404 جوه الستريم) فاللينكات ما تعملش لوب
  const page = Math.min(Math.max(1, pageFrom(sp)), pages);
  const base = `/category/${cat.slug}`;
  const slice = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const url = `${SITE_URL}${pageHref(base, filtered ? f : NO_FILTERS, page)}`;
  const ld = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: cat.label, item: `${SITE_URL}${base}` } ] },
    { "@context": "https://schema.org", "@type": "CollectionPage", name: `${cat.label} جملة`, url, mainEntity: { "@type": "ItemList",
      itemListElement: slice.map((p, i) => ({ "@type": "ListItem", position: (page - 1) * PER_PAGE + i + 1, url: `${SITE_URL}/product/${p.id}`, name: productTitle(p.description) })) } },
  ];
  return (
    // المسافة فوق مسار التنقل كانت ٣٢px واللي تحته ١٦px، فالسطر كان طالع لوحده في فراغ.
    // -mt-4 بيخلي الاتنين ١٦px، من غير أي تغيير في المسافات التانية المعتمدة.
    <div className="-mt-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {/* rel=prev/next بتتبعت في الهيد عشان جوجل يمشي على سلسلة الصفحات */}
      {page > 1 && <link rel="prev" href={abs(pageHref(base, filtered ? f : NO_FILTERS, page - 1))} />}
      {page < pages && <link rel="next" href={abs(pageHref(base, filtered ? f : NO_FILTERS, page + 1))} />}
      {/* على الموبايل: العنوان، وبعده المنتجات على طول، وبعدها الفقرة والزرار والروابط.
          السبب: العميل لازم يشوف منتج بسعره في أول شاشة من غير سكرول.
          على الكمبيوتر الترتيب زي ما هو بالظبط (md:block بيرجّع كل حاجة لمكانها). */}
      <div className="flex flex-col md:block">
      <nav aria-label="مسار التنقل" className="order-1 md:order-none text-sm text-gray-500 mb-4"><Link href="/" className="hover:underline">الرئيسية</Link> <span>›</span> <Link href={base} className="hover:underline">{cat.label}</Link>{page > 1 && <> <span>›</span> <span className="text-gray-800">صفحة {page}</span></>}</nav>
      {/* بانر القسم: لوحة بهوية المصنع فوق المنتجات — الاسم، العدد، مدى السعر، وسطر القيمة.
          كل الأرقام بتتحسب من منتجات القسم نفسه وقت الرندر، مفيش رقم مكتوب بالإيد.
          الصورة: أول صورة منتج في القسم فيها صورة فعلية؛ لو مفيش، اللوحة بتظهر من غير صورة (عمرها ما تطلع مربع فاضي).
          القسم اللي مفيهوش منتجات مبياخدش بانر خالص.
          وبيظهر بس في أول صفحة من غير فلتر — في الصفحة ٢ أو أي بحث/فلتر جوه القسم مبيظهرش،
          عشان ما يزقّش المنتجات لتحت والعميل أصلاً بيضيّق النتيجة. */}
      {cat.count > 0 && cat.items.length > 0 && page === 1 && !filtered && (() => {
        const tile = cat.items.find((p) => (p.images?.[0] ?? "").trim() !== "")?.images[0] ?? "";
        const hasPrice = Number.isFinite(cat.min) && cat.min > 0 && Number.isFinite(cat.max) && cat.max > 0;
        const money = (n: number) => n.toLocaleString("en-US");
        return (
          <div className="order-1 md:order-none hero-weave relative mb-3 sm:mb-4 hidden sm:flex h-[168px] w-full overflow-hidden rounded-2xl text-white">
            {tile !== "" && (
              <div className="relative hidden h-full w-[186px] shrink-0 p-3 sm:block">
                <span className="relative block h-full w-full overflow-hidden rounded-xl" style={{ boxShadow: "0 0 0 1px rgba(184,137,59,0.55)" }}>
                  <img src={imgSrc(tile)} alt={`${cat.label} من مصنع الصفا`} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 40%" }} />
                </span>
              </div>
            )}
            <div className="flex min-w-0 flex-1 items-center gap-2 pl-2.5 pr-1 sm:pl-5">
              <div className="min-w-0 flex-1 text-center">
                <p className="text-[12.5px] sm:text-[20px] font-extrabold leading-tight">قسم {cat.label}</p>
                <span aria-hidden="true" className="mx-auto mt-0.5 block h-[2px] w-6 rounded-full sm:mt-1 sm:w-10" style={{ background: "var(--brass)" }} />
                <p className="mt-1.5 hidden sm:block text-[12.5px] font-semibold leading-relaxed" style={{ color: "rgba(255,255,255,0.7)" }}>أسعار المصنع · جملة وقطاعي · توصيل لكل المحافظات</p>
                {hasPrice && (
                  <p className="mt-1 flex items-baseline justify-center gap-1.5 sm:mt-1.5">
                    <span className="text-[10px] sm:text-[12px]" style={{ color: "rgba(255,255,255,0.7)" }}>يبدأ من</span>
                    <span className="text-[18px] sm:text-[30px] font-extrabold leading-none tabular-nums" style={{ color: "var(--brass)" }}>{money(cat.min)}</span>
                    <span className="text-[12px] sm:text-[14px] font-bold">ج.م</span>
                    <span className="text-[10.5px] sm:text-[12px] tabular-nums" style={{ color: "rgba(255,255,255,0.7)" }}>حتى {money(cat.max)}</span>
                  </p>
                )}
              </div>
              <span className="flex shrink-0 flex-col items-center justify-center rounded-lg px-2 py-1 sm:rounded-xl sm:px-4 sm:py-2" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(184,137,59,0.45)" }}>
                <span className="text-[15px] sm:text-[20px] font-extrabold leading-none tabular-nums">{money(cat.count)}</span>
                <span className="text-[9.5px] sm:text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.72)" }}>منتج</span>
              </span>
            </div>
          </div>
        );
      })()}
      {/* بانر القسم — موبايل: كارت مقسوم ٨٣px (بلوك نحاسي فيه العدد + الاسم والسعر على النقشة) */}
      {cat.count > 0 && page === 1 && !filtered && (() => {
        const money = (n: number) => n.toLocaleString("en-US");
        return (
          <div className="order-1 md:order-none relative mb-3 flex h-[62px] w-full overflow-hidden rounded-2xl text-white sm:hidden" style={{ background: "var(--forest)" }}>
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px]" style={{ background: "var(--brass)" }} />
            <div className="flex w-[84px] shrink-0 flex-col items-center justify-center gap-0.5" style={{ background: "var(--brass)" }}>
              <span className="text-[20px] font-extrabold leading-none tabular-nums" style={{ color: "#14352e" }}>{money(cat.count)}</span>
              <span className="text-[9.5px] font-bold" style={{ color: "rgba(20,53,46,0.75)" }}>منتج في القسم</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-3">
              <p className="text-[13.5px] font-extrabold leading-tight">قسم {cat.label}</p>
              <p className="mt-0.5 text-[10px]" style={{ color: "rgba(255,255,255,0.65)" }}>أسعار المصنع · جملة وقطاعي</p>
              {Number.isFinite(cat.min) && cat.min > 0 && (
                <p className="mt-0.5 flex items-baseline gap-1">
                  <span className="text-[10px]" style={{ color: "rgba(255,255,255,0.65)" }}>يبدأ من</span>
                  <span className="text-[15px] font-extrabold leading-none tabular-nums" style={{ color: "var(--brass)" }}>{money(cat.min)}</span>
                  <span className="text-[10px]">ج.م</span>
                </p>
              )}
            </div>
          </div>
        );
      })()}
      <h1 className="order-2 md:order-none text-[28px] lg:text-[36px] font-extrabold mb-3">{cat.label} جملة وقطاعي{SHORT_H1.has(cat.slug) ? " بسعر المصنع" : ""}{SHORTEST_H1.has(cat.slug) ? "" : " من مصنع الصفا"}{SHORT_H1.has(cat.slug) ? "" : " بالمحلة الكبرى"}</h1>
      <p className="order-4 md:order-none text-gray-700 leading-loose max-w-3xl mb-2">
        {cat.intro} عندنا {cat.count} منتج في القسم{Number.isFinite(cat.min) ? `، وأسعارهم من ${cat.min.toLocaleString("en-US")} إلى ${cat.max.toLocaleString("en-US")} ج.م` : ""}. المصنع في {SITE.address.split("،")[0]} وبنشحن لكل محافظات مصر.
      </p>
      <a href={waLink(`مرحباً، عايز أستفسر عن ${cat.label} بالجملة`)} target="_blank" rel="noopener noreferrer" className="order-5 md:order-none btn-accent btn-md inline-flex items-center gap-2 self-start"><MessageCircle size={18} /> اسأل على واتساب</a>
      {/* روابط داخلية: العروض الجاهزة والشحن، بتوصل جوجل بالصفحات وبتمنع أي صفحة تبقى طرف لوحدها */}
      <div className="order-6 md:order-none flex flex-wrap gap-2 mt-4 mb-8 text-sm">
        <Link href="/bride" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بتجهز عروسة؟ شوف عروض العروسة الجاهزة</Link>
        <Link href="/shipping" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">الشحن لكل المحافظات</Link>
      </div>

      <div className="order-3 md:order-none">
      <CategoryGrid
        basePath={base}
        page={page}
        pages={pages}
        total={all.length}
        filters={f}
        facets={facetsFor(cat.items, f)}
        items={slice.map((p) => ({ id: p.id, title: productTitle(p.description), text: p.description, price: p.price, image: p.images?.[0] ?? "" }))}
      />
      </div>
      </div>

      {/* محتوى قسم البطاطين — تحت الشبكة بالظبط، مابيلمسش البانر ولا العنوان ولا أول صف منتجات.
          كل رقم هنا (وزن، سعر، موديل) محسوب من كتالوج القسم نفسه: 43 منتج، من 460 لـ 2400 ج.م. */}
      {cat.slug === "بطانيه" && (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-extrabold mb-3">بطاطين جملة من المصنع — دليل الوزن والسعر</h2>
          <p className="text-gray-700 leading-loose mb-4">
            عندنا {cat.count} موديل بطانية في القسم، أسعارها من {cat.min.toLocaleString("en-US")} إلى {cat.max.toLocaleString("en-US")} ج.م.
            البطانية بتتحدد بالوزن قبل أي حاجة: الوزن هو اللي بيقول البطانية دي تنفع لشتا المحلة ولا لبيت في القاهرة، وهل تنفع للعرايس ولا للاستخدام اليومي.
            وإحنا من مصانع بطاطين الجملة في المحلة الكبرى، فالسعر اللي فوق سعر مصنع مش سعر تاجر.
          </p>

          <h3 className="text-lg font-extrabold mb-2">الوزن اللي تختار عليه</h3>
          <ul className="text-gray-700 leading-loose mb-4 space-y-1">
            <li><strong>خفيفة (2–3 ك):</strong> من 460 إلى 755 ج.م — للاستخدام اليومي والأوضة اللي فيها دفاية.</li>
            <li><strong>متوسطة (6–7 ك):</strong> من 1,210 إلى 1,575 ج.م — الاختيار الأكثر طلباً لجهاز العروسة وللشتا العادي.</li>
            <li><strong>ثقيلة (8 ك):</strong> من 1,465 إلى 1,725 ج.م — لأبرد الشهور وللي بيسأل على بطانية تقيلة.</li>
            <li><strong>بطاطين أطفال:</strong> 7 موديلات من 890 إلى 2,400 ج.م، بمقاسات أصغر من بطانية الكبار.</li>
          </ul>
          <p className="text-gray-700 leading-loose mb-4">
            فيه كمان موديلات بتتباع من غير وزن مكتوب في اسمها — دي بنقولك وزنها على واتساب قبل ما تطلب.
          </p>

          <h3 className="text-lg font-extrabold mb-2">الفرق بين بطانية الكبار وبطانية الأطفال</h3>
          <p className="text-gray-700 leading-loose mb-4">
            بطانية الكبار أكبر في المقاس وبتتوزن بالكيلو (2 و3 و6 و7 و8 ك)، وبطانية الأطفال أصغر وبتتجهز لمقاس سرير الطفل.
            الاتنين من نفس الموديلات اللي بتشوفها فوق، زي أصلان ونانا ورمسيس، فالاختيار بينهم بيرجع لمقاس السرير مش للخامة.
          </p>

          <h3 className="text-lg font-extrabold mb-2">أسئلة بتتكرر</h3>
          <div className="space-y-3 mb-5">
            <div className="shop-card p-4">
              <p className="font-bold mb-1">سعر بطانية 6 كيلو كام؟</p>
              <p className="text-gray-700 leading-relaxed">من 1,210 إلى 1,425 ج.م، وفيه 5 موديلات بالوزن ده في القسم. السعر بيختلف بالموديل والخامة مش بالوزن لوحده.</p>
            </div>
            <div className="shop-card p-4">
              <p className="font-bold mb-1">بتبيعوا جملة وقطاعي؟</p>
              <p className="text-gray-700 leading-relaxed">الاتنين. البيع القطاعي بنفس سعر المصنع المعروض فوق، والجملة للتجار بخصم أكبر، والحد الأدنى لطلب الجملة 30,000 ج.م، وتفاصيل الكميات بنبعتها على واتساب.</p>
            </div>
            <div className="shop-card p-4">
              <p className="font-bold mb-1">بطانية جهاز العروسة تكون كام كيلو؟</p>
              <p className="text-gray-700 leading-relaxed">الغالب في جهاز العروسة هو الوزن المتوسط (6–7 ك)، وأسعاره من 1,210 إلى 1,575 ج.م. ولو العروسة بتحب التقيل، الوزن 8 ك موجود بـ1,465 إلى 1,725 ج.م.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/category/دفايه" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بطاطين جملة من المصنع — شوف الدفايات كمان</Link>
            <Link href="/category/لحاف" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">لحاف للشتا</Link>
            <Link href="/bride" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بطاطين جهاز العروسة</Link>
            <Link href="/mahalla" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بطاطين المحلة الكبرى</Link>
            <Link href="/product/198" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بطانية 8 ك من نانا</Link>
            <Link href="/product/191" className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm font-semibold">بطانية 6 ك من نانا</Link>
          </div>
        </section>
      )}

      <CategoryGuide slug={cat.slug} label={cat.label} count={cat.count} min={cat.min} max={cat.max} />

      <section className="mt-12">
        <h2 className="text-xl font-extrabold mb-3">أقسام تانية</h2>
        <div className="flex flex-wrap gap-2">
          {cats.filter((c) => c.slug !== cat.slug).map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className="px-4 py-2 rounded-full border border-[color:var(--line)] bg-white hover:shadow-sm text-sm font-semibold">{c.label} ({c.count})</Link>)}
        </div>
      </section>
    </div>
  );
}

export default function CategoryPage({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Promise<SP> }) {
  return (
    <Suspense
      fallback={
        // الهيكل ده مرسوم بنفس مقاسات المحتوى الحقيقي بالظبط (نفس الكروت ونفس عددها)،
        // عشان لحظة ما المحتوى يوصل مايحصلش أي زحزحة للصفحة (ده كان أكبر مصدر CLS).
        <div aria-busy="true" aria-label="جاري التحميل">
          <div className="h-5 w-40 bg-gray-200 rounded mb-4" />
          <div className="h-9 w-2/3 bg-gray-200 rounded mb-3" />
          <div className="h-5 w-full max-w-3xl bg-gray-200 rounded mb-2" />
          <div className="h-5 w-2/3 max-w-3xl bg-gray-200 rounded mb-3" />
          <div className="h-11 w-44 bg-gray-200 rounded-full mb-4" />
          <div className="flex flex-wrap gap-2 mt-4 mb-8">
            <div className="h-10 w-64 bg-gray-200 rounded-full" />
            <div className="h-10 w-40 bg-gray-200 rounded-full" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-11 bg-gray-200 rounded col-span-2 md:col-span-1" />)}
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {[64, 72, 88, 96].map((w) => <div key={w} className="h-8 bg-gray-200 rounded-full" style={{ width: w }} />)}
          </div>
          <div className="h-5 w-24 bg-gray-200 rounded mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-stretch">
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className="shop-card h-full flex flex-col overflow-hidden">
                <div className="relative aspect-square bg-gray-200" />
                <div className="p-4 flex flex-col gap-1.5 flex-1">
                  <div className="min-h-[3.25rem] flex flex-col gap-1.5">
                    <div className="h-4 w-5/6 bg-gray-200 rounded" />
                    <div className="h-4 w-2/3 bg-gray-200 rounded" />
                  </div>
                  <div className="h-5 w-20 bg-gray-200 rounded mt-auto" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-10 mt-8" />
          <div className="mt-12 h-24" />
        </div>
      }
    >
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
