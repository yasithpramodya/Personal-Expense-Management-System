/**
 * Global Express error handling middleware.
 * Maps common MySQL constraint errors to clean HTTP status codes without leaking internals.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  console.error('API Error:', err);

  // MySQL duplicate key error
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with these details already exists.',
    });
  }

  // MySQL foreign key constraint error (cannot delete referenced record)
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({
      success: false,
      message: 'Cannot delete this record because it is currently used by existing transactions or budgets.',
    });
  }

  // MySQL check constraint or trigger signal error
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err.sqlState === '45000') {
    return res.status(400).json({
      success: false,
      message: err.sqlMessage || 'Database constraint validation failed.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected server error occurred.',
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
