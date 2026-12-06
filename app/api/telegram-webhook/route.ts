// app/api/telegram-webhook/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  // التحقق من السر (أمان مهم جداً)
  const secret = req.headers.get('x-telegram-bot-api-secret-token');
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    console.warn('Webhook secret mismatch');
    return NextResponse.json({ ok: true }); // نعيد 200 لإيقاف إعادة المحاولة
  }

  const update = await req.json();

  // التحقق مما إذا كان التحديث عبارة عن منشور جديد في قناة (channel_post)
  if (update.channel_post) {
    const post = update.channel_post;
    const messageId = post.message_id;
    const text = post.text || post.caption || '';
    // يمكنك هنا حفظ النص في قاعدة البيانات (مثل Supabase أو Vercel KV)
    console.log('New post received:', text);
    // await saveToDatabase({ messageId, text, ... });
  }

  // إرجاع رد إيجابي لتيليجرام
  return NextResponse.json({ ok: true });
}