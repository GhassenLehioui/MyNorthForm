import { MongoClient, Db } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Please configure MONGODB_URI.');

const options = {
  maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE || 5),
  minPoolSize: Number(process.env.MONGODB_MIN_POOL_SIZE || 0),
  maxIdleTimeMS: 60000,
  serverSelectionTimeoutMS: 10000,
};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function connect() {
  global._mongoClientPromise ??= new MongoClient(uri!, options).connect().catch((err) => {
    global._mongoClientPromise = undefined; // let the next request retry
    throw err;
  });
  return global._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await connect();
  return client.db('khimar-malak');
}
