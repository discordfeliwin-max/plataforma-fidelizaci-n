// ============================================================================
// ARCHIVO: backend/routes/admin.routes.js
// DESCRIPCIÓN: Definición de endpoints exclusivos para el rol Administrador
// ============================================================================

const express = require('express');
const router = express.Router();

const { requireAdmin } = require('../middlewares/auth-staff');
const { validateUpdateBusiness } = require('../validators/business.validator');
const {
  updateBusiness,
  getMetrics
} = require('../controllers/business.controller');

// Actualizar colores, logo, premio y meta de sellos (solo Admin)
router.put(
  '/business',
  requireAdmin,
  validateUpdateBusiness,
  updateBusiness
);

// Consultar indicadores de retención e historial reciente (solo Admin)
router.get(
  '/metrics',
  requireAdmin,
  getMetrics
);

module.exports = router;

