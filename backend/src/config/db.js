const mongoose = require('mongoose');

let isConnecting = false;
let listenersAttached = false;

const sanitizeMongoError = (error) => {
  if (!error) return 'Unknown database error';
  // Never log connection strings / credentials — message only.
  return error.message || String(error);
};

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', sanitizeMongoError(err));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected. Waiting for reconnection...');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (isConnecting) {
    return mongoose.connection.asPromise();
  }

  isConnecting = true;
  attachConnectionListeners();

  try {
    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });

    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', sanitizeMongoError(error));
    throw error;
  } finally {
    isConnecting = false;
  }
};

const getDbStatus = () => {
  const readyState = mongoose.connection.readyState;
  const statuses = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return {
    readyState,
    status: statuses[readyState] || 'unknown',
    connected: readyState === 1,
  };
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.getDbStatus = getDbStatus;
