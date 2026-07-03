import { NextResponse } from 'next/server';
import { getDb } from '@/app/lib/mongodb';

export async function GET() {
  const db = await getDb();
  const docs = await db.collection('products').find().sort({ _id: -1 }).toArray();
  const products = docs.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    price: doc.price,
    image: doc.image,
    available: doc.available,
    stock: doc.stock,
    description: doc.description,
  }));
  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const body = await request.json();
  const db = await getDb();
  const result = await db.collection('products').insertOne(body);
  return NextResponse.json({ ...body, id: result.insertedId.toString() });
}