// server.js - starts the backend: connects to MongoDB, then listens on PORT.
import app from './app.js';
import config from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';

async function start() {
  try {
    await connectDb();
  } catch (err) {
    console.error('\nCould not connect to MongoDB.');
    console.error('Check MONGO_URI in backend/.env and make sure MongoDB is running.');
    console.error(`Reason: ${err.message}\n`);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port} (${config.nodeEnv})`);
    console.log(`Health check: http://localhost:${config.port}/api/v1/health`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${config.port} is already in use. Stop the other server or change PORT in .env.\n`);
    } else {
      console.error(err);
    }
    process.exit(1);
  });

  // Close everything cleanly when you press Ctrl + C
  const shutdown = (signal) => {
    console.log(`\n${signal} received. Shutting down...`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

start();
