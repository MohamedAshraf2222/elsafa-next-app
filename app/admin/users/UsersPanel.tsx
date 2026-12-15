"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users } from "lucide-react";
import { createUser, deleteUser, resetUserPassword, setUserActive, setUserName, setUserRole } from "./actions";
import { useToast } from "../../components/Toast";
import { Badge, Empty, PageHeader } from "../ui";

export type UserRow = { id: string; name: string; identifier: string; role: "owner" | "editor"; active: boolean; last_login_at: string | null };

const ROLE = { editor: "مشرف (المنتجات بس)", owner: "مالك (كل الصلاحيات)" } as const;
const ROLE_SHORT = { editor: "مشرف", owner: "مالك" } as const;
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }) : "لسه ما دخلش");

export default function UsersPanel({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState({ name: "", identifier: "", password: "", role: "editor" as "owner" | "editor" });
  const [busy, setBusy] = useState(false);

  const run = async (p: Promise<{ ok: boolean; error?: string }>, okMsg: string) => {
    setBusy(true);
    const r = await p;
    setBusy(false);
    if (r.ok) { toast(okMsg); router.refresh(); } else toast(r.error ?? "حصل خطأ", "error");
    return r.ok;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await run(createUser(f), "تم إضافة المشرف")) setF({ name: "", identifier: "", password: "", role: "editor" });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="المشرفين"
        sub="أضف حد بالبريد أو رقم التليفون وباسورد. المشرف بيعدّل على المنتجات بس، والمبيعات وباقي اللوحة للمالك."
      />

      <form onSubmit={add} className="adm-card grid gap-3 p-5 sm:grid-cols-2">
        <input className="adm-field" required placeholder="الاسم" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="adm-field" dir="ltr" required placeholder="البريد أو رقم التليفون" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} />
        <input className="adm-field" dir="ltr" required type="password" placeholder="باسورد (8 حروف على الأقل)" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <select className="adm-field" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as "owner" | "editor" })} aria-label="الصلاحية">
          <option value="editor">{ROLE.editor}</option>
          <option value="owner">{ROLE.owner}</option>
        </select>
        <button disabled={busy} className="adm-btn adm-btn-primary sm:col-span-2"><UserPlus size={17} /> إضافة مشرف</button>
      </form>

      <div className="adm-card adm-card-clip mt-5">
        <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-4">
          <div>
            <h2 className="text-[15px] font-extrabold text-gray-800">حسابات اللوحة</h2>
            <p className="mt-0.5 text-xs text-gray-500">{users.length} حساب</p>
          </div>
        </div>

        <div className="divide-y divide-[color:var(--line)]">
          {users.map((u) => (
            <div key={u.id} className="adm-row flex-wrap">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold" style={{ background: "var(--stone)", color: "var(--forest)" }}>
                {u.name.slice(0, 1)}
              </span>

              <div className="min-w-44 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-gray-800">
                  {u.name}
                  <Badge tone={u.role === "owner" ? "brand" : "neutral"}>{ROLE_SHORT[u.role]}</Badge>
                  {!u.active && <Badge tone="danger">موقوف</Badge>}
                </p>
                <p dir="ltr" className="mt-0.5 truncate text-xs text-gray-500">{u.identifier}</p>
                <p className="mt-0.5 text-xs text-gray-400">آخر دخول: {fmt(u.last_login_at)}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="adm-field adm-field-sm adm-field-role" value={u.role} disabled={busy} aria-label="الصلاحية"
                  onChange={(e) => run(setUserRole(u.id, e.target.value as "owner" | "editor"), "تم تغيير الصلاحية")}
                >
                  <option value="editor">{ROLE.editor}</option>
                  <option value="owner">{ROLE.owner}</option>
                </select>
                <button
                  disabled={busy} className="adm-btn adm-btn-ghost adm-btn-sm"
                  onClick={() => { const n = window.prompt("الاسم الجديد", u.name); if (n && n.trim() && n.trim() !== u.name) run(setUserName(u.id, n), "تم تغيير الاسم"); }}
                >تعديل الاسم</button>
                <button disabled={busy} className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => run(setUserActive(u.id, !u.active), u.active ? "تم الإيقاف" : "تم التفعيل")}>
                  {u.active ? "إيقاف" : "تفعيل"}
                </button>
                <button
                  disabled={busy} className="adm-btn adm-btn-ghost adm-btn-sm"
                  onClick={() => { const p = window.prompt("الباسورد الجديد (8 حروف على الأقل)"); if (p) run(resetUserPassword(u.id, p), "تم تغيير الباسورد"); }}
                >الباسورد</button>
                <button disabled={busy} className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => { if (window.confirm(`حذف ${u.name}؟`)) run(deleteUser(u.id), "تم الحذف"); }}>
                  حذف
                </button>
              </div>
            </div>
          ))}

          {users.length === 0 && <Empty bare icon={Users} text="مفيش مشرفين لسه. ضيف أول واحد من الفورم اللي فوق." />}
        </div>
      </div>
    </div>
  );
}
