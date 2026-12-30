const fs = require('fs');
const path = require('path');
const Document = require('../models/Document');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/documents
 */
const getDocuments = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'student') {
    filter.uploadedBy = req.user._id;
  }

  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ title: regex }, { originalName: regex }];
  }

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .populate('uploadedBy', 'firstName lastName email role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Document.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: documents, total, page, limit });
});

/**
 * POST /api/documents
 */
const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a valid PDF, DOC, or DOCX file.');
  }

  const doc = await Document.create({
    title: req.body.title || req.file.originalname,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    filePath: req.file.path,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    category: req.body.category || 'Approval Record',
    uploadedBy: req.user._id,
    relatedModel: req.body.relatedModel || 'General',
    relatedId: req.body.relatedId || undefined,
    version: req.body.version || 1,
  });

  await logActivity({
    user: req.user._id,
    action: 'UPLOAD_DOCUMENT',
    resource: 'Document',
    resourceId: doc._id,
    details: `Uploaded ${doc.category}: ${doc.originalName}`,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Document uploaded successfully',
    data: doc,
  });
});

/**
 * GET /api/documents/:id/download
 */
const downloadDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Document not found');

  const resolvedPath = path.resolve(doc.filePath);
  if (!fs.existsSync(resolvedPath)) {
    throw new ApiError(404, 'Physical file not found on server.');
  }

  res.download(resolvedPath, doc.originalName);
});

/**
 * DELETE /api/documents/:id
 */
const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Document not found');

  if (
    !['admin', 'coordinator'].includes(req.user.role) &&
    doc.uploadedBy.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You are not authorized to delete this document.');
  }

  if (fs.existsSync(doc.filePath)) {
    fs.unlinkSync(doc.filePath);
  }
  await doc.deleteOne();

  res.status(200).json({ success: true, message: 'Document deleted' });
});

module.exports = { getDocuments, uploadDocument, downloadDocument, deleteDocument };
