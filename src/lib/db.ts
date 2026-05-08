import { Db, MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "inventoryflow";

declare global {
  var inventoryflowMongoClientPromise: Promise<MongoClient> | undefined;
  var inventoryflowIndexesReady: Promise<void> | undefined;
}

export async function getDb(): Promise<Db> {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  if (!global.inventoryflowMongoClientPromise) {
    const client = new MongoClient(uri);
    global.inventoryflowMongoClientPromise = client.connect();
  }

  const client = await global.inventoryflowMongoClientPromise;
  return client.db(dbName);
}

export async function ensureIndexes() {
  if (!global.inventoryflowIndexesReady) {
    global.inventoryflowIndexesReady = (async () => {
      const db = await getDb();
      await db.collection("companies").dropIndex("email_1").catch(() => undefined);

      await Promise.all([
        db.collection("companies").createIndex({ slug: 1 }, { unique: true, sparse: true }),
        db.collection("companies").createIndex({ name: 1 }),
        db.collection("users").createIndex({ companyId: 1, email: 1 }, { unique: true }),
        db.collection("users").createIndex({ email: 1 }),
        db
          .collection("inventory_items")
          .createIndex({ companyId: 1, inventoryId: 1 }, { unique: true }),
        db.collection("inventory_items").createIndex({ companyId: 1, name: 1 }),
        db.collection("inventory_items").createIndex({ companyId: 1, stockQuantity: 1 }),
        db.collection("inventory_items").createIndex({ companyId: 1, discontinued: 1 })
      ]);
    })();
  }

  return global.inventoryflowIndexesReady;
}
