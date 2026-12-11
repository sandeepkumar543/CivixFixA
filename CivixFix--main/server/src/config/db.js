import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI;
    if (!connStr) {
      throw new Error('MONGODB_URI environment variable is not configured');
    }

    const conn = await mongoose.connect(connStr, {
      dbName: 'civicfix',
      serverSelectionTimeoutMS: 10000
    });

    const isAtlas = conn.connection.host.includes('mongodb.net') || connStr.includes('mongodb+srv');
    const hostLabel = isAtlas ? 'Atlas' : conn.connection.host;

    console.log(`[MongoDB] Connected successfully to ${hostLabel}`);
    console.log(`[MongoDB] Database: ${conn.connection.name}`);

    // Drop legacy conflicting indexes if present
    try {
      const complaintsColl = conn.connection.collection('complaints');
      const indexes = await complaintsColl.indexes();
      if (indexes.some((idx) => idx.name === 'ticketId_1')) {
        await complaintsColl.dropIndex('ticketId_1');
        console.log('[MongoDB] Dropped legacy ticketId_1 index on complaints collection');
      }
    } catch (idxErr) {
      // Ignore if collection doesn't exist yet
    }
  } catch (error) {
    console.warn(`[MongoDB Warning] Could not connect to the database.`);
    console.warn(`[MongoDB Error Details] ${error.message}`);
    console.warn(`[MongoDB Warning] Operating in resilient fallback mode.`);
  }
};
