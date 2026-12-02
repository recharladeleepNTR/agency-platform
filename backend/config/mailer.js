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

// Inquiry notifications are handled client-side via EmailJS; keep stub for diagnostic route compatibility.
const sendInquiryEmail = async () => true;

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
