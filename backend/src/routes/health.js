const express = require('express');
const { getDbStatus } = require('../config/db');

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Readiness-style health check (includes DB status).
 *          Always returns HTTP 200 so process/liveness checks do not flap
 *          when MongoDB is briefly unavailable. Use `data.database` / `data.ready`
 *          for deeper monitoring.
 * @access  Public
 */
router.get('/', (req, res) => {
  const db = getDbStatus();

  res.status(200).json({
    success: true,
    message: db.connected ? 'Service is healthy' : 'Service is up; database not ready',
    data: {
      status: 'ok',
      ready: db.connected,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: db.status,
    },
  });
});

module.exports = router;
