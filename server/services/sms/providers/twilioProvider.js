/**
 * Twilio SMS Provider
 *
 * Required env vars:
 *   TWILIO_ACCOUNT_SID
 *   TWILIO_AUTH_TOKEN
 *   TWILIO_PHONE_NUMBER   (e.g. +1234567890)
 *
 * Sign up at https://www.twilio.com for free trial credits.
 */
const twilioProvider = {
  name: 'Twilio',

  /**
   * @param {string} mobileNumber - 10-digit Indian mobile number
   * @param {string} otp - The OTP code to send
   * @returns {Promise<boolean>}
   */
  async send(mobileNumber, otp) {
    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
      console.error('[Twilio] Missing credentials (ACCOUNT_SID / AUTH_TOKEN / PHONE_NUMBER).');
      return false;
    }

    try {
      const axios = (await import('axios')).default;
      const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;

      const params = new URLSearchParams();
      params.append('To', `+91${mobileNumber}`);
      params.append('From', TWILIO_PHONE_NUMBER);
      params.append('Body', `Your KrushiBazaar OTP is: ${otp}. Valid for 10 minutes. Do not share with anyone.`);

      const response = await axios.post(url, params, {
        auth: {
          username: TWILIO_ACCOUNT_SID,
          password: TWILIO_AUTH_TOKEN,
        },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      if (response.data && response.data.sid) {
        console.log(`[Twilio] OTP sent to +91${mobileNumber} (SID: ${response.data.sid})`);
        return true;
      }

      console.error('[Twilio] Unexpected response:', response.data);
      return false;
    } catch (error) {
      console.error('[Twilio] Failed:', error.response?.data || error.message);
      return false;
    }
  },
};

export default twilioProvider;
