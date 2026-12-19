/**
 * SSLCommerz payment gateway integration.
 *
 * Docs: https://developer.sslcommerz.com/doc/v4/
 * - createSession()  -> POST the payment info, receive a hosted checkout URL.
 * - validatePayment() -> server-to-server validation of a callback (never
 *   trust the browser redirect alone).
 *
 * Credentials come from the environment:
 *   SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD,
 *   SSLCOMMERZ_SANDBOX (default: true)
 */

function getConfig() {
  const sandbox = String(process.env.SSLCOMMERZ_SANDBOX || 'true').toLowerCase() !== 'false';
  return {
    storeId: process.env.SSLCOMMERZ_STORE_ID || '',
    storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || '',
    sandbox,
    sessionUrl: sandbox
      ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php',
    validationUrl: sandbox
      ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
      : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php',
  };
}

function isConfigured() {
  const { storeId, storePassword } = getConfig();
  return Boolean(storeId && storePassword);
}

async function postForm(url, fields) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    throw new Error(`Could not reach SSLCommerz (${(err.cause && err.cause.code) || err.message}). Check this server's network access to sandbox.sslcommerz.com.`);
  }
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

/**
 * Creates a hosted checkout session.
 * Returns { gatewayPageUrl, sessionKey }.
 */
async function createSession({ amount, transactionId, customer, productName, callbackBase }) {
  const config = getConfig();
  if (!isConfigured()) throw new Error('SSLCommerz is not configured.');

  const { response, data } = await postForm(config.sessionUrl, {
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: Number(amount).toFixed(2),
    currency: 'BDT',
    tran_id: transactionId,
    success_url: `${callbackBase}/api/payments/sslcommerz/success`,
    fail_url: `${callbackBase}/api/payments/sslcommerz/fail`,
    cancel_url: `${callbackBase}/api/payments/sslcommerz/cancel`,
    ipn_url: `${callbackBase}/api/payments/sslcommerz/ipn`,
    cus_name: customer.name || 'Customer',
    cus_email: customer.email || 'customer@example.com',
    cus_add1: 'N/A',
    cus_city: 'Dhaka',
    cus_country: 'Bangladesh',
    cus_phone: customer.phone || '01700000000',
    shipping_method: 'NO',
    product_name: productName || 'Waste collection service',
    product_category: 'Service',
    product_profile: 'general',
  });

  const gatewayPageUrl = data.GatewayPageURL || (data.gw && data.gw.gatewayPageURL);
  if (!response.ok || data.status !== 'SUCCESS' || !gatewayPageUrl) {
    const reason = data.failedreason || response.statusText || 'Unknown gateway error';
    throw new Error(`SSLCommerz session could not be created: ${reason}`);
  }
  return { gatewayPageUrl, sessionKey: data.sessionkey || '' };
}

/**
 * Validates a callback's val_id directly with SSLCommerz.
 * Returns the gateway payload (status VALID means it is a genuine payment).
 */
async function validatePayment(valId) {
  const config = getConfig();
  if (!isConfigured()) throw new Error('SSLCommerz is not configured.');
  const url =
    `${config.validationUrl}?val_id=${encodeURIComponent(valId)}` +
    `&store_id=${encodeURIComponent(config.storeId)}` +
    `&store_passwd=${encodeURIComponent(config.storePassword)}&format=json`;
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  } catch (err) {
    throw new Error(`Could not reach SSLCommerz (${(err.cause && err.cause.code) || err.message}).`);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`SSLCommerz validation failed (${response.status}).`);
  return data;
}

module.exports = { getConfig, isConfigured, createSession, validatePayment };
