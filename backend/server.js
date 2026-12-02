require('dotenv').config();

const app = require('./src/app');
const { connectDB } = require('./src/config/db');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';

const requiredEnv = ['JWT_SECRET'];
const missingRequired = requiredEnv.filter((key) => !process.env[key]);

if (missingRequired.length > 0) {
  console.warn(
    `Warning: missing required environment variable(s): ${missingRequired.join(', ')}. Auth routes will fail until they are set.`
  );
}

if (!process.env.MONGODB_URI) {
  console.warn(
    'Warning: MONGODB_URI is not set. API routes that need the database will fail until it is configured.'
  );
}

const startServer = () => {
  const server = app.listen(PORT, HOST, () => {
    console.log(`Server listening on ${HOST}:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Liveness: /health`);
    console.log(`Readiness: /api/health`);
  });

  // Connect to MongoDB after the HTTP server is accepting traffic so
  // load balancer health checks can succeed even while the DB is down.
  connectDB().catch((error) => {
    console.error('Initial MongoDB connection failed:', error.message);
    console.error(
      'Server will keep running; database-dependent routes will return errors until MongoDB is reachable.'
    );
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('Forced shutdown after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    console.error('Unhandled promise rejection:', message);
  });

  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error.message);
  });
};

startServer();
