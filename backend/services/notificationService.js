const Notification = require('../models/Notification');

/**
 * Creates an internal notification for one or many recipients.
 */
const createNotification = async ({
  recipients,
  sender = null,
  type = 'System',
  title,
  message,
  link = '',
}) => {
  const list = Array.isArray(recipients) ? recipients.filter(Boolean) : [recipients].filter(Boolean);
  if (list.length === 0) return [];

  const uniqueIds = [...new Set(list.map((id) => id.toString()))];
  const docs = uniqueIds.map((recipient) => ({
    recipient,
    sender,
    type,
    title,
    message,
    link,
  }));

  return Notification.insertMany(docs);
};

module.exports = { createNotification };
