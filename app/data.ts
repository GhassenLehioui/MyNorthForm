import { getDb } from './lib/mongodb';

export interface Product {
  id: string;
  title: string;
  titleFr?: string;
  titleAr?: string;
  price: number;
  image: string;
  available: boolean;
  description?: string;
  descriptionFr?: string;
  descriptionAr?: string;
  category?: string;
  sizes?: string[];
}

export interface Order {
  id: string;
  productId: string;
  productTitle: string;
  quantity: number;
  size?: string;
  productPrice?: number;
  customerName: string;
  customerPhone: string;
  customerCountry: string;
  customerCity: string;
  status: 'pending' | 'confirmed';
  isRead?: boolean;
  createdAt: string;
}

export async function getProducts(options: { limit?: number; page?: number } = {}): Promise<Product[]> {
  const db = await getDb();
  const limit = Math.min(Math.max(options.limit ?? 12, 1), 48);
  const page = Math.max(options.page ?? 1, 1);
  const docs = await db.collection('products').find({}, {
    projection: { title: 1, titleFr: 1, titleAr: 1, price: 1, image: 1, available: 1, description: 1, descriptionFr: 1, descriptionAr: 1, category: 1, sizes: 1 },
  }).sort({ _id: -1 }).skip((page - 1) * limit).limit(limit).toArray();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    title: doc.title ?? '',
    titleFr: doc.titleFr,
    titleAr: doc.titleAr,
    price: Number(doc.price ?? 0),
    image: typeof doc.image === 'string' ? doc.image : '',
    available: doc.available !== false,
    description: doc.description ?? '',
    descriptionFr: doc.descriptionFr,
    descriptionAr: doc.descriptionAr,
    category: doc.category,
    sizes: Array.isArray(doc.sizes) ? doc.sizes : [],
  }));
}
