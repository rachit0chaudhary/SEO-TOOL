import mongoose from 'mongoose';

export async function connectDb(mongoUri) {
  if (!mongoUri) {
    throw new Error('Missing MONGODB_URI');
  }

  mongoose.set('strictQuery', true);
  mongoose.set('bufferCommands', false);

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
  });

  globalThis.__auramMongoReadyState = mongoose.connection.readyState;

  // eslint-disable-next-line no-console
  console.log('MongoDB connect() complete. readyState=', mongoose.connection.readyState);
}

