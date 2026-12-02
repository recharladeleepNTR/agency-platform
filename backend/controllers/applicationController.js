const asyncHandler = require('express-async-handler');
const ClientApplication = require('../models/ClientApplication');
const { sendInquiryEmail } = require('../config/mailer');

// @desc    Get all applications directly from MongoDB (Single Source of Truth)
// @route   GET /api/applications
// @access  Private (admin)
const getApplications = asyncHandler(async (req, res) => {
  const apps = await ClientApplication.find({}).sort({ createdAt: -1 }).lean();
  res.json(apps);
});

// @desc    Create application in MongoDB and send email
// @route   POST /api/applications
// @access  Public
const createApplication = asyncHandler(async (req, res) => {
  const { role, name, email, country, serviceType, volume, budget, message, platform, contentDetails, contentTypeDetails } = req.body;

  if (!name || !email || !message) {
    res.status(400);
    throw new Error('Name, email, and message are required.');
  }

  const details = contentTypeDetails || contentDetails || '';

  // 1. Save document to MongoDB Atlas (Single Source of Truth)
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

  const appPayload = savedApp.toObject ? savedApp.toObject() : { ...req.body, _id: savedApp._id };

  // 2. Await Nodemailer SMTP Email Dispatch so Render/serverless runtime does not kill background socket promises
  let emailSent = false;
  try {
    console.log(`Attempting to send email via SMTP to: ${process.env.CLIENT_NOTIFICATION_EMAIL || 'lazydition@gmail.com'}`);
    emailSent = await sendInquiryEmail(appPayload);
    console.log(`[Email Dispatch Status for ${email}]: ${emailSent ? 'SUCCESS' : 'FAILED'}`);
  } catch (emailErr) {
    console.error('Nodemailer dispatch error details:', emailErr.message || emailErr);
  }

  // 3. Return HTTP 201 response with created application document and email dispatch status
  return res.status(201).json({
    success: true,
    emailSent,
    message: emailSent ? 'Inquiry received and notification sent' : 'Inquiry saved, but email notification failed',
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
