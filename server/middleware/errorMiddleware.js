const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode !== 200 
    ? res.statusCode 
    : (err.statusCode || err.status || 500);

  let message = err.message;

  // Handle Mongoose Bad ObjectId / CastError (treat as 400 Bad Request)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for field: ${err.path}`;
  }

  // Handle Mongoose Validation Errors (treat as 400 Bad Request)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(val => val.message).join(', ');
  }

  // Handle Mongoose Duplicate Key Error (treat as 400 Bad Request)
  if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value entered';
  }

  res.status(statusCode);

  // In production, hide internal error messages for 500 errors
  // Only application-level errors (4xx) should expose their message
  const isProduction = process.env.NODE_ENV === 'production';
  const isServerError = statusCode >= 500;

  // Log all errors server-side for debugging
  if (isServerError) {
    console.error(`[ERROR] ${statusCode} ${req.method} ${req.originalUrl}:`, err.message);
    if (err.stack) {
      console.error(err.stack);
    }
  }

  res.json({
    message: isProduction && isServerError
      ? 'Something went wrong. Please try again later.'
      : message,
    stack: isProduction ? undefined : err.stack,
  });
};

export { notFound, errorHandler };
