import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getDb } from '@/app/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/app/lib/auth';

async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return !!secret && verifySessionToken(token, secret);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });
  const db = await getDb();
  const doc = await db.collection('products').findOne({ _id: new ObjectId(id) });
  if (!doc) return NextResponse.json(null, { status: 404 });
  return NextResponse.json({ id: doc._id.toString(), title: doc.title, titleFr: doc.titleFr, titleAr: doc.titleAr, price: doc.price, category: doc.category, image: doc.image, available: doc.available, description: doc.description, descriptionFr: doc.descriptionFr, descriptionAr: doc.descriptionAr, sizes: doc.sizes || [] }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });

  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const titleFr = typeof data.titleFr === 'string' ? data.titleFr.trim() : typeof data.title === 'string' ? data.title.trim() : '';
  const titleAr = typeof data.titleAr === 'string' ? data.titleAr.trim() : '';
  const image = typeof data.image === 'string' ? data.image.trim() : '';
  const price = Number(data.price);
  if (titleFr.length < 2 || titleAr.length < 2 || !Number.isFinite(price) || price < 0 || !/^https:\/\//.test(image)) {
    return NextResponse.json({ error: 'Provide valid bilingual names, a non-negative price and a hosted HTTPS image URL.' }, { status: 400 });
  }

  const descriptionFr = typeof data.descriptionFr === 'string' ? data.descriptionFr.trim() : '';
  const descriptionAr = typeof data.descriptionAr === 'string' ? data.descriptionAr.trim() : '';
  const db = await getDb();
  const result = await db.collection('products').updateOne(
    { _id: new ObjectId(id) },
    { $set: {
      title: titleFr, titleFr, titleAr, price, image,
      description: descriptionFr, descriptionFr, descriptionAr,
      ...(typeof data.category === 'string' && { category: data.category }),
      ...(typeof data.available === 'boolean' && { available: data.available }),
      ...(Array.isArray(data.sizes) && { sizes: data.sizes.filter((s: unknown) => typeof s === 'string').slice(0, 8) }),
    } },
  );
  if (!result.matchedCount) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  revalidatePath('/');
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });
  const db = await getDb();
  await db.collection('products').deleteOne({ _id: new ObjectId(id) });
  revalidatePath('/');
  return NextResponse.json({ success: true });
}
