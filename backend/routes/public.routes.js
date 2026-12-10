// ============================================================================
// ARCHIVO: backend/routes/public.routes.js
// DESCRIPCIÓN: Definición de endpoints públicos para clientes finales
// ============================================================================

const express = require('express');
const router = express.Router();

const { registerLimiter } = require('../middlewares/rate-limiter');
const {
  validateRegisterCustomer,
  validateSerialParam
} = require('../validators/pass.validator');
const {
  getPublicBusiness,
  registerPass,
  getPassDetails,
  getWalletPass
} = require('../controllers/pass.controller');

// Obtener configuración visual y premio de un comercio por su slug
router.get('/business/:slug', getPublicBusiness);

// Registrar nuevo cliente o recuperar su tarjeta digital existente
router.post(
  '/passes/register',
  registerLimiter,
  validateRegisterCustomer,
  registerPass
);

// Consultar el estado actualizado de sellos de una tarjeta por su serial
router.get(
  '/passes/:serial_number',
  validateSerialParam,
  getPassDetails
);

// Obtener estructura oficial de pase para Apple Wallet o Google Wallet
router.get(
  '/passes/:serial_number/wallet/:provider',
  validateSerialParam,
  getWalletPass
);

module.exports = router;
