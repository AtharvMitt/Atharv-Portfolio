import { MongoClient, type Db } from "mongodb";
import { defaultPortfolio, type Portfolio } from "../content/portfolio.ts";

export function databaseClient() {
  return new MongoClient(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27027/atharv_portfolio",
    { serverSelectionTimeoutMS: 1500, socketTimeoutMS: 4000 },
  );
}

export type Message = {
  name: string;
  email: string;
  message: string;
  createdAt: Date;
  read?: boolean;
  notification?: { attempts: number; nextAttemptAt?: Date; sentAt?: Date };
};

type Owner = {
  _id: "owner";
  passwordHash: string;
  sessions: { digest: string; expiresAt: Date }[];
};

export function collections(db: Db) {
  return {
    owner: db.collection<Owner>("admin"),
    messages: db.collection<Message>("messages"),
    portfolio: db.collection<Portfolio & { _id: string; revision?: number }>("portfolio"),
  };
}

export type Store = ReturnType<typeof collections>;

export async function loadPortfolio({ portfolio }: Store) {
  const document = await portfolio.findOne({ _id: "main" });
  if (document) return document;
  await portfolio.updateOne(
    { _id: "main" },
    { $setOnInsert: defaultPortfolio },
    { upsert: true },
  );
  return { ...defaultPortfolio, revision: 0 };
}
