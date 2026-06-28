/**
 * MSG91 SMS Provider
 *
 * Required env vars:
 *   MSG91_AUTH_KEY
 *   MSG91_TEMPLATE_ID
 *   MSG91_SENDER_ID  (optional)
 */
const msg91Provider = {
  name: 'MSG91',

  /**
   * @param {string} mobileNumber - 10-digit Indian mobile number
   * @param {string} otp - The OTP code to send
   * @returns {Promise<boolean>}
   */
  async send(mobileNumber, otp) {
    const { MSG91_AUTH_KEY, MSG91_SENDER_ID, MSG91_TEMPLATE_ID } = process.env;

    if (!MSG91_AUTH_KEY) {
      console.error('[MSG91] AUTH_KEY is missing. Cannot send OTP.');
      return false;
    }

    try {
      const axios = (await import('axios')).default;
      const url = 'https://control.msg91.com/api/v5/otp';
      const params = {
        template_id: MSG91_TEMPLATE_ID,
        mobile: `91${mobileNumber}`,
        authkey: MSG91_AUTH_KEY,
        otp,
      };

      if (MSG91_SENDER_ID) {
        params.sender = MSG91_SENDER_ID;
      }

      const response = await axios.post(url, {}, { params });

      if (response.data && response.data.type === 'success') {
        console.log(`[MSG91] OTP sent to +91${mobileNumber}`);
        return true;
      }

      console.error('[MSG91] Unexpected response:', response.data);
      return false;
    } catch (error) {
      console.error('[MSG91] Failed:', error.response?.data || error.message);
      return false;
    }
  },
};

export default msg91Provider;
