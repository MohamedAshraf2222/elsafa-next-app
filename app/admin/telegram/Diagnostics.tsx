import { AlertTriangle, CheckCircle2, Inbox, Link2 } from "lucide-react";
import { formatDate } from "../../lib/utils";
import { Badge, Panel } from "../ui";

// تشخيص استقبال تليجرام: بيعرض حالة الويب هوك زي ما تليجرام شايفها، وآخر التحديثات اللي وصلت
// وليه اتقبلت أو اترفضت. الغرض إن أي وقفة تبان هنا بدل ما تضيع في السكوت.

export type Hook = {
  url?: string;
  pending_update_count?: number;
  last_error_date?: number;
  last_error_message?: string;
  allowed_updates?: string[];
  ip_address?: string;
};

export type LogItem = {
  id: number;
  kind: string;
  chat_id: number | null;
  chat_title: string | null;
  message_id: number | null;
  reason: string;
  created_at: string;
};

const REASON: Record<string, { t: string; tone: "positive" | "warn" | "danger" | "neutral" }> = {
  stored: { t: "وصل واتسجل", tone: "positive" },
  chat_not_allowed: { t: "القناة مش في القائمة المسموحة", tone: "danger" },
  no_image: { t: "من غير صورة", tone: "warn" },
  secret_mismatch: { t: "السر مش مطابق", tone: "danger" },
  from_bot: { t: "مرسل من بوت", tone: "neutral" },
  not_a_post: { t: "تحديث مش منشور", tone: "neutral" },
  insert_failed: { t: "فشل الحفظ في الجدول", tone: "danger" },
  no_allowed_chats: { t: "مفيش قنوات مسموحة متظبطة", tone: "danger" },
  error: { t: "خطأ غير متوقع", tone: "danger" },
};

const KIND: Record<string, string> = {
  channel_post: "بوست في قناة",
  message: "رسالة في جروب",
  rejected: "طلب مرفوض",
  error: "خطأ",
};

const time = (d?: number) => (d ? new Date(d * 1000).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo" }) : "");

export default function Diagnostics({
  hook, hookError, chats, log, logError, siteHost, action,
}: {
  hook: Hook | null;
  hookError?: string;
  chats: string[];
  log: LogItem[];
  logError?: string;
  siteHost: string;
  action?: React.ReactNode;
}) {
  const registered = hook?.url ?? "";
  let hostMismatch = false;
  try {
    if (registered) hostMismatch = new URL(registered).host !== siteHost;
  } catch { hostMismatch = true; }
  const ok = Boolean(registered) && !hostMismatch && !hook?.last_error_message;

  const row = "flex flex-wrap items-baseline justify-between gap-2 border-b border-[color:var(--line)] py-2 last:border-0";
  const key = "text-[12.5px] font-semibold text-gray-500";
  const val = "min-w-0 max-w-full text-[13px] font-bold leading-6 text-gray-800 [overflow-wrap:anywhere]";

  return (
    <Panel className="mb-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[15px] font-extrabold text-gray-800">تشخيص الاستقبال</h2>
          <p className="mt-0.5 text-xs leading-5 text-gray-500">حالة الويب هوك من تليجرام نفسه، وآخر التحديثات اللي وصلت للسيرفر.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
          {action}
          <Badge tone={ok ? "positive" : "danger"}>{ok ? "سليم" : "فيه مشكلة"}</Badge>
        </div>
      </div>
      {hookError ? (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>مش قادر أسأل تليجرام عن حالة الويب هوك: {hookError}</span>
        </div>
      ) : (
        <div className="mb-4">
          <div className={row}>
            <span className={key}>الرابط المسجل عند تليجرام</span>
            <span className={val}>{registered || "مفيش ويب هوك مسجل"}</span>
          </div>
          <div className={row}>
            <span className={key}>المفروض يكون</span>
            <span className={val} dir="ltr">{`https://${siteHost}/api/telegram`}</span>
          </div>
          <div className={row}>
            <span className={key}>تحديثات مستنية عند تليجرام</span>
            <span className={val}>{hook?.pending_update_count ?? 0}</span>
          </div>
          <div className={row}>
            <span className={key}>آخر خطأ من تليجرام</span>
            <span className={val}>
              {hook?.last_error_message ? `${hook.last_error_message} — ${time(hook.last_error_date)}` : "مفيش"}
            </span>
          </div>
          <div className={row}>
            <span className={key}>أنواع التحديثات المطلوبة</span>
            <span className={val}>{hook?.allowed_updates?.length ? hook.allowed_updates.join(", ") : "كل الأنواع"}</span>
          </div>
          <div className={row}>
            <span className={key}>القنوات/الجروبات المسموحة</span>
            <span className={val} dir="ltr">{chats.length ? chats.join(", ") : "مفيش — كل حاجة هتترفض"}</span>
          </div>

          {hostMismatch && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">
              <Link2 size={18} className="mt-0.5 shrink-0" />
              <span>الويب هوك مسجل على دومين تاني غير الموقع الحالي، فالتحديثات بتروح مكان غلط. اضغط «صلّح الويب هوك» فوق.</span>
            </div>
          )}
          {!registered && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[13px] font-semibold text-amber-800">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <span>مفيش ويب هوك مسجل خالص، يعني تليجرام مش بيبعت حاجة للسيرفر. اضغط «صلّح الويب هوك» فوق.</span>
            </div>
          )}
          {ok && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-[13px] font-semibold text-emerald-700">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <span>الويب هوك مسجل على الموقع ده ومفيش أخطاء من تليجرام.</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-2">
        <h3 className="mb-2 text-[13px] font-extrabold text-gray-700">آخر التحديثات الواصلة</h3>
        {logError ? (
          <p className="text-[13px] font-semibold text-red-700">
            جدول السجل مش موجود. شغّل ملف supabase-telegram-log.sql في Supabase مرة واحدة. ({logError})
          </p>
        ) : log.length === 0 ? (
          <div className="flex items-center gap-2 text-[13px] font-semibold text-gray-500">
            <Inbox size={18} /> مفيش تحديثات متسجلة لسه.
          </div>
        ) : (
          <div className="divide-y divide-[color:var(--line)]">
            {log.map((r) => {
              const s = REASON[r.reason] ?? { t: r.reason, tone: "neutral" as const };
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                  <div className="min-w-0 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span className="text-[12px] tabular-nums text-gray-500">{formatDate(r.created_at)}</span>
                    <span className="text-[12px] text-gray-500">{KIND[r.kind] ?? r.kind}</span>
                    <span className="min-w-0 text-[13px] font-semibold text-gray-800 [overflow-wrap:anywhere]">
                      {r.chat_title || (r.chat_id ? String(r.chat_id) : "—")}
                    </span>
                  </div>
                  <Badge tone={s.tone}>{s.t}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Panel>
  );
}
