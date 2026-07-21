const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  // If status is 200 but we're in the error handler, it's a 500 error
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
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
      : err.message,
    stack: isProduction ? undefined : err.stack,
  });
};

export { notFound, errorHandler };
