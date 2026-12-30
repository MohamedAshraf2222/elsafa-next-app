import InfoPage from "../components/InfoPage";
import { pageMeta } from "../lib/seo";
import { SHIPPING_FROM } from "../lib/shop-config";

export const metadata = pageMeta("الأسئلة الشائعة", "إجابات سريعة عن الطلب والشحن والدفع والاستبدال.", "/faq");

const sections = [
  { title: "إزاي أطلب؟", points: ["ضيف المنتجات للسلة، اكتب بياناتك، واعمل الفاتورة وابعتها على واتساب. أو كلمنا على طول."] },
  { title: "بتبيعوا جملة وقطاعي؟", points: ["أيوه. لأسعار الكميات كلمنا على واتساب."] },
  { title: "الشحن بكام وبياخد قد إيه؟", points: [`بيبدأ من ${SHIPPING_FROM} ج.م وبيختلف حسب المحافظة والمنطقة، وبيظهر لوحده في صفحة الطلب قبل التأكيد. التوصيل خلال يومين.`] },
  { title: "أدفع إزاي؟", points: ["كاش عند الاستلام، أو إنستاباي، أو فودافون كاش."] },
  { title: "ينفع أستبدل أو أرجّع؟", points: ["أيوه، خلال 14 يوم من الاستلام، و30 يوم لو فيه عيب. التفاصيل في صفحة الاستبدال."] },
  { title: "إزاي أعرف المقاس والخامة؟", points: ["لو مش مكتوبين في صفحة المنتج، ابعتلنا كود المنتج على واتساب."] },
];

// نفس الأسئلة اللي في الصفحة، مفيش سؤال مخترع
const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: sections.map((s) => ({
    "@type": "Question",
    name: s.title,
    acceptedAnswer: { "@type": "Answer", text: s.points.join(" ") },
  })),
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <InfoPage title="الأسئلة الشائعة" intro="أكتر الأسئلة اللي بتيجيلنا." sections={sections} collapsible />
    </>
  );
}
