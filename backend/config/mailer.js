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

const logSmtpError = (stage, err) => {
  console.error(`[SMTP ${stage} Error]`, {
    message: err?.message,
    code: err?.code,
    command: err?.command,
    responseCode: err?.responseCode,
    response: err?.response,
  });
};

const sendInquiryEmail = async (applicationData) => {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const clientEmail = (process.env.CLIENT_NOTIFICATION_EMAIL || smtpUser || 'lazydition@gmail.com').trim();
  console.log(`[SMTP] Preparing inquiry email -> to: ${clientEmail}, from: ${smtpUser || 'MISSING'}, host: ${process.env.SMTP_HOST || 'smtp.gmail.com'}, port: ${process.env.SMTP_PORT || 587}`);

  if (!clientEmail) {
    console.error('[SMTP] CLIENT_NOTIFICATION_EMAIL not set in .env. Inquiry saved in DB only.');
    return false;
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.error('[SMTP] Missing SMTP_HOST, SMTP_USER, or SMTP_PASS in environment variables.');
    return false;
  }

  try {
    await transporter.verify();
    console.log('[SMTP] Transporter verification succeeded.');
  } catch (verifyErr) {
    logSmtpError('Verify', verifyErr);
    return false;
  }

  const mailOptions = {
    from: `"Lazydition Agency" <${smtpUser}>`,
    to: clientEmail,
    replyTo: applicationData.email,
    subject: `🚨 New Client Application: ${applicationData.name} (${applicationData.role || 'Creator'})`,
    html: `
      <div style="font-family: Arial, sans-serif; background: #07000e; color: #ffffff; padding: 30px; border-radius: 16px;">
        <h2 style="color: #9494ff; margin-bottom: 20px;">New Client Application Received</h2>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Client Name:</td><td style="font-weight: bold; color: #ffffff;">${applicationData.name}</td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Client Email:</td><td style="font-weight: bold; color: #9494ff;"><a href="mailto:${applicationData.email}" style="color: #9494ff;">${applicationData.email}</a></td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Service Requested:</td><td style="font-weight: bold; color: #ffffff;">${applicationData.serviceType}</td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Target Platform:</td><td style="font-weight: bold; color: #ffffff;">${applicationData.platform || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Volume:</td><td style="font-weight: bold; color: #ffffff;">${applicationData.volume}</td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Budget:</td><td style="font-weight: bold; color: #9494ff;">${applicationData.budget}</td></tr>
          <tr><td style="padding: 8px 0; color: #aaaaaa;">Country:</td><td style="font-weight: bold; color: #ffffff;">${applicationData.country}</td></tr>
        </table>

        ${(applicationData.contentTypeDetails || applicationData.contentDetails) ? `<div style="background: #140622; padding: 15px; border-radius: 10px; margin-bottom: 15px; border: 1px solid #9494ff40;"><strong style="color: #9494ff;">👉 Content Specifics / Type Details:</strong><br/>${applicationData.contentTypeDetails || applicationData.contentDetails}</div>` : ''}

        <div style="background: #140622; padding: 15px; border-radius: 10px;">
          <strong>Message:</strong><br/>
          <em>"${applicationData.message}"</em>
        </div>

        <p style="font-size: 12px; color: #777777; margin-top: 25px;">
          Sent automatically from your Agency Platform Contact Form.
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Inquiry notification email successfully sent to ${clientEmail} (messageId: ${info.messageId})`);
    return true;
  } catch (err) {
    logSmtpError('SendMail', err);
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
