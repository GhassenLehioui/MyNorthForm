// src/middleware.ts
// يحمي عمليات الإدارة الحساسة (قراءة بيانات العملاء، حذف، إضافة) بجلسة موقّعة
// العمليات العامة (زي شراء منتج أو عرض منتج) تفضل مفتوحة بدون تسجيل دخول

import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/app/lib/auth';

function requiresAuth(pathname: string, method: string): boolean {
  // إضافة منتج جديد
  if (pathname === '/api/products' && method === 'POST') return true;

  // حذف منتج: /api/products/<id>
  if (/^\/api\/products\/[^/]+$/.test(pathname) && method === 'DELETE') return true;

  // عرض كل الطلبيات (فيها بيانات عملاء حساسة)
  if (pathname === '/api/orders' && method === 'GET') return true;

  // تأكيد أو حذف طلبية: /api/orders/<id>
  if (/^\/api\/orders\/[^/]+$/.test(pathname) && (method === 'PATCH' || method === 'DELETE')) return true;

  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  if (!requiresAuth(pathname, method)) {
    return NextResponse.next();
  }

  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const valid = sessionSecret ? await verifySessionToken(token, sessionSecret) : false;

  if (!valid) {
    return NextResponse.json({ error: 'غير مصرح لك بهذه العملية.' }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/orders/:path*', '/api/products/:path*'],
};