import Link from "next/link";
import { History, RotateCcw } from "lucide-react";
import { can, getSession } from "../_auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import { PageHeader } from "../ui";
import { ACTION_LABEL, ENTITY_LABEL, FIELD_LABEL, cairoDayStart, diffFields, fmtValue } from "../../lib/audit";

export const metadata = { title: "سجل التغييرات - لوحة التحكم", robots: { index: false, follow: false } };

type AuditRow = {
  id: number;
  at: string;
  actor_uid: string | null;
  actor_name: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  summary: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

const ROLE_LABEL: Record<string, string> = { owner: "مالك", editor: "محرر" };
const fmtTime = (d: string) => new Date(d).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

function Lines({ lines }: { lines: { id: number; desc?: string; from: number; to: number }[] }) {
  if (!lines.length) return null;
  return (
    <ul className="mt-1.5 flex flex-wrap gap-1.5">
      {lines.slice(0, 8).map((l) => (
        <li key={l.id} className="rounded bg-gray-50 px-2 py-1 text-[11.5px] text-gray-600">
          #{l.id} {l.desc ?? ""} · {Number(l.from).toLocaleString("en-US")} ← {Number(l.to).toLocaleString("en-US")}
        </li>
      ))}
      {lines.length > 8 && <li className="px-1 py-1 text-[11.5px] text-gray-500">و {lines.length - 8} منتج كمان</li>}
    </ul>
  );
}

// الإضافة والمسح مالهمش "قبل/بعد": بنكتب القيم مرة واحدة (بقى / كان). التعديل بس هو اللي بياخد سهم.
function Plain({ obj, prefix }: { obj: Record<string, unknown>; prefix: string }) {
  const entries = Object.entries(obj).filter(([k, v]) => k !== "lines" && v !== null && v !== undefined && v !== "");
  if (!entries.length) return null;
  return (
    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12.5px]">
      <span className="font-semibold text-gray-600">{prefix}</span>
      {entries.map(([k, v]) => (
        <span key={k} className="rounded bg-gray-50 px-1.5 py-0.5 text-gray-700">
          {FIELD_LABEL[k] ?? k}: {fmtValue(k, v)}
        </span>
      ))}
    </p>
  );
}

function Changes({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  const hasBefore = !!before && Object.keys(before).length > 0;
  const hasAfter = !!after && Object.keys(after).length > 0;
  const rawLines = after && Array.isArray(after.lines) ? (after.lines as { id: number; desc?: string; from: number; to: number }[]) : [];
  if (hasBefore && !hasAfter) {
    return (<div><Plain obj={before as Record<string, unknown>} prefix="كان:" /><Lines lines={rawLines} /></div>);
  }
  if (!hasBefore && hasAfter) {
    return (<div><Plain obj={after as Record<string, unknown>} prefix="بقى:" /><Lines lines={rawLines} /></div>);
  }
  const { changes, more } = diffFields(before, after);
  if (!changes.length && !rawLines.length) return null;
  return (
    <div className="mt-2">
      <ul className="space-y-1">
        {changes.map((c) => (
          <li key={c.key} className="flex flex-wrap items-baseline gap-1.5 text-[12.5px]">
            <span className="font-semibold text-gray-600">{c.label}:</span>
            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">{c.from}</span>
            <span className="text-gray-400">←</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-800">{c.to}</span>
          </li>
        ))}
        {more > 0 && <li className="text-[11.5px] text-gray-500">و {more} حقل كمان</li>}
      </ul>
      <Lines lines={rawLines} />
    </div>
  );
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ actor?: string; entity?: string; from?: string; to?: string }> }) {
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!adminConfigured) return <p className="adm-card p-6 text-center">Supabase مش متضبط.</p>;

  const sp = await searchParams;
  const actor = String(sp.actor ?? "");
  const entity = String(sp.entity ?? "");
  const from = String(sp.from ?? "");
  const to = String(sp.to ?? "");
  const sb = adminClient();

  let q = sb.from("admin_audit").select("*", { count: "exact" }).order("at", { ascending: false }).limit(200);
  if (actor) q = q.eq("actor_uid", actor);
  if (entity) q = q.eq("entity", entity);
  const fromIso = from ? cairoDayStart(from) : null;
  const toIso = to ? cairoDayStart(to) : null;
  if (fromIso) q = q.gte("at", fromIso);
  if (toIso) q = q.lt("at", new Date(new Date(toIso).getTime() + 864e5).toISOString());

  const [main, actorsRes] = await Promise.all([
    q,
    sb.from("admin_audit").select("actor_uid, actor_name, at").order("at", { ascending: false }).limit(1000),
  ]);

  if (main.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="سجل التغييرات" sub="مين عمل إيه وإمتى" />
        <p className="adm-card p-6 text-center text-red-700">
          {main.error.message}. شغّل ملف supabase-audit.sql في Supabase الأول.
        </p>
      </div>
    );
  }

  const rows = (main.data ?? []) as AuditRow[];
  const count = main.count ?? rows.length;
  const actors = Array.from(
    new Map((actorsRes.data ?? []).map((a) => [String(a.actor_uid ?? ""), String(a.actor_name ?? "—")])).entries()
  ).filter(([uid]) => uid);

  const field = "rounded-[10px] border border-[color:var(--line)] bg-white px-3 py-2 text-[13px] text-gray-700";
  const filtered = !!(actor || entity || from || to);

  return (
    <div className="space-y-4">
      <PageHeader title="سجل التغييرات" sub="كل تعديل في لوحة التحكم: مين عمله، إمتى، وقبل/بعد" />

      <form className="adm-card flex flex-wrap items-end gap-2 p-4" method="get">
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-gray-500">
          مين
          <select name="actor" defaultValue={actor} className={field}>
            <option value="">الكل</option>
            {actors.map(([uid, name]) => <option key={uid} value={uid}>{name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-gray-500">
          إيه
          <select name="entity" defaultValue={entity} className={field}>
            <option value="">الكل</option>
            {Object.entries(ENTITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-gray-500">
          من تاريخ
          <input type="date" name="from" defaultValue={from} className={field} dir="ltr" />
        </label>
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-gray-500">
          لتاريخ
          <input type="date" name="to" defaultValue={to} className={field} dir="ltr" />
        </label>
        <button className="adm-btn adm-btn-sm" type="submit"><History size={15} /> اعرض</button>
        {filtered && <Link href="/admin/audit" className="adm-btn adm-btn-ghost adm-btn-sm"><RotateCcw size={15} /> الكل</Link>}
        <span className="mr-auto text-[12px] text-gray-500">{count} عملية{filtered ? " مطابقة" : ""}</span>
      </form>

      <div className="adm-card">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-gray-500">
            {filtered ? "مفيش عمليات مطابقة للفلتر ده." : "مفيش عمليات متسجلة لسه. أي تعديل من هنا ورايح هيتسجل تلقائي."}
          </p>
        ) : (
          <ul className="divide-y divide-[color:var(--line)]">
            {rows.map((r) => (
              <li key={r.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[13px] font-bold text-gray-800">{r.actor_name ?? "—"}</span>
                  {r.actor_role && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">{ROLE_LABEL[r.actor_role] ?? r.actor_role}</span>}
                  <span className="text-[13px] text-gray-700">{ACTION_LABEL[r.action] ?? r.action}</span>
                  <span className="text-[12.5px] text-gray-500">
                    {ENTITY_LABEL[r.entity] ?? r.entity}{r.entity_id ? " #" + r.entity_id : ""}
                  </span>
                  <span className="mr-auto text-[12px] tabular-nums text-gray-500">{fmtTime(r.at)}</span>
                </div>
                {r.summary && <p className="mt-1 text-[12.5px] text-gray-600">{r.summary}</p>}
                <Changes before={r.before} after={r.after} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {rows.length === 200 && <p className="text-center text-[12px] text-gray-500">معروض آخر 200 عملية. ضيّق بالتاريخ أو بالفاعل عشان تشوف أقدم.</p>}
    </div>
  );
}
