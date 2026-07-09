// src/app/api/orders/route.ts
import { NextResponse } from 'next/server';
import { getDb } from '@/app/lib/mongodb';
import { sendTelegramMessage } from '@/app/lib/telegram';
export async function GET() {
  const db = await getDb();
  const docs = await db.collection('orders').find().sort({ _id: -1 }).toArray();
  const orders = docs.map((doc: any) => ({
    id: doc._id.toString(),
    productId: doc.productId,
    productTitle: doc.productTitle,
    quantity: doc.quantity || 1,
    customerName: doc.customerName,
    customerPhone: doc.customerPhone,
    customerCountry: doc.customerCountry,
    customerCity: doc.customerCity,
    status: doc.status || 'pending',
    createdAt: doc.createdAt,
  }));
  return NextResponse.json(orders);
}

export async function POST(request: Request) {
  const orderData = await request.json();
  const db = await getDb();
  const createdAt = new Date().toLocaleDateString('ar-EG', { hour: '2-digit', minute: '2-digit' });

  const orderDoc = {
    ...orderData,
    quantity: orderData.quantity && orderData.quantity > 0 ? orderData.quantity : 1,
    status: 'pending',
    createdAt,
  };

  const result = await db.collection('orders').insertOne(orderDoc);
try{
  await sendTelegramMessage(`
🛒 <b>طلب جديد!</b>

📦 المنتج:
${orderDoc.productTitle}

🔢 الكمية:
${orderDoc.quantity}

👤 الزبون:
${orderDoc.customerName}

📞 الهاتف:
${orderDoc.customerPhone}

🌍 الدولة:
${orderDoc.customerCountry}

🏙 المدينة:
${orderDoc.customerCity}

⏰ التاريخ:
${orderDoc.createdAt}
`);
} catch (err) {
  console.error('Failed to send Telegram notification:', err);
}
  return NextResponse.json({ ...orderDoc, id: result.insertedId.toString() });
}