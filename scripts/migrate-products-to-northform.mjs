/**
 * Run manually after taking a MongoDB backup:
 *   MONGODB_URI="..." node scripts/migrate-products-to-northform.mjs
 *
 * Updates existing product documents in place (same _id, price and availability),
 * replaces old image payloads with fresh hosted fashion photography URLs, and
 * leaves the orders collection completely untouched.
 */
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI before running this migration.');

const photos = [
  'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85',
];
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
        category: item.category, image: photos[index % photos.length],
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        imageProvider: 'unsplash-placeholder',
      }, $unset: { imageBase64: '', oldImage: '' } } } };
    });
    const result = await products.bulkWrite(operations, { ordered: false });
    console.log(`Updated ${result.modifiedCount} existing product(s). Prices, availability, IDs and orders were preserved.`);
  }
  await products.createIndex({ category: 1, available: 1, _id: -1 });
  await products.createIndex({ _id: -1 });
  await db.collection('orders').createIndex({ _id: -1 });
} finally {
  await client.close();
}
