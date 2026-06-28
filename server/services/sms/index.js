import consoleProvider from './providers/consoleProvider.js';

/**
 * SMS Service — Provider Factory
 *
 * Picks the active SMS provider based on the SMS_PROVIDER env variable.
 * Defaults to 'console' (development mode) if not set.
 *
 * ┌─────────────────────────────────────────────────────────────────┐
 * │  To switch providers, set SMS_PROVIDER in your .env file:      │
 * │                                                                 │
 * │    SMS_PROVIDER=console     → Logs OTP to terminal (default)   │
 * │    SMS_PROVIDER=fast2sms   → Uses Fast2SMS API                 │
 * │    SMS_PROVIDER=msg91      → Uses MSG91 API                    │
 * │    SMS_PROVIDER=twilio     → Uses Twilio API                   │
 * └─────────────────────────────────────────────────────────────────┘
 */

// Lazy-loaded provider map — only imports the provider that's actually needed
const providerLoaders = {
  console: () => consoleProvider,
  msg91: async () => (await import('./providers/msg91Provider.js')).default,
  fast2sms: async () => (await import('./providers/fast2smsProvider.js')).default,
  twilio: async () => (await import('./providers/twilioProvider.js')).default,
};

/**
 * Resolves and returns the active SMS provider.
 * @returns {Promise<{ name: string, send: (mobileNumber: string, otp: string) => Promise<boolean> }>}
 */
async function getProvider() {
  const providerKey = (process.env.SMS_PROVIDER || 'console').toLowerCase();
  const loader = providerLoaders[providerKey];

  if (!loader) {
    console.warn(
      `⚠️  Unknown SMS_PROVIDER "${providerKey}". Falling back to console.`
    );
    return consoleProvider;
  }

  return loader();
}

/**
 * Send an OTP via the active SMS provider.
 * @param {string} mobileNumber - 10-digit Indian mobile number
 * @param {string} otp - The OTP code
 * @returns {Promise<boolean>} - Whether the SMS was sent successfully
 */
export const sendOTP = async (mobileNumber, otp) => {
  const provider = await getProvider();
  console.log(`[SMS] Using provider: ${provider.name}`);
  return provider.send(mobileNumber, otp);
};

/**
 * Get the name of the currently active provider (useful for health checks / logging).
 * @returns {Promise<string>}
 */
export const getActiveProviderName = async () => (await getProvider()).name;
