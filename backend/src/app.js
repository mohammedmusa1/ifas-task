const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');
const { getDbStatus } = require('./config/db');

const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const healthRoutes = require('./routes/health');

const app = express();

/**
 * CORS_ORIGIN may be a single origin or comma-separated list.
 * Example production S3 website origin:
 *   http://ifas-s3-bucket-testing.s3-website-us-east-1.amazonaws.com
 * Never combine credentials:true with a wildcard origin.
 */
const parseAllowedOrigins = () => {
  const raw = process.env.CORS_ORIGIN;
  if (raw && raw.trim()) {
    return raw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
      .filter((origin) => origin !== '*');
  }

  if (process.env.NODE_ENV === 'production') {
    return [];
  }

  return ['http://localhost:5173'];
};

const allowedOrigins = parseAllowedOrigins();

if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) {
  console.warn(
    'Warning: CORS_ORIGIN is not set. Browser requests from the S3 frontend will be blocked until it is configured.'
  );
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Non-browser clients (health checks, curl) often omit Origin.
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

/**
 * Lightweight liveness probes for Elastic Beanstalk / ALB.
 * Must return HTTP 200 without depending on MongoDB.
 * GET / is included because ALB defaults to '/' before .ebextensions applies.
 */
const liveness = (req, res) => {
  const db = getDbStatus();

  res.status(200).json({
    success: true,
    message: 'OK',
    data: {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: db.status,
    },
  });
};

app.get('/', liveness);
app.get('/health', liveness);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use(errorHandler);

module.exports = app;
