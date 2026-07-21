import nodemailer from 'nodemailer';

let transporter = null;

/**
 * Send OTP via Email
 * @param {string} email - Recipient email address
 * @param {string} otp - 6-digit OTP code
 * @returns {boolean} - Whether the email was sent successfully
 */
export const sendOTPEmail = async (email, otp) => {
  const htmlContent = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #2d6a4f 0%, #40916c 100%); padding: 32px 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">🌾 KrushiBazaar</h1>
          <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Connecting Farmers & Buyers Across India</p>
        </div>
        
        <!-- Body -->
        <div style="padding: 32px 24px;">
          <p style="color: #374151; font-size: 16px; margin: 0 0 8px;">Hello,</p>
          <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
            Use the following One-Time Password (OTP) to verify your account. This code is valid for <strong>10 minutes</strong>.
          </p>
          
          <!-- OTP Box -->
          <div style="background: #f0fdf4; border: 2px dashed #40916c; border-radius: 12px; padding: 20px; text-align: center; margin: 0 0 24px;">
            <span style="font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #2d6a4f;">${otp}</span>
          </div>
          
          <p style="color: #9ca3af; font-size: 13px; line-height: 1.5; margin: 0;">
            ⚠️ If you did not request this code, please ignore this email. Never share your OTP with anyone.
          </p>
        </div>
        
        <!-- Footer -->
        <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">
            © ${new Date().getFullYear()} KrushiBazaar. All rights reserved.
          </p>
        </div>
      </div>
    `;

  try {
    // If we have EmailJS configured, use their HTTP API (Bypasses Render's Port 465 firewall & DMARC issues)
    if (process.env.EMAILJS_SERVICE_ID) {
      const { default: axios } = await import('axios');
      
      const payload = {
        service_id: process.env.EMAILJS_SERVICE_ID,
        template_id: process.env.EMAILJS_TEMPLATE_ID,
        user_id: process.env.EMAILJS_PUBLIC_KEY,
        accessToken: process.env.EMAILJS_PRIVATE_KEY,
        template_params: {
          to_email: email,
          email: email,
          otp_code: otp
        }
      };

      await axios.post('https://api.emailjs.com/api/v1.0/email/send', payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`✅ OTP email sent to ${email} via EmailJS`);
      return true;
    } 
    
    // Fallback: Local development using Nodemailer + Gmail
    if (!transporter) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    }

    await transporter.sendMail({
      from: `"KrushiBazaar 🌾" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `${otp} is your KrushiBazaar verification code`,
      html: htmlContent,
    });

    console.log(`✅ OTP email sent to ${email} via Nodemailer`);
    return true;

  } catch (error) {
    console.error('❌ Email send error:', error.response?.data || error.message);
    return false;
  }
};
