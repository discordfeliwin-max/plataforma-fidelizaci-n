// ============================================================================
// ARCHIVO: backend/middlewares/rate-limiter.js
// DESCRIPCIÓN: Protección contra fuerza bruta en PIN y abuso de endpoints públicos
// ============================================================================

const rateLimit = require('express-rate-limit');

// 1. Limitador estricto para intentos de PIN (cajero / admin)
const pinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Ventana de 15 minutos
  max: 8, // Máximo 8 intentos por IP cada 15 minutos
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Demasiados intentos de PIN fallidos. Por seguridad, espera 15 minutos.'
  }
});

// 2. Limitador moderado para registro público de nuevos clientes
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // Ventana de 1 hora
  max: 25, // Máximo 25 registros por IP por hora
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Se alcanzó el límite de registros desde esta red. Intenta más tarde.'
  }
});

// 3. Limitador general para el resto de la API
const generalApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // Ventana de 1 minuto
  max: 120, // Máximo 120 peticiones por minuto por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Estás enviando demasiadas peticiones. Espera un momento.'
  }
});

module.exports = {
  pinLimiter,
  registerLimiter,
  generalApiLimiter
};
