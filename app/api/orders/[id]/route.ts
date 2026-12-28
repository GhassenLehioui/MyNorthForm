import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { getDb } from '@/app/lib/mongodb';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/app/lib/auth';

async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return !!secret && verifySessionToken(token, secret);
}
async function getId(params: Promise<{ id: string }>) {
  const { id } = await params;
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}
export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = await getId(params);
  if (!id) return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
  const body = await _request.json().catch(() => ({})) as { action?: string };
  const update = body.action === 'read' ? { isRead: true } : body.action === 'unread' ? { isRead: false } : { status: 'confirmed' };
  const db = await getDb();
  const result = await db.collection('orders').updateOne({ _id: id }, { $set: update });
  if (!result.matchedCount) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = await getId(params);
  if (!id) return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
  const db = await getDb();
  const result = await db.collection('orders').deleteOne({ _id: id });
  if (!result.deletedCount) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}
