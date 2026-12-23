import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { getDb } from '@/app/lib/mongodb';
import { isRateLimited } from '@/app/lib/rate-limit';
import { normalizeTunisianPhone } from '@/app/lib/phone';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/app/lib/auth';

async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return !!secret && verifySessionToken(token, secret);
}

export async function GET(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(Number(searchParams.get('limit') || 50), 1), 100);
  const page = Math.max(Number(searchParams.get('page') || 1), 1);
  const db = await getDb();
  const [docs, total] = await Promise.all([
    db.collection('orders').find().sort({ _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
    db.collection('orders').countDocuments(),
  ]);
  const orders = docs.map(doc => ({
    id: doc._id.toString(), productId: doc.productId, productTitle: doc.productTitle,
    quantity: doc.quantity || 1, size: doc.size || '', productPrice: doc.productPrice, customerName: doc.customerName, customerPhone: doc.customerPhone,
    customerCountry: doc.customerCountry, customerCity: doc.customerCity,
    status: doc.status || 'pending', createdAt: doc.createdAt,
  }));
  return NextResponse.json({ orders, page, limit, total });
}

export async function POST(request: Request) {
  if (await isRateLimited(request, 'order', 5, 600)) return NextResponse.json({ error: 'Too many orders. Please try again later.' }, { status: 429 });
  let data: Record<string, unknown>;
  try { data = await request.json(); if (!data) throw new Error(); } catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }
  const customerPhone = typeof data.customerPhone === 'string' ? normalizeTunisianPhone(data.customerPhone) : null;
  const customerName = typeof data.customerName === 'string' ? data.customerName.trim().slice(0, 100) : '';
  const customerCity = typeof data.customerCity === 'string' ? data.customerCity.trim().slice(0, 100) : '';
  const quantity = Number(data.quantity);
  if (!customerPhone) return NextResponse.json({ error: 'Enter a valid Tunisian phone number.' }, { status: 400 });
  if (customerName.length < 2 || customerCity.length < 2 || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return NextResponse.json({ error: 'Please check your name, city and quantity (1–10).' }, { status: 400 });
  }
  if (typeof data.productId !== 'string' || !ObjectId.isValid(data.productId)) return NextResponse.json({ error: 'Invalid product.' }, { status: 400 });

  const db = await getDb();
  const product = await db.collection('products').findOne({ _id: new ObjectId(data.productId), available: { $ne: false } }, { projection: { title: 1, titleFr: 1, price: 1, sizes: 1 } });
  if (!product) return NextResponse.json({ error: 'This product is unavailable.' }, { status: 404 });
  const requestedSize = typeof data.size === 'string' ? data.size : '';
  if (Array.isArray(product.sizes) && product.sizes.length && !product.sizes.includes(requestedSize)) return NextResponse.json({ error: 'Selected size is unavailable.' }, { status: 400 });

  const orderDoc = {
    productId: product._id.toString(), productTitle: product.titleFr || product.title,
    productPrice: Number(product.price), quantity, size: requestedSize,
    customerName, customerPhone, customerCountry: 'Tunisia', customerCity,
    ...(typeof data.requestId === 'string' && { requestId: data.requestId.slice(0, 64) }),
    status: 'pending', createdAt: new Date().toISOString(),
  };
  const orders = db.collection('orders');
  // A resent or double-clicked form carries the same requestId and must not create a second order.
  await orders.createIndex({ requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } });
  try {
    const result = await orders.insertOne(orderDoc);
    return NextResponse.json({ success: true, orderId: result.insertedId.toString() }, { status: 201 });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    const existing = await orders.findOne({ requestId: orderDoc.requestId });
    return NextResponse.json({ success: true, orderId: existing?._id.toString() });
  }
}
