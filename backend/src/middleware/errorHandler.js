const errorHandler = (err, req, res, next) => {
  // Avoid logging full objects that might contain headers or secrets.
  console.error('Error:', err.message);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // CORS rejection from the origin callback
  if (message.startsWith('Not allowed by CORS')) {
    statusCode = 403;
    message = 'Not allowed by CORS';
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}. Please use another value.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // express-validator style
  if (err.array && typeof err.array === 'function') {
    statusCode = 400;
    message = err
      .array()
      .map((e) => e.msg)
      .join(', ');
  }

  // Never expose stack traces or internal details in production
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
