import { pageMeta } from "../lib/seo";

export const metadata = { ...pageMeta("إتمام الطلب", "اكتب بياناتك واختار طريقة الدفع وابعت طلبك.", "/checkout"), robots: { index: false, follow: true } };

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
