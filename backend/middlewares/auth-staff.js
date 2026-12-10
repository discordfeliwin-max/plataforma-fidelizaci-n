// ============================================================================
// ARCHIVO: backend/middlewares/auth-staff.js
// DESCRIPCIÓN: Firma y verificación de tokens de sesión para cajeros y admins
// ============================================================================

const crypto = require('crypto');
require('dotenv').config();

const SECRET = process.env.STAFF_JWT_SECRET || 'fallback_secret_dev_only';

/**
 * Genera un token firmado HMAC-SHA256 con expiración de 12 horas
 */
function signStaffToken(payload) {
  const data = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000
  };
  const encodedPayload = Buffer.from(JSON.stringify(data)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifica que el token no haya sido alterado ni haya expirado
 */
function verifyStaffToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }

  const [encodedPayload, signature] = token.split('.');
  const expectedSignature = crypto
    .createHmac('sha256', SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Middleware: Exige sesión válida de Cajero o Administrador
 */
function requireStaff(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const staffData = verifyStaffToken(token);

  if (!staffData) {
    return res.status(401).json({
      ok: false,
      error: 'Sesión inválida o expirada. Ingresa tu PIN nuevamente.'
    });
  }

  req.staff = staffData;
  next();
}

/**
 * Middleware: Exige estrictamente rol de Administrador
 */
function requireAdmin(req, res, next) {
  requireStaff(req, res, () => {
    if (req.staff.role !== 'admin') {
      return res.status(403).json({
        ok: false,
        error: 'Acceso denegado. Se requieren permisos de Administrador.'
      });
    }
    next();
  });
}

module.exports = {
  signStaffToken,
  verifyStaffToken,
  requireStaff,
  requireAdmin
};
