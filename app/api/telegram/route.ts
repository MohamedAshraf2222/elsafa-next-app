// Webhook تليجرام: كل بوست جديد في القنوات (والبوت أدمن فيها) بييجي هنا ويتسجل "في انتظار الموافقة".
// بيقبل كمان رسايل الجروبات المسموحة، ومسجّل كل تحديث وصل وليه اتقبل أو اترفض في جدول tg_log،
// عشان لو حاجة وقفت تبان في /admin/telegram بدل ما تضيع في السكوت.
import { NextRequest, NextResponse } from "next/server";
import { adminClient, serviceConfigured } from "../../lib/supabase-server";
import { allowedChats, tgCall } from "../../lib/telegram";

// export const runtime = "nodejs";
// export const dynamic = "force-dynamic";

type Photo = { file_id: string; width?: number; height?: number };
type Post = {
  message_id: number;
  date: number;
  chat: { id: number; title?: string };
  from?: { is_bot?: boolean; username?: string };
  media_group_id?: string;
  caption?: string;
  photo?: Photo[];
  document?: { file_id: string; mime_type?: string };
};

const fileIdOf = (p: Post) => p.photo?.length ? p.photo[p.photo.length - 1].file_id : p.document?.mime_type?.startsWith("image/") ? p.document.file_id : null;

type LogRow = {
  update_id: number | null;
  kind: string;
  chat_id: number | null;
  chat_title: string | null;
  message_id: number | null;
  reason: string;
};

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const sb = serviceConfigured ? adminClient() : null;

  // كل تحديث بيتسجل في tg_log. لو الجدول لسه مش متعمل، بنكمل عادي من غير ما نعطّل الويب هوك.
  const logUpdate = async (row: LogRow) => {
    if (!sb) return;
    try { await sb.from("tg_log").insert(row); } catch { /* الجدول مش متعمل */ }
  };

  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    // لو السر اتغيّر في الاستضافة من غير ما نعمل setWebhook تاني، كل التحديثات بتترفض هنا
    await logUpdate({ update_id: null, kind: "rejected", chat_id: null, chat_title: null, message_id: null, reason: "secret_mismatch" });
    return new NextResponse("Forbidden", { status: 403 });
  }
  if (!sb) return NextResponse.json({ ok: true });

  // من غير قائمة قنوات مسموحة بنرفض كل حاجة: محدش يضيف البوت لقناته ويبعت منتجات للمراجعة.
  const allowed = allowedChats();
  if (!allowed.length) {
    console.error("TELEGRAM_ALLOWED_CHATS مش متظبط: الويب هوك بيرفض كل المنشورات. ضيف رقم القناة في Vercel.");
    await logUpdate({ update_id: null, kind: "rejected", chat_id: null, chat_title: null, message_id: null, reason: "no_allowed_chats" });
    return NextResponse.json({ ok: true });
  }

  try {
    const update = await req.json();
    // القناة بتبعت channel_post، والجروب بيبعت message. الاتنين بناخدهم.
    const post: Post | undefined = update.channel_post ?? update.message;
    const kind: string = update.channel_post ? "channel_post" : update.message ? "message" : (Object.keys(update).find((k) => k !== "update_id") ?? "unknown");
    const base: Omit<LogRow, "reason"> = {
      update_id: typeof update.update_id === "number" ? update.update_id : null,
      kind,
      chat_id: post?.chat?.id ?? null,
      chat_title: post?.chat?.title ?? null,
      message_id: post?.message_id ?? null,
    };

    if (!post) {
      await logUpdate({ ...base, reason: "not_a_post" });
      return NextResponse.json({ ok: true });
    }
    if (post.from?.is_bot) {
      await logUpdate({ ...base, reason: "from_bot" });
      return NextResponse.json({ ok: true });
    }
    if (!allowed.includes(String(post.chat.id))) {
      // الرقم ده هو اللي لازم يتضاف في TELEGRAM_ALLOWED_CHATS
      await logUpdate({ ...base, reason: "chat_not_allowed" });
      return NextResponse.json({ ok: true });
    }

    const file_id = fileIdOf(post);
    if (file_id) {
      // هل البوست ألبوم وصوره الأولى وصلت قبل كده؟ (عشان التنبيه يتبعت مرة واحدة)
      let isNewPost = true;
      if (post.media_group_id) {
        const { data } = await sb.from("tg_posts").select("id").eq("chat_id", post.chat.id).eq("media_group_id", post.media_group_id).limit(1);
        isNewPost = !data?.length;
      }
      const { error } = await sb.from("tg_posts").upsert(
        {
          chat_id: post.chat.id,
          message_id: post.message_id,
          media_group_id: post.media_group_id ?? null,
          file_id,
          caption: post.caption ?? null,
          channel_title: post.chat.title ?? null,
          posted_at: new Date(post.date * 1000).toISOString(),
        },
        { onConflict: "chat_id,message_id", ignoreDuplicates: true }
      );
      if (error) {
        console.error("tg insert failed", error.message);
        await logUpdate({ ...base, reason: "insert_failed" });
      } else {
        await logUpdate({ ...base, reason: "stored" });
        if (isNewPost && process.env.TELEGRAM_NOTIFY_CHAT_ID) {
          const origin = req.nextUrl.origin;
          await tgCall("sendMessage", {
            chat_id: process.env.TELEGRAM_NOTIFY_CHAT_ID,
            text: `منتج جديد مستني موافقتك من قناة «${post.chat.title ?? ""}»\n${origin}/admin/telegram`,
          });
        }
      }
    } else {
      // بوست من غير صورة مش هينفع يبقى منتج
      await logUpdate({ ...base, reason: "no_image" });
    }

    // لو عدّلت النص تحت الصورة في تليجرام، التعديل بيوصل للمنشور المعلّق
    const edited: Post | undefined = update.edited_channel_post ?? update.edited_message;
    if (edited && allowed.includes(String(edited.chat.id)) && edited.caption !== undefined) {
      await sb.from("tg_posts").update({ caption: edited.caption }).eq("chat_id", edited.chat.id).eq("message_id", edited.message_id).eq("status", "pending");
    }
  } catch (e) {
    console.error("telegram webhook error", e);
    await logUpdate({ update_id: null, kind: "error", chat_id: null, chat_title: null, message_id: null, reason: "error" });
  }
  return NextResponse.json({ ok: true }); // دايماً 200 عشان تليجرام ميعيدش الإرسال
}
