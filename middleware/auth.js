const crypto = require('crypto');

const COOKIE_NAME = 'hader_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error('SESSION_SECRET is missing or too short (minimum 16 characters).');
  }
  return secret;
}

function sha256Buffer(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

/**
 * Verifies the submitted password against ADMIN_PASSWORD using constant-time comparison.
 */
function verifyAdminPassword(candidatePassword) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || typeof candidatePassword !== 'string' || !candidatePassword) {
    return false;
  }

  const candidateHash = sha256Buffer(candidatePassword);
  const configuredHash = sha256Buffer(configuredPassword);
  return crypto.timingSafeEqual(candidateHash, configuredHash);
}

/**
 * Creates an HMAC-SHA256 signed stateless session token for admin authentication.
 */
function createSessionToken() {
  const secret = getSessionSecret();
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies the signed session token signature and expiration.
 */
function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) return false;

  let secret;
  try {
    secret = getSessionSecret();
  } catch {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSignature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (payload.role !== 'admin') return false;
    if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

function getCookieOptions(req) {
  const isHttps =
    req.secure ||
    (typeof req.headers['x-forwarded-proto'] === 'string' &&
      req.headers['x-forwarded-proto'].split(',')[0].trim() === 'https');

  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && isHttps,
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

function setAuthCookie(req, res, token) {
  res.cookie(COOKIE_NAME, token, getCookieOptions(req));
}

function clearAuthCookie(req, res) {
  const options = getCookieOptions(req);
  delete options.maxAge;
  res.clearCookie(COOKIE_NAME, options);
}

/**
 * Express middleware that guards all admin routes.
 */
function requireAdmin(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!verifySessionToken(token)) {
    return res.status(401).json({ error: 'غير مصرح بالوصول. يرجى تسجيل الدخول أولاً.' });
  }
  return next();
}

module.exports = {
  COOKIE_NAME,
  verifyAdminPassword,
  createSessionToken,
  verifySessionToken,
  setAuthCookie,
  clearAuthCookie,
  requireAdmin,
};
