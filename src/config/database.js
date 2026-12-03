const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the MONGO_URI environment variable.
 * @param {string} [uri] - Optional override URI (used in automated tests).
 */
const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: process.env.NODE_ENV === 'production' ? 30000 : 3000,
  });
  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
