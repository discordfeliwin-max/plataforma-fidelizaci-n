// ============================================================================
// ARCHIVO: backend/controllers/pass.controller.js
// DESCRIPCIÓN: Controlador HTTP para datos públicos del comercio y pases de cliente
// ============================================================================

const {
  getActiveBusinessBySlug,
  registerOrRetrievePass,
  getPassBySerial
} = require('../services/customer.service');

const {
  buildAppleWalletPayload,
  buildGoogleWalletPayload
} = require('../services/wallet.service');

/**
 * GET /api/public/business/:slug
 * Devuelve la identidad visual y reglas del comercio para pintar el onboarding
 */
async function getPublicBusiness(req, res, next) {
  try {
    const slug = req.params.slug || 'mi-comercio';
    const business = await getActiveBusinessBySlug(slug);

    res.json({
      ok: true,
      business: {
        id: business.id,
        slug: business.slug,
        name: business.name,
        reward_title: business.reward_title,
        stamps_required: business.stamps_required,
        primary_color: business.primary_color,
        secondary_color: business.secondary_color,
        text_color: business.text_color,
        logo_url: business.logo_url,
        strip_url: business.strip_url
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/public/passes/register
 * Registra al cliente o devuelve su tarjeta existente
 */
async function registerPass(req, res, next) {
  try {
    const passData = await registerOrRetrievePass(req.validatedBody);

    res.status(201).json({
      ok: true,
      pass: passData
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/public/passes/:serial_number
 * Consulta el estado actualizado de sellos de una tarjeta
 */
async function getPassDetails(req, res, next) {
  try {
    const { serial_number } = req.validatedParams;
    const passData = await getPassBySerial(serial_number);

    res.json({
      ok: true,
      pass: passData
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/public/passes/:serial_number/wallet/:provider
 * Genera la estructura oficial para Apple Wallet o Google Wallet
 */
async function getWalletPass(req, res, next) {
  try {
    const { serial_number } = req.validatedParams;
    const provider = (req.params.provider || '').toLowerCase();

    if (provider === 'apple') {
      const result = await buildAppleWalletPayload(serial_number);
      return res.json({ ok: true, wallet: result });
    }

    if (provider === 'google') {
      const result = await buildGoogleWalletPayload(serial_number);
      return res.json({ ok: true, wallet: result });
    }

    return res.status(400).json({
      ok: false,
      error: 'Proveedor de billetera no soportado. Usa apple o google.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicBusiness,
  registerPass,
  getPassDetails,
  getWalletPass
};
