import { NextResponse } from 'next/server';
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
  return NextResponse.json({ id: doc._id.toString(), title: doc.title, titleFr: doc.titleFr, titleAr: doc.titleAr, price: doc.price, image: doc.image, available: doc.available, description: doc.description, descriptionFr: doc.descriptionFr, descriptionAr: doc.descriptionAr, sizes: doc.sizes || [] }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });
  const db = await getDb();
  await db.collection('products').deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}
