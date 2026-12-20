import mongoose from 'mongoose';
import env from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDatabaseStatus = () => READY_STATES[mongoose.connection.readyState] || 'unknown';

/**
 * Establishes a MongoDB connection using Mongoose.
 * Registers connection lifecycle listeners once.
 */
export const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not configured in environment variables.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  const conn = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 8000,
    autoIndex: !env.isProduction,
  });

  console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[db] MongoDB connection closed.');
  }
};
