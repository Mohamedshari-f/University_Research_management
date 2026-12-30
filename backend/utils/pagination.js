/**
 * Extracts pagination, sorting, and limit parameters from Express query string.
 */
const parsePagination = (query, defaultSort = '-createdAt') => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  const sort = query.sort || defaultSort;
  return { page, limit, skip, sort };
};

const paginatedResponse = (res, { data, total, page, limit, message = 'Success' }) => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
};

module.exports = { parsePagination, paginatedResponse };
