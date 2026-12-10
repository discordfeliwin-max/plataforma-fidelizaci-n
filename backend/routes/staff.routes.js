// ============================================================================
// ARCHIVO: backend/routes/staff.routes.js
// DESCRIPCIÓN: Definición de endpoints protegidos para cajeros y administradores
// ============================================================================

const express = require('express');
const router = express.Router();

const { pinLimiter } = require('../middlewares/rate-limiter');
const { requireStaff } = require('../middlewares/auth-staff');
const { validateSerialParam } = require('../validators/pass.validator');
const {
  validateStaffLogin,
  validateStampTransaction
} = require('../validators/transaction.validator');
const {
  loginStaff,
  scanPass,
  createTransaction
} = require('../controllers/transaction.controller');

// Iniciar sesión en caja con PIN (protegido contra fuerza bruta)
router.post(
  '/login',
  pinLimiter,
  validateStaffLogin,
  loginStaff
);

// Consultar información del pase escaneado (requiere sesión válida de staff)
router.get(
  '/passes/:serial_number',
  requireStaff,
  validateSerialParam,
  scanPass
);

// Registrar acumulación de sellos o canje de premio (requiere sesión válida)
router.post(
  '/transactions',
  requireStaff,
  validateStampTransaction,
  createTransaction
);

module.exports = router;
