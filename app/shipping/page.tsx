import InfoPage from "../components/InfoPage";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta("الشحن والتوصيل", "الشحن من المحلة الكبرى لكل محافظات مصر، وتكلفته بتتحدد عند تأكيد الطلب.", "/shipping");

const sections = [
  { title: "تكلفة الشحن", points: ["بتختلف حسب المحافظة وحجم الطلب، وبنبلّغك بيها على واتساب قبل ما تأكد. مفيش أي تكلفة بتتضاف من غير موافقتك."] },
  { title: "ميعاد التوصيل", points: ["بنتفق معاك على الميعاد المتوقع وقت تأكيد الطلب."] },
  { title: "عند الاستلام", points: ["راجع العدد والأصناف وحالة المنتجات، ولو فيه أي مشكلة كلمنا على طول."] },
];

export default function ShippingPage() {
  return <InfoPage title="الشحن والتوصيل" intro="بنشحن من المحلة الكبرى لكل محافظات مصر." sections={sections} />;
}
