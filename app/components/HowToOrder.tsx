import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { waLink } from "../lib/utils";
import AnimatedSteps from "./AnimatedSteps";
import Reveal from "./Reveal";

// نفس الخطوات التلاتة اللي في «من نحن» — مكتوبة هنا مرة واحدة وبتستخدمها الرئيسية وصفحة من نحن.
export const ORDER_STEPS = [
  "اتصفح الكتالوج وابحث بالاسم أو القسم أو السعر.",
  "ضيف المنتجات للسلة، أو كلمنا واتساب لو عايز تسأل عن كمية أو سعر جملة.",
  "نأكد معاك الطلب والعنوان ونشحنه لحد عندك.",
];

export function OrderSteps() {
  return (
    <ol className="space-y-4">
      {ORDER_STEPS.map((s, i) => (
        <li key={i} className="shop-card p-5 flex items-center gap-4">
          <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-bold text-white" style={{ background: "var(--brass)" }}>{i + 1}</span>
          <span className="text-gray-700">{s}</span>
        </li>
      ))}
    </ol>
  );
}

export default function HowToOrder() {
  return (
    <section id="how" className="mb-10 scroll-mt-24">
      <Reveal className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[22px] font-extrabold text-gray-900">كيف تطلب؟</h2>
          <p className="text-sm text-gray-500">تلات خطوات وبس، وممكن تطلب على واتساب لو تحب.</p>
        </div>
        <a href={waLink("أريد أطلب")} target="_blank" rel="noopener noreferrer" className="btn-accent btn-md inline-flex items-center gap-2">
          <MessageCircle size={18} /> اطلب على واتساب
        </a>
      </Reveal>
      <AnimatedSteps steps={ORDER_STEPS} />
      <p className="mt-3 text-sm text-gray-500">
        تفاصيل الشحن لكل محافظة في <Link href="/shipping" className="font-bold hover:underline" style={{ color: "var(--forest)" }}>صفحة الشحن</Link>.
      </p>
    </section>
  );
}
