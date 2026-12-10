// ============================================================================
// ARCHIVO: backend/validators/pass.validator.js
// DESCRIPCIÓN: Validación estricta con Zod para registro y consulta de pases
// ============================================================================

const { z } = require('zod');

const registerCustomerSchema = z.object({
  business_slug: z
    .string()
    .trim()
    .min(2, 'El identificador del comercio es obligatorio')
    .max(80)
    .default('mi-comercio'),
  full_name: z
    .string({ required_error: 'El nombre completo es obligatorio' })
    .trim()
    .min(2, 'Escribe al menos 2 caracteres en tu nombre')
    .max(120, 'El nombre es demasiado largo'),
  phone: z
    .string({ required_error: 'El número de celular es obligatorio' })
    .trim()
    .transform((val) => val.replace(/[\s\-()]/g, ''))
    .refine((val) => /^\+?\d{7,15}$/.test(val), {
      message: 'Ingresa un número de celular válido (7 a 15 dígitos)'
    }),
  email: z
    .string()
    .trim()
    .email('El correo electrónico no tiene un formato válido')
    .max(160)
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? undefined : val)),
  birth_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato AAAA-MM-DD')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? undefined : val)),
  wallet_provider: z
    .enum(['pwa', 'apple', 'google'])
    .optional()
    .default('pwa')
});

const serialParamSchema = z.object({
  serial_number: z
    .string()
    .trim()
    .min(6, 'Código de pase inválido')
    .max(64, 'Código de pase inválido')
});

function validateRegisterCustomer(req, res, next) {
  try {
    req.validatedBody = registerCustomerSchema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
}

function validateSerialParam(req, res, next) {
  try {
    req.validatedParams = serialParamSchema.parse(req.params);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  validateRegisterCustomer,
  validateSerialParam
};

