import { getDb } from './mongodb';

let indexReady = false;

// Fixed-window counter stored in MongoDB, so all serverless instances share it.
export async function isRateLimited(request: Request, scope: string, max: number, windowSeconds: number) {
  const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const slot = Math.floor(Date.now() / (windowSeconds * 1000));
  const limits = (await getDb()).collection<{ _id: string; count: number; expiresAt: Date }>('rate_limits');
  if (!indexReady) {
    await limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    indexReady = true;
  }
  const doc = await limits.findOneAndUpdate(
    { _id: `${scope}:${ip}:${slot}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowSeconds * 1000) } },
    { upsert: true, returnDocument: 'after' },
  );
  return (doc?.count ?? 0) > max;
}
