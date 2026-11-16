/**
 * Run manually after taking a MongoDB backup:
 *   MONGODB_URI="..." node scripts/migrate-products-to-northform.mjs
 *
 * Updates existing product documents in place (same _id, price, availability,
 * and current image fields). Product photos are intentionally NOT changed here:
 * upload/replace each photo manually from the authenticated admin app.
 * The orders collection is never modified.
 */
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI before running this migration.');

const catalog = [
  { titleFr: 'Chemise Oxford essentielle', titleAr: 'قميص أكسفورد كلاسيكي', category: 'shirts', descriptionFr: 'Une chemise polyvalente aux lignes nettes.', descriptionAr: 'قميص عملي بتصميم أنيق وتفاصيل بسيطة.' },
  { titleFr: 'T-shirt premium coupe ample', titleAr: 'تيشيرت واسع بخامة ممتازة', category: 'streetwear', descriptionFr: 'Un essentiel confortable pour tous les jours.', descriptionAr: 'قطعة أساسية مريحة للاستخدام اليومي.' },
  { titleFr: 'Ensemble casual moderne', titleAr: 'إطلالة كاجوال عصرية', category: 'casual', descriptionFr: 'Une silhouette décontractée et soignée.', descriptionAr: 'إطلالة مريحة بلمسة عصرية.' },
  { titleFr: 'Veste élégante structurée', titleAr: 'سترة أنيقة بتصميم متناسق', category: 'formal', descriptionFr: 'Une pièce raffinée pour les occasions.', descriptionAr: 'قطعة راقية للمناسبات والإطلالات الرسمية.' },
  { titleFr: 'Look urbain contemporain', titleAr: 'إطلالة حضرية معاصرة', category: 'streetwear', descriptionFr: 'Le style urbain dans sa version épurée.', descriptionAr: 'أسلوب حضري بتفاصيل عصرية.' },
  { titleFr: 'Chemise en coton texturé', titleAr: 'قميص قطني بنسيج مميز', category: 'shirts', descriptionFr: 'Une texture naturelle et une coupe facile.', descriptionAr: 'نسيج طبيعي وقصة مريحة.' },
];

const client = new MongoClient(uri, { maxPoolSize: 20, minPoolSize: 2, serverSelectionTimeoutMS: 10000 });
try {
  await client.connect();
  const db = client.db('khimar-malak');
  const products = db.collection('products');
  const existing = await products.find({}, { projection: { _id: 1 } }).sort({ _id: 1 }).toArray();
  if (!existing.length) {
    console.log('No existing products found. No documents changed.');
  } else {
    const operations = existing.map((doc, index) => {
      const item = catalog[index % catalog.length];
      return { updateOne: { filter: { _id: doc._id }, update: { $set: {
        title: item.titleFr, titleFr: item.titleFr, titleAr: item.titleAr,
        description: item.descriptionFr, descriptionFr: item.descriptionFr, descriptionAr: item.descriptionAr,
        category: item.category,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      } } } };
    });
    const result = await products.bulkWrite(operations, { ordered: false });
    console.log(`Updated ${result.modifiedCount} existing product(s). IDs, prices, availability, photos and orders were preserved.`);
    console.log('Upload or replace product photos manually from the authenticated admin app.');
  }
  await products.createIndex({ category: 1, available: 1, _id: -1 });
  await products.createIndex({ _id: -1 });
  await db.collection('orders').createIndex({ _id: -1 });
} finally {
  await client.close();
}
