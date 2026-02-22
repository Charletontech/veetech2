const sgMail = require("@sendgrid/mail");

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

exports.sendEmail = async (to, subject, html) => {
  try {
    const msg = {
      to,
      from: {
        email: process.env.FROM_EMAIL,
        name: process.env.FROM_NAME,
      },
      subject,
      html,
    };

    await sgMail.send(msg);
    console.log(`✅ Email sent to ${to}`);
  } catch (error) {
    console.error("❌ Email send error:", error);
    throw error;
  }
};

exports.sendVerificationEmail = async (email, name, token) => {
  const verificationLink = `${process.env.FRONTEND_URL}/views/verify-email.html?token=${token}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #13a4ec;">Welcome to VeeTech, ${name}!</h2>
        <p>Thank you for registering. Please verify your email address to complete your registration.</p>
        <p style="margin: 30px 0;">
          <a href="${verificationLink}" style="background-color: #13a4ec; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
            Verify Email
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">Or copy this link: ${verificationLink}</p>
        <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
      </div>
    </body>
    </html>
  `;

  await this.sendEmail(email, "Verify Your Email - VeeTech", html);
};

exports.sendPasswordResetEmail = async (email, name, token) => {
  const resetLink = `${process.env.FRONTEND_URL}/views/reset-password.html?token=${token}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>You requested to reset your password. Click the button below:</p>
        <p style="margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #13a4ec; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">This link expires in 1 hour.</p>
        <p style="color: #666; font-size: 14px;">This link expires in 1 hour.</p>
      </div>
    </body>
    </html>
  `;

  await exports.sendEmail(email, "Password Reset Request - VeeTech", html);
};
