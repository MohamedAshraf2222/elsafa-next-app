import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { pageMeta } from "../lib/seo";
import { SHIPPING_FROM, SHIPPING_TO } from "../lib/shop-config";
import { SITE, telLink, waLink } from "../lib/utils";
import FaqItem from "../components/FaqItem";
import { getProducts } from "../lib/products";
import { categoriesOf } from "../lib/categories";

// صفحة هبوط لبحث «مفروشات المحلة». النصوص كلها من الكوبي المعتمد بالحرف.
const TITLE = "مفروشات المحلة الكبرى بسعر المصنع — من 95 ج.م وشحن لكل مصر";

// العدد في الوصف وفي نص الصفحة بيتقري من الكتالوج وقت الرندر (زي أدلة الأقسام)، مش رقم مكتوب
// بالإيد — كان مكتوب 853 والكتالوج 860. والوصف ده هو اللي بيظهر في نتيجة جوجل، فالرقم لازم يبقى صح.
// العنوان جاهز وفيه اسم البراند، فبنستخدم absolute عشان قالب الموقع مايضيفهوش تاني
export async function generateMetadata(): Promise<Metadata> {
  const total = (await getProducts()).length;
  const description = `مفروشات المحلة الكبرى من مصنع الصفا: ${total} منتج في 13 قسم بأسعار من 95 إلى 3,290 ج.م، جملة للتجار وخصم أكبر، وشحن لكل المحافظات.`;
  return { ...pageMeta(TITLE, description, "/mahalla"), title: { absolute: TITLE } };
}

// الأقسام الـ13: الاسم وعدد المنتجات ومدى السعر والرابط — كله بيتحسب من الكتالوج وقت الرندر.
// مفيش رقم مكتوب بالإيد، فمستحيل الصفحة دي تختلف مع صفحة القسم (كانت بتقول فوط حمام من 125
// وصفحة القسم بتقول 130).
const catRows = (cats: { label: string; slug: string; count: number; min: number; max: number }[]) =>
  cats.map((c) => ({
    text: `${c.label} — ${c.count} منتج — من ${Number.isFinite(c.min) ? c.min.toLocaleString("en-US") : "—"} إلى ${Number.isFinite(c.max) ? c.max.toLocaleString("en-US") : "—"} ج.م`,
    href: `/category/${c.slug}`,
  }));

const FAQ = [
  {
    q: "إزاي أطلب من المصنع؟",
    a: "ضيف المنتجات اللي عايزها للسلة، اكتب بياناتك، واعمل الفاتورة وابعتها على واتساب. أو كلمنا على 01132877010. الفاتورة لوحدها مش تأكيد للطلب، والطلب بيتأكد لما نرد عليك ونتأكد من التوافر وتكلفة الشحن، وبعدها بنشحنه.",
  },
  {
    q: "بتبيعوا جملة ولا قطاعي؟",
    a: "الاتنين، بنبيع جملة وقطاعي. الأسعار المعروضة قطاعي بس محسوبة بسعر الجملة، والتجار ليهم خصم أكبر.",
  },
  {
    q: "السعر للطقم ولا للقطعة؟",
    a: "السعر المعروض للطقم كامل مش للقطعة. يعني لما تلاقي «فوطه 4 قطع قطن ديجراديه» بـ450 ج.م، الـ450 دي سعر الأربع قطع مع بعض، مش سعر القطعة الواحدة.",
  },
  {
    q: "الشحن بكام وبيوصل إمتى؟",
    a: `بنشحن من المحلة الكبرى لكل محافظات مصر. سعر الشحن ثابت لكل منطقة وبيبدأ من ${SHIPPING_FROM} ج.م وأعلى سعر ${SHIPPING_TO} ج.م، وبيظهر لوحده في صفحة الطلب قبل ما تأكد. التوصيل خلال يومين، وبنحدد معاك الميعاد بالظبط وقت تأكيد الطلب. ولو الكمية كبيرة بنتفق معاك على سعر شحن مناسب. والأوردرات الكبيرة أو المخصوصة بننفّذها نفس يوم تأكيد الطلب.`,
  },
  {
    q: "أدفع إزاي؟ وفيه عربون؟",
    a: "كاش عند الاستلام، أو إنستاباي، أو فودافون كاش. أي أوردر عليه عربون، وقيمته بتتحدد حسب الطلب وبالاتفاق مع العميل، وبيتدفع إنستاباي أو فودافون كاش، والباقي كاش عند الاستلام. ومتحوّلش أي مبلغ قبل ما نأكد الطلب ونبعتلك بيانات التحويل.",
  },
  {
    q: "ينفع أرجّع أو أستبدل؟",
    a: "للمستهلك: خلال 14 يوم من الاستلام تقدر ترجّع أو تستبدل من غير ما تبدي أسباب، بشرط إن المنتج بحالته الأصلية، من غير استعمال أو غسيل، وبالتغليف ومعاه الفاتورة. ولو فيه عيب، عندك 30 يوم للاستبدال أو الاسترجاع من غير أي تكلفة. للتجار: شروط الاستبدال بتتحدد بالاتفاق وقت تأكيد الطلب.",
  },
  {
    q: "فين المصنع ومواعيد العمل؟",
    a: "المصنع في شارع قسم ثالث، المحلة. مواعيد العمل من السبت للخميس، من 9 الصبح لـ 9 بالليل، والجمعة مغلق. التليفون: 01132877010.",
  },
];

// نفس الـJSON المعتمد، بيتحط في الصفحة كسكريبت واحد. سكيما المتجر في الـlayout زي ما هي.
// بيانات جوجل للصفحة: نفس مصفوفة FAQ فوق، فالسؤال والجواب والأسعار مصدرهم واحد ومستحيل يختلفوا.
const MAHALLA_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "LocalBusiness",
      "@id": "https://elsafafactory.com/#store",
      name: "مصنع الصفا للمفروشات",
      url: "https://elsafafactory.com/mahalla",
      telephone: "+201132877010",
      image: "https://elsafafactory.com/og.jpg",
      address: {
        "@type": "PostalAddress",
        streetAddress: "شارع قسم ثالث",
        addressLocality: "المحلة الكبرى",
        addressRegion: "الغربية",
        addressCountry: "EG",
      },
      areaServed: "EG",
      sameAs: ["https://www.facebook.com/elsafafactory/"],
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
          opens: "09:00",
          closes: "21:00",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://elsafafactory.com/mahalla#faq",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
});

export default async function MahallaPage() {
  const products = await getProducts();
  const total = products.length;
  return (
    <div className="max-w-5xl mx-auto">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: MAHALLA_LD }} />

      <section className="hero-weave rise rounded-3xl px-6 py-10 md:px-12 md:py-14 text-white mb-8">
        <h1 className="page-h1 text-3xl md:text-4xl font-extrabold mb-3 leading-tight">مفروشات المحلة الكبرى بسعر المصنع، جملة للتجار وأصحاب المحلات</h1>
        <p className="text-white/80 text-lg leading-relaxed">
          مصنع الصفا للمفروشات، مصنع وتجارة جملة في المحلة الكبرى، محافظة الغربية. عندنا {total} منتج في 13 قسم: فوط وبشاكير وبرانس، وأطقم سرير ومفارش، وكوفرتات ولحاف وبطاطين ودفايات. أسعار الأقسام من 95 إلى 3,290 ج.م. بنبيع جملة وقطاعي، وبنشحن لكل محافظات مصر. العنوان: شارع قسم ثالث، المحلة. التليفون: 01132877010.
        </p>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-3">الأقسام والأسعار</h2>
        <p className="text-gray-700 leading-loose mb-4">عندنا {total} منتج في 13 قسم، وده عدد المنتجات ومدى السعر في كل قسم:</p>
        <ul className="divide-y divide-[color:var(--line)]">
          {catRows(categoriesOf(products)).map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="flex items-center justify-between gap-3 py-2.5 text-gray-700 hover:text-[color:var(--forest)]">
                <span className="font-semibold">{c.text}</span>
                <span className="text-sm text-gray-600 shrink-0">التفاصيل ›</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-gray-700 leading-loose mt-4">الأسعار بالجنيه المصري. السعر المعروض للطقم كامل، مش للقطعة. الأسعار ممكن تتغير، والسعر النهائي هو اللي بنأكده معاك قبل الشحن.</p>
        <p className="text-gray-700 leading-loose mt-2">الأسعار المعروضة قطاعي، بس محسوبة بسعر الجملة، والتجار ليهم خصم أكبر.</p>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-3">تجهيز العرائس</h2>
        <p className="text-gray-700 leading-loose mb-4">
          في قسم عروض العروسة باقت جاهزة: جهاز العروسة كامل 52 صنف و198 قطعة بـ34,420 ج.م، وعرض الفوط الكاملة 18 صنف و77 قطعة بـ8,120 ج.م، وعرض الشتا 8 أصناف و9 قطع بـ10,065 ج.م. كل عرض فيه محتوياته وصوره وسعره.
        </p>
        <Link href="/bride" className="btn-primary btn-md inline-flex items-center gap-2">عروض العروسة</Link>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-3">الشحن والتوصيل</h2>
        <p className="text-gray-700 leading-loose mb-4">
          بنشحن من المحلة الكبرى لكل محافظات مصر. سعر الشحن ثابت لكل منطقة، بيبدأ من {SHIPPING_FROM} ج.م وأعلى سعر {SHIPPING_TO} ج.م، وبيظهر لوحده في صفحة الطلب قبل ما تأكد، وبيتكتب في الفاتورة. التوصيل خلال يومين، وبنحدد معاك الميعاد بالظبط وقت تأكيد الطلب.
        </p>
        <p className="text-gray-700 leading-loose mb-4">لو الكمية كبيرة، كلمنا على واتساب ونتفق معاك على سعر شحن مناسب. والأوردرات الكبيرة أو المخصوصة بننفّذها نفس يوم تأكيد الطلب.</p>
        <Link href="/shipping" className="btn-primary btn-md inline-flex items-center gap-2">الشحن لكل المحافظات</Link>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-3">الاستبدال والاسترجاع</h2>
        <p className="text-gray-700 leading-loose mb-3">
          للمستهلك: خلال 14 يوم من الاستلام تقدر تستبدل المنتج أو ترجّعه وتسترد قيمته من غير ما تبدي أسباب، بشرط إنه يكون بحالته الأصلية، من غير استعمال أو غسيل، وبالتغليف ومعاه الفاتورة.
        </p>
        <p className="text-gray-700 leading-loose mb-3">
          ولو فيه عيب: خلال 30 يوم من الاستلام تقدر تستبدل أو تسترجع المنتج المعيب أو المخالف للمواصفات من غير أي تكلفة عليك.
        </p>
        <p className="text-gray-700 leading-loose mb-3">للتجار وطلبات الجملة: شروط الاستبدال بتتحدد بالاتفاق وقت تأكيد الطلب.</p>
        <p className="text-gray-700 leading-loose mb-4">لأي إرجاع ابعتلنا على واتساب رقم الفاتورة وصورة المنتج، وهنتفق معاك على طريقة الإرجاع ورد المبلغ.</p>
        <Link href="/returns" className="btn-primary btn-md inline-flex items-center gap-2">الاستبدال والاسترجاع</Link>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-3">الطلب والدفع</h2>
        <p className="text-gray-700 leading-loose mb-2">إزاي تطلب:</p>
        <ul className="list-disc pr-5 space-y-1 text-gray-700 leading-loose mb-4">
          <li>اتصفح الأقسام أو ابحث بالاسم أو القسم أو السعر.</li>
          <li>ضيف المنتجات للسلة، أو كلمنا على واتساب لو عايز تسأل عن كمية أو سعر جملة.</li>
          <li>ابعت الفاتورة على واتساب، ونأكد معاك الطلب والعنوان، وبعدها بنشحنه.</li>
        </ul>
        <p className="text-gray-700 leading-loose mb-3">إنشاء الفاتورة على الموقع مش تأكيد للطلب. الطلب بيتأكد لما نرد عليك ونتأكد من التوافر وتكلفة الشحن.</p>
        <p className="text-gray-700 leading-loose mb-3">الدفع: كاش عند الاستلام، أو إنستاباي، أو فودافون كاش. متحوّلش أي مبلغ قبل ما نأكد الطلب ونبعتلك بيانات التحويل.</p>
        <p className="text-gray-700 leading-loose mb-3">العربون: أي أوردر عليه عربون، وقيمته بتتحدد حسب الطلب وبالاتفاق مع العميل. العربون بيتدفع إنستاباي أو فودافون كاش، والباقي كاش عند الاستلام.</p>
        <p className="text-gray-700 leading-loose mb-3">العينات: مفيش عينات للتجار.</p>
        <p className="text-gray-700 leading-loose mb-4">
          مواعيد العمل: السبت – الخميس، من 9:00 ص لـ 9:00 م، والجمعة مغلق. التليفون: 01132877010. العنوان: شارع قسم ثالث، المحلة.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href={waLink("مرحباً، عايز أستفسر عن مفروشات المحلة")} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2"><MessageCircle size={20} /> اسأل على واتساب</a>
          <a href={telLink} className="btn-primary btn-md inline-flex items-center gap-2" dir="ltr"><Phone size={18} /> {SITE.phoneLocal}</a>
          <Link href="/contact" className="btn-primary btn-md inline-flex items-center gap-2">صفحة التواصل</Link>
        </div>
      </section>

      <section className="shop-card p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-800 mb-4">الأسئلة الشائعة</h2>
        <div className="space-y-4">
          {FAQ.map((f, i) => (
            <FaqItem key={f.q} q={f.q} a={f.a} variant="row" index={i} open={i === 0} />
          ))}
        </div>
      </section>
    </div>
  );
}
