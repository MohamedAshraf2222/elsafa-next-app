import { AlertTriangle, AtSign, CheckCircle2, Radio, UserCog } from "lucide-react";
import { Badge, Panel } from "../ui";
import type { TgChat, TgMember, TgMe } from "../../lib/telegram";

// «القناة والبوت»: بيجاوب على السؤال اللي بيفضل معلّق لما المنشورات متوصلش —
// هل الرقم اللي في الإعدادات هو القناة الصح؟ وهل البوت أدمن فيها فعلاً؟

type Res<T> = { ok: boolean; result?: T; description?: string };
export type ChatProbe = { id: string; chat: Res<TgChat>; member: Res<TgMember> | null };

const STATUS: Record<string, { t: string; tone: "positive" | "danger" | "warn" | "neutral" }> = {
  creator: { t: "مالك القناة", tone: "positive" },
  administrator: { t: "أدمن", tone: "positive" },
  member: { t: "عضو بس — مش هيستقبل بوستات", tone: "danger" },
  restricted: { t: "مقيّد", tone: "danger" },
  left: { t: "مش في القناة", tone: "danger" },
  kicked: { t: "متشال من القناة", tone: "danger" },
};

const row = "flex flex-wrap items-baseline justify-between gap-2 border-b border-[color:var(--line)] py-2 last:border-0";
const key = "text-[12.5px] font-semibold text-gray-500";
const val = "min-w-0 max-w-full text-[13px] font-bold leading-6 text-gray-800 [overflow-wrap:anywhere]";

function Err({ text }: { text: string }) {
  return <span className="text-[12.5px] font-semibold text-red-700">{text}</span>;
}

export default function ChannelCard({ bot, chats }: { bot: Res<TgMe>; chats: ChatProbe[] }) {
  return (
    <Panel
      title="القناة والبوت"
      sub="الرقم اللي في الإعدادات، اسم القناة الحقيقي، وهل البوت أدمن فيها."
      className="mb-4"
    >
      <div className={row}>
        <span className={key}>البوت</span>
        <span className={val}>
          {bot.ok && bot.result
            ? <span className="inline-flex flex-wrap items-center gap-2"><UserCog size={15} />@{bot.result.username ?? "—"} <span className="text-[11.5px] font-semibold text-gray-400" dir="ltr">id {bot.result.id}</span></span>
            : <Err text={bot.description ?? "تعذر قراءة بيانات البوت"} />}
        </span>
      </div>

      {chats.length === 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>مفيش أي قناة في TELEGRAM_ALLOWED_CHATS، فكل المنشورات بتترفض.</span>
        </div>
      )}

      {chats.map((c) => {
        const chat = c.chat.result;
        const status = c.member?.result?.status;
        const s = status ? STATUS[status] : null;
        const isAdmin = status === "administrator" || status === "creator";
        return (
          <div key={c.id} className="border-b border-[color:var(--line)] py-2 last:border-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className={key}>الرقم في الإعدادات</span>
              <span className={val} dir="ltr">{c.id}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <span className={key}>القناة</span>
              <span className={val}>
                {c.chat.ok && chat
                  ? <span className="inline-flex flex-wrap items-center gap-2"><Radio size={15} />{chat.title ?? "بدون عنوان"}{chat.username ? <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-gray-500" dir="ltr"><AtSign size={13} />{chat.username}</span> : null}</span>
                  : <Err text={c.chat.description ?? "تعذر قراءة بيانات القناة"} />}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <span className={key}>البوت أدمن</span>
              <span className={val}>
                {c.member && !c.member.ok ? (
                  <Err text={c.member.description ?? "تعذر قراءة عضوية البوت"} />
                ) : s ? (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {isAdmin ? <CheckCircle2 size={15} className="text-emerald-600" /> : <AlertTriangle size={15} className="text-red-600" />}
                    {isAdmin ? "أيوه" : "لأ"}
                    <Badge tone={s.tone}>{s.t}</Badge>
                    <span className="text-[11.5px] font-semibold text-gray-400" dir="ltr">{status}</span>
                  </span>
                ) : (
                  <Err text="مفيش رد من تليجرام على العضوية" />
                )}
              </span>
            </div>

            {status && !isAdmin && (
              <div className="mt-2 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>البوت مش أدمن في القناة دي، فتليجرام مش هيبعت أي بوست. ضيفه أدمن (Post messages) وبعدها جرّب تنزل بوست تاني.</span>
              </div>
            )}
            {chat?.username && (
              <p className="mt-1 text-[11.5px] font-semibold text-gray-400" dir="ltr">t.me/{chat.username}</p>
            )}
          </div>
        );
      })}
    </Panel>
  );
}
