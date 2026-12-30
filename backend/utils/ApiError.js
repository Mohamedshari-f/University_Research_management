class ApiError extends Error {
  /**
   * Custom operational error with HTTP status code.
   * @param {number} statusCode
   * @param {string} message
   * @param {Array} [errors]
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
