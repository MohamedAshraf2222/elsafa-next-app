import { LayoutDashboard, Package, Gift, LayoutGrid, Send, ShoppingBag, Users, type LucideIcon } from "lucide-react";
import type { AdminRole } from "./_auth";

// قايمة الداشبورد في مكان واحد: لإضافة صفحة جديدة ضيف سطر واحد هنا وهتظهر في القايمة لوحدها.
// badge: اسم عدّاد بيتحسب في layout.tsx وبيظهر كرقم جنب البند (زي الطلبات الجديدة).
export type NavItem = { label: string; href: string; icon: LucideIcon; exact?: boolean; roles?: AdminRole[]; badge?: string };
export type NavGroup = { title: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  { title: "نظرة عامة", items: [{ label: "لوحة المؤشرات", href: "/admin/dashboard", icon: LayoutDashboard, roles: ["owner"] }] },
  {
    title: "المبيعات",
    items: [
      { label: "الطلبات والمبيعات", href: "/admin/sales", icon: ShoppingBag, badge: "newOrders", roles: ["owner"] },
    ],
  },
  {
    title: "الكتالوج",
    items: [
      { label: "المنتجات", href: "/admin", icon: Package, exact: true },
      { label: "عرض العروسة", href: "/admin/bride", icon: Gift, roles: ["owner"] },
      { label: "أقسام الرئيسية", href: "/admin/sections", icon: LayoutGrid, roles: ["owner"] },
    ],
  },
  { title: "النشر", items: [{ label: "منشورات تليجرام", href: "/admin/telegram", icon: Send, badge: "pendingPosts", roles: ["owner"] }] },
  {
    title: "الإدارة",
    items: [
      { label: "المشرفين", href: "/admin/users", icon: Users, roles: ["owner"] },
    ],
  },
];

export const flatNav = NAV.flatMap((g) => g.items);
