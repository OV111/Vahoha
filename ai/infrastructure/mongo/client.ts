import { MongoClient, type Db } from "mongodb";
import { env } from "@/config/env.js";

let client: MongoClient | null = null;
let database: Db | null = null;
let connecting: Promise<Db> | null = null;

export const connectMongo = (
  uri: string | undefined = env.mongoUri,
  dbName: string | undefined = env.mongoDbName,
): Promise<Db> => {
  if (!uri) return Promise.reject(new Error("MONGO_URI is not set"));
  if (database) return Promise.resolve(database);
  if (connecting) return connecting;

  connecting = (async () => {
    const nextClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: env.mongoServerSelectionTimeoutMs,
    });

    try {
      await nextClient.connect();
      client = nextClient;
      database = dbName ? nextClient.db(dbName) : nextClient.db();
      return database;
    } catch (error) {
      await nextClient.close();
      throw error;
    } finally {
      connecting = null;
    }
  })();

  return connecting;
};

export const getDb = (): Db => {
  if (!database) throw new Error("MongoDB is not connected");
  return database;
};

export const pingMongo = async (): Promise<void> => {
  await getDb().command({ ping: 1 });
};

export const closeMongo = async (): Promise<void> => {
  await client?.close();
  client = null;
  database = null;
  connecting = null;
};
