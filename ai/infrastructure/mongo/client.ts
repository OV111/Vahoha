import { MongoClient, type Db } from "mongodb";

let client: MongoClient | null = null;
let database: Db | null = null;
let connecting: Promise<Db> | null = null;

export interface MongoConfig {
  uri: string;
  dbName: string;
  serverSelectionTimeoutMs: number;
}

export const connectMongo = ({ uri, dbName, serverSelectionTimeoutMs }: MongoConfig): Promise<Db> => {
  if (database) return Promise.resolve(database);
  if (connecting) return connecting;

  connecting = (async () => {
    const nextClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: serverSelectionTimeoutMs,
    });

    try {
      await nextClient.connect();
      client = nextClient;
      database = nextClient.db(dbName);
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
