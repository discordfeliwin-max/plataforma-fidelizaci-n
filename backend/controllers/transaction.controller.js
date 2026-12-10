// ============================================================================
// ARCHIVO: backend/controllers/transaction.controller.js
// DESCRIPCIÓN: Controlador HTTP para login por PIN, escaneo de QR y sellos/canjes
// ============================================================================

const { getPassBySerial } = require('../services/customer.service');
const {
  authenticateStaffByPin,
  executeStampTransaction
} = require('../services/loyalty.service');

/**
 * POST /api/staff/login
 * Valida el PIN del cajero o administrador y devuelve el token de sesión
 */
async function loginStaff(req, res, next) {
  try {
    const authResult = await authenticateStaffByPin(req.validatedBody);

    res.json({
      ok: true,
      ...authResult
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/staff/passes/:serial_number
 * Consulta el pase escaneado por el cajero verificando que sea de su comercio
 */
async function scanPass(req, res, next) {
  try {
    const { serial_number } = req.validatedParams;
    const passData = await getPassBySerial(serial_number);

    if (passData.business.id !== req.staff.business_id) {
      return res.status(403).json({
        ok: false,
        error: 'Esta tarjeta pertenece a otro comercio.'
      });
    }

    res.json({
      ok: true,
      pass: passData
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/staff/transactions
 * Suma sellos (earn) o canjea el premio (redeem) en la tarjeta escaneada
 */
async function createTransaction(req, res, next) {
  try {
    const { serial_number, type, amount, note } = req.validatedBody;

    const result = await executeStampTransaction({
      serial_number,
      staff_id: req.staff.staff_id,
      business_id: req.staff.business_id,
      type,
      amount,
      note
    });

    res.status(201).json({
      ok: true,
      ...result
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  loginStaff,
  scanPass,
  createTransaction
};
