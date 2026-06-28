/**
 * Console SMS Provider — Development Mode
 * Logs OTP to the backend terminal instead of sending a real SMS.
 */
const consoleProvider = {
  name: 'Console (Development)',

  /**
   * @param {string} mobileNumber - 10-digit Indian mobile number
   * @param {string} otp - The OTP code to "send"
   * @returns {Promise<boolean>}
   */
  async send(mobileNumber, otp) {
    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║     💬  DEV MODE — OTP INTERCEPTED       ║');
    console.log('╠══════════════════════════════════════════╣');
    console.log(`║  📱  To:   +91 ${mobileNumber}              ║`);
    console.log(`║  🔑  OTP:  ${otp}                         ║`);
    console.log('╚══════════════════════════════════════════╝\n');
    return true;
  },
};

export default consoleProvider;
