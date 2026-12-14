import mongoose, { type Mongoose } from "mongoose";

type MongooseCache = {
  connection: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

// Reuse this cache across Next.js hot reloads in development.
const globalWithMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cached = globalWithMongoose.mongooseCache ??= {
  connection: null,
  promise: null,
};

/** Connect to MongoDB once and reuse the connection for subsequent requests. */
export async function connectToDatabase(): Promise<Mongoose> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("Missing MONGODB_URI environment variable.");
  }

  if (cached.connection) {
    return cached.connection;
  }

  // Keep one in-flight connection so concurrent requests do not open duplicates.
  cached.promise ??= mongoose.connect(uri);

  try {
    cached.connection = await cached.promise;
    return cached.connection;
  } catch (error) {
    // Allow a later request to retry if the initial connection attempt fails.
    cached.promise = null;
    throw error;
  }
}
