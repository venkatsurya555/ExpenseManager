import mongoose from 'mongoose';

export async function connectDatabase(mongoUri: string): Promise<void> {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB Atlas');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log('Connected to MongoDB');
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
