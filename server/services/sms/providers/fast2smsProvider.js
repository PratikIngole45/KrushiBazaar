/**
 * Fast2SMS Provider
 *
 * Required env vars:
 *   FAST2SMS_API_KEY
 *
 * Sign up at https://www.fast2sms.com and get your API key.
 * The free tier supports DLT-route and Quick Transactional SMS.
 */
const fast2smsProvider = {
  name: 'Fast2SMS',

  /**
   * @param {string} mobileNumber - 10-digit Indian mobile number
   * @param {string} otp - The OTP code to send
   * @returns {Promise<boolean>}
   */
  async send(mobileNumber, otp) {
    const { FAST2SMS_API_KEY } = process.env;

    if (!FAST2SMS_API_KEY) {
      console.error('[Fast2SMS] API_KEY is missing. Cannot send OTP.');
      return false;
    }

    try {
      const axios = (await import('axios')).default;
      const response = await axios.post(
        'https://www.fast2sms.com/dev/bulkV2',
        {
          route: 'otp',
          variables_values: otp,
          numbers: mobileNumber,
          flash: '0',
        },
        {
          headers: {
            authorization: FAST2SMS_API_KEY,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data && response.data.return === true) {
        console.log(`[Fast2SMS] OTP sent to +91${mobileNumber}`);
        return true;
      }

      console.error('[Fast2SMS] Unexpected response:', response.data);
      return false;
    } catch (error) {
      console.error('[Fast2SMS] Failed:', error.response?.data || error.message);
      return false;
    }
  },
};

export default fast2smsProvider;
