// ============================================================================
// ARCHIVO: backend/controllers/business.controller.js
// DESCRIPCIÓN: Controlador HTTP para configuración de marca y métricas de admin
// ============================================================================

const {
  updateBusinessSettings,
  getBusinessMetrics
} = require('../services/business.service');

/**
 * PUT /api/admin/business
 * Actualiza los colores, logo, premio y meta de sellos del comercio del admin
 */
async function updateBusiness(req, res, next) {
  try {
    const businessId = req.staff.business_id;
    const updatedBusiness = await updateBusinessSettings(businessId, req.validatedBody);

    res.json({
      ok: true,
      business: {
        id: updatedBusiness.id,
        slug: updatedBusiness.slug,
        name: updatedBusiness.name,
        reward_title: updatedBusiness.reward_title,
        stamps_required: updatedBusiness.stamps_required,
        primary_color: updatedBusiness.primary_color,
        secondary_color: updatedBusiness.secondary_color,
        text_color: updatedBusiness.text_color,
        logo_url: updatedBusiness.logo_url,
        strip_url: updatedBusiness.strip_url
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/metrics
 * Devuelve los indicadores de retención e historial reciente del comercio
 */
async function getMetrics(req, res, next) {
  try {
    const businessId = req.staff.business_id;
    const metrics = await getBusinessMetrics(businessId);

    res.json({
      ok: true,
      ...metrics
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  updateBusiness,
  getMetrics
};
