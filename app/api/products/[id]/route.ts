// src/app/api/products/[id]/route.ts
import { NextResponse } from 'next/server';
import { getDb } from '@/app/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const doc = await db.collection('products').findOne({ _id: new ObjectId(id) });
  if (!doc) return NextResponse.json(null, { status: 404 });
  return NextResponse.json({
    id: doc._id.toString(),
    title: doc.title,
    price: doc.price,
    image: doc.image,
    available: doc.available,
    description: doc.description,
  });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  await db.collection('products').deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}