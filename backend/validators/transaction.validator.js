// ============================================================================
// ARCHIVO: backend/validators/transaction.validator.js
// DESCRIPCIÓN: Validación estricta con Zod para login por PIN y sellos/canjes
// ============================================================================

const { z } = require('zod');

const staffLoginSchema = z.object({
  business_slug: z
    .string()
    .trim()
    .min(2, 'El identificador del comercio es obligatorio')
    .max(80)
    .default('mi-comercio'),
  pin: z
    .string({ required_error: 'Ingresa tu PIN de acceso' })
    .trim()
    .regex(/^\d{4,6}$/, 'El PIN debe tener entre 4 y 6 dígitos numéricos')
});

const stampTransactionSchema = z.object({
  serial_number: z
    .string({ required_error: 'El código del pase es obligatorio' })
    .trim()
    .min(6, 'Código de pase inválido')
    .max(64, 'Código de pase inválido'),
  type: z.enum(['earn', 'redeem'], {
    errorMap: () => ({ message: 'El movimiento debe ser acumular (earn) o canjear (redeem)' })
  }),
  amount: z
    .number()
    .int('La cantidad de sellos debe ser un número entero')
    .min(1, 'Mínimo 1 sello por operación')
    .max(20, 'Máximo 20 sellos por operación')
    .optional()
    .default(1),
  note: z
    .string()
    .trim()
    .max(255, 'La nota no puede superar los 255 caracteres')
    .optional()
});

function validateStaffLogin(req, res, next) {
  try {
    req.validatedBody = staffLoginSchema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
}

function validateStampTransaction(req, res, next) {
  try {
    req.validatedBody = stampTransactionSchema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  validateStaffLogin,
  validateStampTransaction
};
