const nodemailer = require("nodemailer");
const crypto = require("crypto");

// Store verification codes in memory (in production, use Redis or MongoDB)
const verificationCodes = new Map();

// Create reusable transporter
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Generate verification code
const generateVerificationCode = () => {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
};

// Send Email
const sendEmail = async (to, subject, htmlContent) => {
  try {
    const mailOptions = {
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html: htmlContent,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", result.response);
    return { success: true, message: "Email sent successfully" };
  } catch (error) {
    console.error("Email send error:", error);
    return { success: false, error: error.message };
  }
};

// Send Deletion Verification Code
const sendDeletionVerificationEmail = async (email, workOrderNumber) => {
  const code = generateVerificationCode();
  const codeKey = `${email}_${workOrderNumber}`;

  // Store code with 15-minute expiry
  verificationCodes.set(codeKey, {
    code,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });

  const htmlContent = `
    <h2>Delete Work Order Confirmation</h2>
    <p>You requested to delete work order <strong>#${workOrderNumber}</strong>.</p>
    <p>To confirm deletion, use this verification code:</p>
    <h3 style="background-color: #f0f0f0; padding: 10px; border-radius: 5px; letter-spacing: 2px;">
      ${code}
    </h3>
    <p>This code will expire in 15 minutes.</p>
    <p>If you did not request this, please ignore this email.</p>
    <br>
    <p>UCQAT PPW Team</p>
  `;

  return sendEmail(
    email,
    `Confirm Deletion of Work Order #${workOrderNumber}`,
    htmlContent,
  );
};

// Verify Deletion Code
const verifyDeletionCode = (email, workOrderNumber, providedCode) => {
  const codeKey = `${email}_${workOrderNumber}`;
  const stored = verificationCodes.get(codeKey);

  if (!stored) {
    return { valid: false, message: "No verification code found" };
  }

  if (Date.now() > stored.expiresAt) {
    verificationCodes.delete(codeKey);
    return { valid: false, message: "Verification code expired" };
  }

  if (stored.code !== providedCode) {
    return { valid: false, message: "Invalid verification code" };
  }

  verificationCodes.delete(codeKey);
  return { valid: true, message: "Code verified successfully" };
};

// Send Status Update Email
const sendStatusUpdateEmail = async (
  userEmail,
  workOrderNumber,
  newStatus,
  clientName,
) => {
  const htmlContent = `
    <h2>Work Order Status Update</h2>
    <p>Work order <strong>#${workOrderNumber}</strong> for <strong>${clientName}</strong> has been updated.</p>
    <p><strong>New Status:</strong> ${newStatus}</p>
    <br>
    <p>Login to your dashboard to view more details.</p>
    <br>
    <p>UCQAT PPW Team</p>
  `;

  return sendEmail(
    userEmail,
    `Work Order #${workOrderNumber} Status Changed to ${newStatus}`,
    htmlContent,
  );
};

// Send Work Order Created Email
const sendWorkOrderCreatedEmail = async (
  userEmail,
  workOrderNumber,
  clientName,
) => {
  const htmlContent = `
    <h2>New Work Order Created</h2>
    <p>A new work order has been created in the system.</p>
    <p><strong>Work Order #:</strong> ${workOrderNumber}</p>
    <p><strong>Client:</strong> ${clientName}</p>
    <br>
    <p>Log in to your dashboard to view full details.</p>
    <br>
    <p>UCQAT PPW Team</p>
  `;

  return sendEmail(
    userEmail,
    `New Work Order #${workOrderNumber} Created`,
    htmlContent,
  );
};

module.exports = {
  sendEmail,
  sendDeletionVerificationEmail,
  verifyDeletionCode,
  sendStatusUpdateEmail,
  sendWorkOrderCreatedEmail,
  generateVerificationCode,
};
