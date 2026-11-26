import mongoose from 'mongoose';

export async function connectDatabase(uri: string): Promise<void> {
  if (!uri) throw new Error('MONGODB_URI is not set. Add your MongoDB Atlas connection string to .env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[db] connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
