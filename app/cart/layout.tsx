import { pageMeta } from "../lib/seo";

export const metadata = { ...pageMeta("سلة المشتريات", "راجع المنتجات اللي في سلتك.", "/cart"), robots: { index: false, follow: true } };

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
