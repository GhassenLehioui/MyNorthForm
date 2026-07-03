// src/app/data.ts
// ⚠️ هذا الملف يُستعمل فقط من Server Components (زي app/page.tsx)
// لا تستورديه أبداً في ملف فيه 'use client'
import { getDb } from './lib/mongodb';

export interface Product {
  id: string;
  title: string;
  price: number;
  image: string;
  available: boolean;
  description?: string;
}

export interface Order {
  id: string;
  productId: string;
  productTitle: string;
  quantity: number; // الكمية المطلوبة (تُحدَّد من العميل وقت الشراء)
  customerName: string;
  customerPhone: string;
  customerCountry: string;
  customerCity: string;
  status: 'pending' | 'confirmed'; // حالة الطلب: قيد الانتظار أو مؤكدة
  createdAt: string;
}

export async function getProducts(): Promise<Product[]> {
  const db = await getDb();
  const docs = await db.collection('products').find().sort({ _id: -1 }).toArray();
  return docs.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    price: doc.price,
    image: doc.image,
    available: doc.available,
    description: doc.description,
  }));
}