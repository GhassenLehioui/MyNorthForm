import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getDb } from '@/app/lib/mongodb';
import { cookies } from 'next/headers';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/app/lib/auth';

async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return !!secret && verifySessionToken(token, secret);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(Number(searchParams.get('limit') || 12), 1), 48);
  const page = Math.max(Number(searchParams.get('page') || 1), 1);
  const category = searchParams.get('category');
  const filter = category ? { category } : {};
  const db = await getDb();
  const [docs, total] = await Promise.all([
    db.collection('products').find(filter, { projection: { title: 1, titleFr: 1, titleAr: 1, price: 1, image: 1, available: 1, description: 1, descriptionFr: 1, descriptionAr: 1, category: 1, sizes: 1 } }).sort({ _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
    db.collection('products').countDocuments(filter),
  ]);
  return NextResponse.json({
    products: docs.map((doc) => ({ id: doc._id.toString(), ...doc, _id: undefined })),
    page, limit, total, hasMore: page * limit < total,
  }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } });
}

export async function POST(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await request.json().catch(() => null);
  if (!data) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  if (typeof data.title !== 'string' || data.title.trim().length < 2 || !Number.isFinite(Number(data.price)) || Number(data.price) < 0 || typeof data.image !== 'string' || !/^https:\/\//.test(data.image)) {
    return NextResponse.json({ error: 'Invalid product data. A hosted HTTPS image URL is required.' }, { status: 400 });
  }
  const db = await getDb();
  const productDoc = {
    title: data.title.trim(), titleFr: String(data.titleFr || data.title).trim(), titleAr: String(data.titleAr || data.title).trim(),
    price: Number(data.price), image: data.image, available: data.available !== false,
    description: String(data.description || ''), descriptionFr: String(data.descriptionFr || data.description || ''),
    descriptionAr: String(data.descriptionAr || data.description || ''), category: String(data.category || 'casual'),
    sizes: Array.isArray(data.sizes) ? data.sizes.filter((s: unknown) => typeof s === 'string').slice(0, 8) : ['S','M','L','XL','XXL'],
    createdAt: new Date(),
  };
  const result = await db.collection('products').insertOne(productDoc);
  revalidatePath('/');
  return NextResponse.json({ ...productDoc, id: result.insertedId.toString() }, { status: 201 });
}
