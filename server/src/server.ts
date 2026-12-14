import type { Server } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

export async function startServer(): Promise<Server> {
  const connected = await connectDatabase();
  if (!connected && env.NODE_ENV === 'production') {
    throw new Error('Failed to connect to MongoDB in production mode.');
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.info(
      `[server] Running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`,
    );
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.info(`[server] ${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  return server;
}
