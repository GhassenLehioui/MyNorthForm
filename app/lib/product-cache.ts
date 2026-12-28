import 'server-only';

import { unstable_cache, revalidateTag } from 'next/cache';
import { ObjectId } from 'mongodb';
import { getDb } from './mongodb';
import type { Product } from '../data';

function toProduct(doc: Record<string, unknown> & { _id: ObjectId }): Product {
  return {
    id: doc._id.toString(),
    title: typeof doc.title === 'string' ? doc.title : '',
    titleFr: typeof doc.titleFr === 'string' ? doc.titleFr : undefined,
    titleAr: typeof doc.titleAr === 'string' ? doc.titleAr : undefined,
    price: Number(doc.price ?? 0),
    image: typeof doc.image === 'string' ? doc.image : '',
    available: doc.available !== false,
    description: typeof doc.description === 'string' ? doc.description : '',
    descriptionFr: typeof doc.descriptionFr === 'string' ? doc.descriptionFr : undefined,
    descriptionAr: typeof doc.descriptionAr === 'string' ? doc.descriptionAr : undefined,
    category: typeof doc.category === 'string' ? doc.category : undefined,
    sizes: Array.isArray(doc.sizes) ? doc.sizes.filter((size): size is string => typeof size === 'string') : [],
  };
}

export async function getCachedProductById(id: string): Promise<Product | null> {
  if (!ObjectId.isValid(id)) return null;

  const readProduct = unstable_cache(
    async () => {
      const db = await getDb();
      const doc = await db.collection('products').findOne({ _id: new ObjectId(id) });
      return doc ? toProduct(doc as Record<string, unknown> & { _id: ObjectId }) : null;
    },
    ['product-detail-v1', id],
    { revalidate: 300, tags: [`product:${id}`] },
  );

  return readProduct();
}

export async function getCachedProductPage(limit: number, page: number, category: string) {
  const readPage = unstable_cache(
    async () => {
      const db = await getDb();
      const filter = category ? { category } : {};
      const [docs, total] = await Promise.all([
        db.collection('products')
          .find(filter, { projection: { title: 1, titleFr: 1, titleAr: 1, price: 1, image: 1, available: 1, description: 1, descriptionFr: 1, descriptionAr: 1, category: 1, sizes: 1 } })
          .sort({ _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
        db.collection('products').countDocuments(filter),
      ]);
      return {
        products: docs.map((doc) => toProduct(doc as Record<string, unknown> & { _id: ObjectId })),
        page, limit, total, hasMore: page * limit < total,
      };
    },
    ['products-page-v1', String(limit), String(page), category || 'all'],
    { revalidate: 300, tags: ['products'] },
  );

  return readPage();
}

/**
 * Cache each homepage position independently so React can stream product cards
 * as their individual database reads resolve instead of waiting for all 12.
 */
export async function getCachedHomeProduct(position: number): Promise<Product | null> {
  const safePosition = Math.max(0, Math.floor(position));
  const readProductAtPosition = unstable_cache(
    async () => {
      const db = await getDb();
      const doc = await db.collection('products')
        .find({}, { projection: { title: 1, titleFr: 1, titleAr: 1, price: 1, image: 1, available: 1, description: 1, descriptionFr: 1, descriptionAr: 1, category: 1, sizes: 1 } })
        .sort({ _id: -1 })
        .skip(safePosition)
        .limit(1)
        .next();
      return doc ? toProduct(doc as Record<string, unknown> & { _id: ObjectId }) : null;
    },
    ['homepage-product-v1', String(safePosition)],
    { revalidate: 300, tags: ['products'] },
  );

  return readProductAtPosition();
}

export function invalidateProductCaches(productId?: string) {
  revalidateTag('products');
  if (productId) revalidateTag(`product:${productId}`);
}
