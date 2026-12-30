const ActivityLog = require('../models/ActivityLog');

/**
 * Records an audit log entry for administrative monitoring.
 */
const logActivity = async ({ user, action, resource, resourceId = null, details = '', req = null }) => {
  try {
    await ActivityLog.create({
      user: user?._id || user || null,
      action,
      resource,
      resourceId,
      details,
      ipAddress: req ? req.ip || req.connection?.remoteAddress || '' : '',
    });
  } catch (err) {
    // Audit logging should not break primary business transactions
    console.error('ActivityLog error:', err.message);
  }
};

module.exports = { logActivity };
