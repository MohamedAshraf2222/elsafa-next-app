import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token');
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: true });
  }

  const update = await req.json();

  if (update.channel_post) {
    const post = update.channel_post;
    const text = post.text || post.caption || '';
    
    // المسار الصح جوه مجلد public
    const dirPath = path.join(process.cwd(), 'public', 'data');
    const filePath = path.join(dirPath, 'posts.json');

    try {
      // 1. إنشاء المجلد لو مش موجود
      await fs.mkdir(dirPath, { recursive: true });

      // 2. قراءة الملف بطريقة آمنة (لو مش موجود أو فاضي، بنعتبره مصفوفة فاضية)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let posts: any[] = [];
      try {
        const fileData = await fs.readFile(filePath, 'utf8');
        if (fileData.trim() !== '') {
          posts = JSON.parse(fileData);
        }
      } catch (readError) {
        // لو الملف مش موجود، هنبدأ بمصفوفة فاضية عادي
        posts = [];
      }

      // 3. إضافة البوست الجديد
      const newPost = {
        id: post.message_id,
        text: text,
        date: post.date,
        image: post.photo ? post.photo[post.photo.length - 1].file_id : null 
      };

      posts.unshift(newPost); // بنحط الجديد في الأول

      // 4. حفظ الملف
      await fs.writeFile(filePath, JSON.stringify(posts, null, 2), 'utf8');
      
      console.log("✅ Post Saved Successfully in public/data/posts.json!");
    } catch (error) {
      console.error("Error saving post:", error);
    }
  }

  return NextResponse.json({ ok: true });
}