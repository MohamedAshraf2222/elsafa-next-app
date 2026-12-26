import { Suspense } from "react";
import { headers } from "next/headers";
import { can, getSession } from "../../lib/admin-auth";
import { adminClient, adminConfigured } from "../../lib/supabase-server";
import { fetchAllRows } from "../../lib/products";
import { norm } from "../../lib/utils";
import { allowedChats, parseCaption, telegramConfigured, tgWebhookInfo } from "../../lib/telegram";
import AdminLogin from "../AdminLogin";
import NoAccess from "../NoAccess";
import Diagnostics, { type LogItem } from "./Diagnostics";
import FixWebhookButton from "./FixWebhookButton";
import TelegramPanel, { type PendingPost } from "./TelegramPanel";

export const metadata = { title: "منشورات تليجرام - لوحة التحكم", robots: { index: false, follow: false } };
export const maxDuration = 60; // الموافقة بتحمّل الصور وترفعها

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="card p-6 max-w-xl mx-auto text-center">
      <h1 className="font-bold text-lg mb-2">{title}</h1>
      <p className="text-gray-600 leading-relaxed">{text}</p>
    </div>
  );
}

type Row = { id: number; chat_id: number; message_id: number; media_group_id: string | null; caption: string | null; channel_title: string | null; posted_at: string };

async function Gate() {
  if (!adminConfigured) return <Notice title="لوحة التحكم مش متفعّلة" text="ضيف متغيرات Supabase و ADMIN_PASSWORD في Vercel وبعدها اعمل Redeploy." />;
  const session = await getSession();
  if (!session) return <AdminLogin />;
  if (!can(session, "owner")) return <NoAccess />;
  if (!telegramConfigured()) return <Notice title="تليجرام مش متفعّل" text="ضيف TELEGRAM_BOT_TOKEN و TELEGRAM_WEBHOOK_SECRET و TELEGRAM_ALLOWED_CHATS (رقم القناة) في الاستضافة، اعمل Redeploy، وبعدين اضغط «صلّح الويب هوك» من نفس الصفحة مرة واحدة." />;

  const sb = adminClient();
  // حالة الويب هوك من تليجرام نفسه + آخر التحديثات اللي وصلت (tg_log)
  const [hookRes, logRes, hdrs] = await Promise.all([
    tgWebhookInfo(),
    sb.from("tg_log").select("id, kind, chat_id, chat_title, message_id, reason, created_at").order("created_at", { ascending: false }).limit(15),
    headers(),
  ]);
  const siteHost = (hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "elsafafactory.com").split(",")[0].trim();
  const { data, error } = await sb.from("tg_posts").select("id, chat_id, message_id, media_group_id, caption, channel_title, posted_at").eq("status", "pending").order("posted_at", { ascending: false }).limit(300);
  if (error) return <Notice title="لازم تشغّل ملف SQL الأول" text={`شغّل supabase-telegram.sql في Supabase (SQL Editor) وبعدها حدّث الصفحة. (${error.message})`} />;

  // الألبوم (كذا صورة في بوست واحد) بيتجمّع في منتج واحد
  const groups = new Map<string, Row[]>();
  for (const r of (data ?? []) as Row[]) {
    const key = `${r.chat_id}:${r.media_group_id ?? r.message_id}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  const products = await fetchAllRows(sb);
  const categories = Array.from(new Set(products.map((p) => p.category))).sort((a, b) => a.localeCompare(b, "ar"));

  const posts: PendingPost[] = Array.from(groups.entries()).map(([key, rows]) => {
    rows.sort((a, b) => a.message_id - b.message_id);
    const caption = rows.find((r) => r.caption?.trim())?.caption ?? "";
    const channel = rows[0].channel_title ?? "";
    // القسم المقترح: اللي بين القوسين في اسم القناة لو موجود (مثلاً «مصنع الصفا (طقم سرير)» ← «طقم سرير»)، وإلا اسم القناة
    const inner = channel.match(/[(（]([^)）]+)[)）]/)?.[1]?.trim();
    const guess = inner || channel.trim();
    const known = categories.find((c) => norm(c) === norm(guess)); // لو نفس اسم قسم موجود بنستخدمه بالظبط
    return { key, ids: rows.map((r) => r.id), channel, date: rows[0].posted_at, caption, ...parseCaption(caption), category: known ?? guess };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <Diagnostics
        hook={hookRes.ok ? (hookRes.result ?? null) : null}
        hookError={hookRes.ok ? undefined : (hookRes.description ?? "تعذر الاتصال بتليجرام")}
        chats={allowedChats()}
        log={(logRes.data ?? []) as LogItem[]}
        logError={logRes.error?.message}
        siteHost={siteHost}
        action={<FixWebhookButton />}
      />
      <TelegramPanel posts={posts} categories={categories} />
    </div>
  );
}

export default function AdminTelegramPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-64 rounded-2xl bg-gray-200 max-w-3xl mx-auto" />}>
      <Gate />
    </Suspense>
  );
}
