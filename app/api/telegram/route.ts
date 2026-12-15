// Webhook تليجرام: كل بوست جديد في القنوات (والبوت أدمن فيها) بييجي هنا ويتسجل "في انتظار الموافقة".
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
  media_group_id?: string;
  caption?: string;
  photo?: Photo[];
  document?: { file_id: string; mime_type?: string };
};

const fileIdOf = (p: Post) => p.photo?.length ? p.photo[p.photo.length - 1].file_id : p.document?.mime_type?.startsWith("image/") ? p.document.file_id : null;

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new NextResponse("Forbidden", { status: 403 });
  if (!serviceConfigured) return NextResponse.json({ ok: true });

  // من غير قائمة قنوات مسموحة بنرفض كل حاجة: محدش يضيف البوت لقناته ويبعت منتجات للمراجعة.
  // (الرقم بيظهر في /admin/telegram لو المنشورات مش واصلة، أو في جدول tg_posts عمود chat_id)
  const allowed = allowedChats();
  if (!allowed.length) {
    console.error("TELEGRAM_ALLOWED_CHATS مش متظبط: الويب هوك بيرفض كل المنشورات. ضيف رقم القناة في Vercel.");
    return NextResponse.json({ ok: true });
  }

  try {
    const update = await req.json();
    const sb = adminClient();
    const okChat = (p: Post) => allowed.includes(String(p.chat.id));

    const post: Post | undefined = update.channel_post;
    if (post && okChat(post)) {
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
        if (error) console.error("tg insert failed", error.message);
        else if (isNewPost && process.env.TELEGRAM_NOTIFY_CHAT_ID) {
          const origin = req.nextUrl.origin;
          await tgCall("sendMessage", {
            chat_id: process.env.TELEGRAM_NOTIFY_CHAT_ID,
            text: `منتج جديد مستني موافقتك من قناة «${post.chat.title ?? ""}»\n${origin}/admin/telegram`,
          });
        }
      }
    }

    // لو عدّلت النص تحت الصورة في تليجرام، التعديل بيوصل للمنشور المعلّق
    const edited: Post | undefined = update.edited_channel_post;
    if (edited && okChat(edited) && edited.caption !== undefined) {
      await sb.from("tg_posts").update({ caption: edited.caption }).eq("chat_id", edited.chat.id).eq("message_id", edited.message_id).eq("status", "pending");
    }
  } catch (e) {
    console.error("telegram webhook error", e);
  }
  return NextResponse.json({ ok: true }); // دايماً 200 عشان تليجرام ميعيدش الإرسال
}
