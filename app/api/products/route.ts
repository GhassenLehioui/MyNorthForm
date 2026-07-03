// src/app/api/products/route.ts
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
    description: doc.description,
  }));
  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const productData = await request.json();
  const db = await getDb();

  const productDoc = {
    title: productData.title,
    price: productData.price,
    image: productData.image,
    available: true,
    description: productData.description || '',
  };

  const result = await db.collection('products').insertOne(productDoc);

  return NextResponse.json({ ...productDoc, id: result.insertedId.toString() });
}