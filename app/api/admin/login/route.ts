import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isRateLimited } from '@/app/lib/rate-limit';
import { createSessionToken, verifySessionToken, SESSION_COOKIE_NAME, SESSION_MAX_AGE } from '@/app/lib/auth';

// تسجيل الدخول: التحقق من كلمة المرور وإصدار جلسة موقّعة
export async function POST(request: Request) {
  if (await isRateLimited(request, 'login', 5, 900)) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const password = body?.password;

  const adminPassword = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (!adminPassword || !sessionSecret) {
    return NextResponse.json(
      { error: 'الإعدادات الإدارية غير مكتملة على السيرفر. تواصلي مع المطور.' },
      { status: 500 }
    );
  }

  if (password !== adminPassword) {
    return NextResponse.json(
      { error: 'كلمة المرور غير مطابقة للسجلات الإدارية الخاصة بخمار ملاك.' },
      { status: 401 }
    );
  }

  const token = await createSessionToken(sessionSecret);
  const response = NextResponse.json({ success: true });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });

  return response;
}

// التحقق من وجود جلسة سارية (يُستخدم عند تحميل صفحة الإدارة)
export async function GET() {
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const loggedIn = sessionSecret ? await verifySessionToken(token, sessionSecret) : false;
  return NextResponse.json({ loggedIn });
}

// تسجيل الخروج
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', { path: '/', maxAge: 0 });
  return response;
}
