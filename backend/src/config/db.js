// db.js - connects to and disconnects from MongoDB using Mongoose.
import mongoose from 'mongoose';
import config from './env.js';

export async function connectDb() {
  mongoose.set('strictQuery', true);

  await mongoose.connect(config.mongoUri, {
    // Fail after 10 seconds instead of waiting forever if MongoDB is not running.
    serverSelectionTimeoutMS: 10000,
  });

  // Log only the database name. Never log MONGO_URI: it may contain a password.
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
