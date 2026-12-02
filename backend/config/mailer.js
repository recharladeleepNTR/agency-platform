const nodemailer = require('nodemailer');
require('dotenv').config();

const createTransporter = () => {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const isSecure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: isSecure,
      auth: {
        user,
        pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return null;
};

const sendInquiryEmail = async (applicationData) => {
  const accessKey = (process.env.WEB3FORMS_ACCESS_KEY || '').trim();
  if (!accessKey) {
    console.error('[Web3Forms] WEB3FORMS_ACCESS_KEY is not set in environment variables. Inquiry saved in DB only.');
    return false;
  }

  const payload = {
    access_key: accessKey,
    subject: `New Client Application: ${applicationData.name} (${applicationData.role || 'Creator'})`,
    from_name: 'Lazydition Website',
    replyto: applicationData.email,
    role: applicationData.role || 'Creator',
    name: applicationData.name,
    email: applicationData.email,
    country: applicationData.country || 'N/A',
    serviceType: applicationData.serviceType || 'N/A',
    platform: applicationData.platform || 'N/A',
    volume: applicationData.volume || 'N/A',
    budget: applicationData.budget || 'Not specified',
    contentDetails: applicationData.contentDetails || applicationData.contentTypeDetails || 'N/A',
    contentTypeDetails: applicationData.contentTypeDetails || applicationData.contentDetails || 'N/A',
    message: applicationData.message || 'N/A',
  };

  console.log(`[Web3Forms] Dispatching inquiry email for ${applicationData.email} via HTTPS...`);

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));
    console.log(`[Web3Forms] HTTP ${response.status} response:`, JSON.stringify(result));

    if (response.ok && result.success) {
      console.log(`✅ Inquiry notification email delivered via Web3Forms for ${applicationData.email}`);
      return true;
    }

    console.error('[Web3Forms] Dispatch failed:', { status: response.status, result });
    return false;
  } catch (err) {
    console.error('[Web3Forms] Network/fetch error:', err?.message || err);
    return false;
  }
};

const sendOTPEmail = async (targetEmail, otpCode) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.error('SMTP Transporter unavailable for sending OTP');
    return false;
  }

  const mailOptions = {
    from: `"Lazydition Security" <${process.env.SMTP_USER || 'lazydition@gmail.com'}>`,
    to: targetEmail,
    subject: `🔐 Your Lazydition Admin OTP Code: ${otpCode}`,
    html: `
      <div style="font-family: Arial, sans-serif; background: #0e0014; color: #ffffff; padding: 35px; border-radius: 20px; border: 2px solid #9494ff40; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #9494ff; margin-bottom: 10px; text-align: center;">Lazydition Admin Security</h2>
        <p style="color: #cccccc; font-size: 14px; text-align: center; margin-bottom: 25px;">
          You requested a password reset for your Lazydition Admin Dashboard.
        </p>

        <div style="background: #180926; border: 2px solid #9494ff; padding: 20px; border-radius: 16px; text-align: center; margin-bottom: 25px;">
          <span style="font-size: 12px; color: #9494ff; font-weight: bold; letter-spacing: 2px; text-transform: uppercase;">Your 6-Digit OTP Code</span>
          <div style="font-size: 36px; font-weight: 900; color: #ffffff; letter-spacing: 10px; margin-top: 10px; font-family: monospace;">
            ${otpCode}
          </div>
        </div>

        <p style="color: #aaaaaa; font-size: 12px; text-align: center;">
          This OTP code is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ OTP email (${otpCode}) successfully sent to ${targetEmail}`);
    return true;
  } catch (err) {
    console.error('❌ Failed to send OTP email:', err.message);
    return false;
  }
};

module.exports = { sendInquiryEmail, sendOTPEmail };
