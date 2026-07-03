import { NextResponse } from 'next/server';
import { getDb } from '@/app/lib/mongodb';
import { ObjectId } from 'mongodb';

// تأكيد الطلب
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  await db.collection('orders').updateOne(
    { _id: new ObjectId(id) },
    { $set: { status: 'confirmed' } }
  );
  return NextResponse.json({ success: true });
}

// حذف الطلب نهائياً
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  await db.collection('orders').deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}