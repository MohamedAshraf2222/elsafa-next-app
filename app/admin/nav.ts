import { LayoutDashboard, Package, Gift, LayoutGrid, Send, ShoppingBag, Users, Calculator, History, Megaphone, BarChart3, UserRound, Ticket, ArrowUpDown, type LucideIcon } from "lucide-react";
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
      { label: "العملاء", href: "/admin/customers", icon: UserRound, roles: ["owner"] },
      { label: "الكوبونات", href: "/admin/coupons", icon: Ticket, roles: ["owner"] },
      { label: "مصاريف الحملات", href: "/admin/sales/campaigns", icon: Megaphone, roles: ["owner"] },
      { label: "العدّادات", href: "/admin/counters", icon: BarChart3, roles: ["owner"] },
    ],
  },
  {
    title: "الكتالوج",
    items: [
      { label: "المنتجات", href: "/admin", icon: Package, exact: true },
      { label: "ترتيب المنتجات", href: "/admin/order", icon: ArrowUpDown, roles: ["owner", "editor"] },
      { label: "عرض العروسة", href: "/admin/bride", icon: Gift, roles: ["owner", "editor"] },
      { label: "أقسام الرئيسية", href: "/admin/sections", icon: LayoutGrid, roles: ["owner"] },
      { label: "التكلفة والربح", href: "/admin/margin", icon: Calculator, roles: ["owner"] },
    ],
  },
  { title: "النشر", items: [{ label: "منشورات تليجرام", href: "/admin/telegram", icon: Send, badge: "pendingPosts", roles: ["owner"] }] },
  {
    title: "الإدارة",
    items: [
      { label: "المشرفين", href: "/admin/users", icon: Users, roles: ["owner"] },
      { label: "سجل التغييرات", href: "/admin/audit", icon: History, roles: ["owner"] },
    ],
  },
];

export const flatNav = NAV.flatMap((g) => g.items);
