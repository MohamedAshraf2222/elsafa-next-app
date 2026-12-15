import Link from "next/link";
import { Factory, Boxes, Truck, MessageCircle } from "lucide-react";
import { SITE, waLink } from "../lib/utils";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta("من نحن", "مصنع الصفا للمفروشات وتجارة الجملة في المحلة الكبرى: تصنيع مباشر وشحن لكل المحافظات.", "/about");

const values = [
  { icon: Factory, title: "تصنيع مباشر", text: "المنتجات بتخرج من المصنع لعميلنا من غير وسطاء، وده اللي بيخلّي السعر مناسب." },
  { icon: Boxes, title: "تجارة جملة", text: "بنتعامل مع أصحاب المحلات والتجار، وتقدر تتفق معانا على الكميات والأسعار." },
  { icon: Truck, title: "شحن لكل المحافظات", text: "بنوصّل طلبك لأي محافظة في مصر، ونتفق معاك على ميعاد التسليم." },
];

const steps = [
  "اتصفح الكتالوج وابحث بالاسم أو القسم أو السعر.",
  "ضيف المنتجات للسلة، أو كلمنا واتساب لو عايز تسأل عن كمية أو سعر جملة.",
  "نأكد معاك الطلب والعنوان ونشحنه لحد عندك.",
];

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto">
      <section className="hero-weave rise rounded-3xl px-6 py-12 md:px-12 md:py-16 text-white mb-12">
        <h1 className="text-3xl md:text-5xl font-extrabold leading-tight mb-4">{SITE.name} للمفروشات</h1>
        <p className="text-white/80 text-lg max-w-2xl leading-relaxed">
          مصنع مفروشات وتجارة جملة في {SITE.address}. بنصنّع ونبيع للتجار وأصحاب المحلات، وبنشحن لكل محافظات مصر.
        </p>
      </section>

      <section className="grid md:grid-cols-3 gap-5 mb-14">
        {values.map((v, i) => (
          <div key={v.title} className="rise shop-card p-6" style={{ "--i": i } as React.CSSProperties}>
            <span className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white" style={{ background: "var(--forest)" }}>
              <v.icon size={24} />
            </span>
            <h2 className="font-bold text-lg text-gray-800 mb-2">{v.title}</h2>
            <p className="text-gray-600 leading-relaxed">{v.text}</p>
          </div>
        ))}
      </section>

      <section className="mb-14">
        <h2 className="text-2xl font-extrabold text-gray-800 mb-6">إزاي تطلب؟</h2>
        <ol className="space-y-4">
          {steps.map((s, i) => (
            <li key={i} className="shop-card p-5 flex items-center gap-4">
              <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-bold text-white" style={{ background: "var(--brass)" }}>{i + 1}</span>
              <span className="text-gray-700">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="shop-card p-8 text-center">
        <h2 className="text-2xl font-extrabold text-gray-800 mb-2">عايز سعر جملة؟</h2>
        <p className="text-gray-600 mb-6">كلمنا ونرد عليك في أقرب وقت.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={waLink("أريد الاستفسار عن أسعار الجملة")} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2">
            <MessageCircle size={20} /> كلمنا على واتساب
          </a>
          <Link href="/contact" className="btn-primary btn-md">صفحة التواصل</Link>
        </div>
      </section>
    </div>
  );
}
