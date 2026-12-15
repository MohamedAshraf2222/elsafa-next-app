import { pageMeta } from "../lib/seo";

export const metadata = pageMeta("تواصل معنا", "اتصل بمصنع الصفا للمفروشات أو ابعت على واتساب للاستفسار عن الأسعار والكميات والشحن.", "/contact");

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
