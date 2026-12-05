import mongoose from 'mongoose';

/**
 * Connects to MONGODB_URI when available; otherwise (or when USE_MEMORY_DB=true)
 * boots an ephemeral in-memory MongoDB so the app always runs out of the box.
 */
export const connectDB = async () => {
  mongoose.set('strictQuery', true);

  const uri = process.env.MONGODB_URI;
  const forceMemory = process.env.USE_MEMORY_DB === 'true';

  if (uri && !forceMemory) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
      console.log(`  ✦ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return;
    } catch (err) {
      console.warn(`  ⚠ Could not reach MongoDB at ${uri.split('@').pop()} (${err.message})`);
      console.warn('  ⚠ Falling back to in-memory database…');
    }
  }

  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    await mongoose.connect(mem.getUri('saffron_table'));
    process.env.MEMORY_DB_URI = mem.getUri('saffron_table');
    console.log('  ✦ In-memory MongoDB started (data is ephemeral — run `npm run seed`)');
  } catch (err) {
    console.error('  ✗ Could not start in-memory MongoDB:', err.message);
    throw err;
  }
};
