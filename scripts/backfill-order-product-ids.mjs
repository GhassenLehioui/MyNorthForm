import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required.');

const apply = process.argv.includes('--apply');
const client = new MongoClient(uri);

function normalize(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

try {
  await client.connect();
  const db = client.db('khimar-malak');
  const products = await db.collection('products').find({}, {
    projection: { title: 1, titleFr: 1, titleAr: 1 },
  }).toArray();
  const orders = await db.collection('orders').find({
    $or: [{ productId: { $exists: false } }, { productId: null }, { productId: '' }],
  }).toArray();

  const byTitle = new Map();
  for (const product of products) {
    for (const title of [product.title, product.titleFr, product.titleAr]) {
      const key = normalize(title);
      if (!key) continue;
      const matches = byTitle.get(key) || [];
      matches.push(product);
      byTitle.set(key, matches);
    }
  }

  let matched = 0;
  let ambiguous = 0;
  let unmatched = 0;
  for (const order of orders) {
    const candidates = byTitle.get(normalize(order.productTitle)) || [];
    const unique = [...new Map(candidates.map(product => [String(product._id), product])).values()];
    if (unique.length === 1) {
      matched += 1;
      console.log((apply ? 'UPDATE' : 'DRY RUN') + ' order=' + order._id + ' product=' + unique[0]._id);
      if (apply) {
        await db.collection('orders').updateOne(
          { _id: order._id, $or: [{ productId: { $exists: false } }, { productId: null }, { productId: '' }] },
          { $set: { productId: String(unique[0]._id), isRead: false } },
        );
      }
    } else if (unique.length > 1) {
      ambiguous += 1;
      console.warn('AMBIGUOUS order=' + order._id + ' productTitle=' + order.productTitle);
    } else {
      unmatched += 1;
      console.warn('UNMATCHED order=' + order._id + ' productTitle=' + order.productTitle);
    }
  }

  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', scanned: orders.length, matched, ambiguous, unmatched }, null, 2));
  if (!apply) console.log('No database records were changed. Re-run with --apply after reviewing the matches.');
} finally {
  await client.close();
}
