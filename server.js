require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');
const connectDB = require('./src/config/database');
const { getJwtSecret, getLocalMongoDataDir } = require('./src/config/env');
const { seedProducts } = require('./src/utils/seedProducts');

const PORT = Number(process.env.PORT) || 5001;

const startDevMongoFallback = async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = getLocalMongoDataDir();

  try {
    return await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger' },
    });
  } catch (persistErr) {
    console.warn(`Persistent dev DB unavailable (${persistErr.message}). Falling back to ephemeral in-memory MongoDB...`);
    return MongoMemoryServer.create();
  }
};

const startServer = async () => {
  let memServer = null;

  try {
    getJwtSecret();

    try {
      await connectDB();
    } catch (dbErr) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`Local MongoDB unavailable (${dbErr.message}). Starting embedded MongoDB for development...`);
        memServer = await startDevMongoFallback();
        await connectDB(memServer.getUri());
      } else {
        throw dbErr;
      }
    }

    await seedProducts();

    const server = app.listen(PORT, () => {
      console.log(`WINTERWEAR server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Stop the other process or set PORT=<another_port> in .env.`);
      } else {
        console.error('Server error:', err.message);
      }
      process.exit(1);
    });

    const shutdown = async () => {
      server.close(async () => {
        await mongoose.connection.close().catch(() => {});
        if (memServer) await memServer.stop().catch(() => {});
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Rejection:', err.message);
      shutdown();
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    if (memServer) await memServer.stop().catch(() => {});
    process.exit(1);
  }
};

startServer();
