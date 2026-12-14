import mongoose from 'mongoose';
import { env } from './env.js';

export type DatabaseReadyState =
  'disconnected' | 'connected' | 'connecting' | 'disconnecting';

const READY_STATE_MAP: Record<number, DatabaseReadyState> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus(): {
  configured: boolean;
  state: DatabaseReadyState;
} {
  return {
    configured: Boolean(env.MONGODB_URI),
    state: READY_STATE_MAP[mongoose.connection.readyState] ?? 'disconnected',
  };
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    console.warn(
      '[database] MONGODB_URI is not set. Skipping MongoDB connection in non-production mode.',
    );
    return false;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.info('[database] Connected to MongoDB.');
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[database] MongoDB connection failed: ${message}`);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.info('[database] Disconnected from MongoDB.');
  }
}
