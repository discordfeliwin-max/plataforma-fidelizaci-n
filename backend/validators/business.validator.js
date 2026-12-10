// ============================================================================
// ARCHIVO: backend/validators/business.validator.js
// DESCRIPCIÓN: Validación estricta con Zod para configuración de marca del comercio
// ============================================================================

const { z } = require('zod');

const hexColorRegex = /^#([0-9A-Fa-f]{6})$/;

const updateBusinessSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre del negocio debe tener al menos 2 caracteres')
    .max(120, 'El nombre del negocio es demasiado largo')
    .optional(),
  reward_title: z
    .string()
    .trim()
    .min(3, 'Describe el premio con al menos 3 caracteres')
    .max(160, 'La descripción del premio es demasiado larga')
    .optional(),
  stamps_required: z
    .number()
    .int('La meta de sellos debe ser un número entero')
    .min(2, 'La meta mínima es de 2 sellos')
    .max(30, 'La meta máxima es de 30 sellos')
    .optional(),
  primary_color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'El color principal debe ser un código HEX válido (ej. #18181B)')
    .optional(),
  secondary_color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'El color secundario debe ser un código HEX válido (ej. #F59E0B)')
    .optional(),
  text_color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'El color de texto debe ser un código HEX válido (ej. #FFFFFF)')
    .optional(),
  logo_url: z
    .string()
    .trim()
    .url('La URL del logo no es válida')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? null : val)),
  strip_url: z
    .string()
    .trim()
    .url('La URL de la imagen banner no es válida')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? null : val))
});

function validateUpdateBusiness(req, res, next) {
  try {
    req.validatedBody = updateBusinessSchema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  validateUpdateBusiness
};
