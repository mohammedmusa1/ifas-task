const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Health check for load balancers / Elastic Beanstalk
 * @access  Public
 */
router.get('/', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatuses = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const healthy = dbState === 1;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? 'Service is healthy' : 'Service is degraded',
    data: {
      status: healthy ? 'ok' : 'degraded',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: dbStatuses[dbState] || 'unknown',
    },
  });
});

module.exports = router;
