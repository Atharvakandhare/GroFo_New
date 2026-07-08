/**
 * OTP Service — Mock implementation for development.
 *
 * To switch to a real provider (Twilio, AWS SNS, SendGrid, etc.):
 *   1. Install the provider SDK.
 *   2. Replace the `sendOtp` function body below.
 *   3. Remove `otp` from the API response in auth.controller.js.
 */

/**
 * Generates a 6-digit numeric OTP string.
 * @returns {string}
 */
export const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Sends OTP to the given phone number.
 * (MOCK) Logs to console and returns — does NOT make a real network call.
 *
 * @param {string} phone
 * @param {string} otp
 */
export const sendOtp = async (phone, otp) => {
  console.log(`[OTP SERVICE] Sending OTP ${otp} to phone ${phone}`);
  // TODO: Replace with real provider call, e.g.:
  // await twilioClient.messages.create({ to: phone, from: TWILIO_NUMBER, body: `Your OTP is ${otp}` });
};
