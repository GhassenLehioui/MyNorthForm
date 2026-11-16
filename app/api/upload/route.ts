import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createHash } from 'crypto';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!secret || !await verifySessionToken(token, secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: 'Image storage is not configured. Add Cloudinary environment variables.' }, { status: 503 });
  }
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Choose an image smaller than 5 MB.' }, { status: 400 });
  }
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signatureBase = `folder=northform/products&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash('sha1').update(signatureBase).digest('hex');
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', apiKey);
  body.append('timestamp', timestamp);
  body.append('folder', 'northform/products');
  body.append('signature', signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body });
  const result = await response.json();
  if (!response.ok || !result.secure_url) {
    console.error('Cloudinary upload failed', result);
    return NextResponse.json({ error: 'Image upload failed.' }, { status: 502 });
  }
  return NextResponse.json({ url: result.secure_url });
}
