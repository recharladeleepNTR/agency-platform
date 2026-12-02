const asyncHandler = require('express-async-handler');
const ClientApplication = require('../models/ClientApplication');

// @desc    Get all applications directly from MongoDB (Single Source of Truth)
// @route   GET /api/applications
// @access  Private (admin)
const getApplications = asyncHandler(async (req, res) => {
  const apps = await ClientApplication.find({}).sort({ createdAt: -1 }).lean();
  res.json(apps);
});

// @desc    Create application in MongoDB (notifications handled client-side via EmailJS)
// @route   POST /api/applications
// @access  Public
const createApplication = asyncHandler(async (req, res) => {
  const { role, name, email, country, serviceType, volume, budget, message, platform, contentDetails, contentTypeDetails } = req.body;

  if (!name || !email || !message) {
    res.status(400);
    throw new Error('Name, email, and message are required.');
  }

  const details = contentTypeDetails || contentDetails || '';

  // Save document to MongoDB Atlas (Single Source of Truth)
  const savedApp = await ClientApplication.create({
    role: role || 'Creator',
    name,
    email,
    country,
    serviceType,
    volume,
    budget,
    message,
    platform,
    contentDetails: details,
    contentTypeDetails: details,
  });

  // Return HTTP 201 response with created application document
  return res.status(201).json({
    success: true,
    message: 'Inquiry received',
    data: savedApp,
  });
});

// @desc    Delete application directly from MongoDB
// @route   DELETE /api/applications/:id
// @access  Private (admin)
const deleteApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deletedApp = await ClientApplication.findByIdAndDelete(id);

  if (!deletedApp) {
    res.status(404);
    throw new Error('Application not found');
  }

  return res.json({ success: true, id });
});

module.exports = { getApplications, createApplication, deleteApplication };
