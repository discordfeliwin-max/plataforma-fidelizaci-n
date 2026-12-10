    // ============================================================================
// ARCHIVO: backend/services/customer.service.js
// DESCRIPCIÓN: Lógica de negocio para creación de clientes y consulta de pases
// ============================================================================

const crypto = require('crypto');
const supabase = require('../config/database');

/**
 * Genera un código único legible para el QR del pase (ej. PASS-A8F92C1D4E)
 */
function generateSerialNumber() {
  const randomHex = crypto.randomBytes(5).toString('hex').toUpperCase();
  return `PASS-${randomHex}`;
}

/**
 * Busca el comercio activo por su slug
 */
async function getActiveBusinessBySlug(slug) {
  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .single();

  if (error || !data) {
    console.error('🔍 [DEBUG SUPABASE]:', {
      slugBuscado: slug,
      supabaseUrl: process.env.SUPABASE_URL,
      errorReal: error
    });
    const err = new Error(error?.message || 'Comercio no encontrado o inactivo');
    err.statusCode = 404;
    throw err;
  }

  return data;
}

/**
 * Registra un cliente o recupera su tarjeta existente si el celular ya estaba inscrito
 */
async function registerOrRetrievePass(payload) {
  const business = await getActiveBusinessBySlug(payload.business_slug);

  // 1. Verificar si el cliente ya existe por teléfono en este comercio
  let { data: customer } = await supabase
    .from('customers')
    .select('*')
    .eq('business_id', business.id)
    .eq('phone', payload.phone)
    .maybeSingle();

  // 2. Si no existe, crearlo
  if (!customer) {
    const { data: newCustomer, error: createCustomerErr } = await supabase
      .from('customers')
      .insert({
        business_id: business.id,
        full_name: payload.full_name,
        phone: payload.phone,
        email: payload.email || null,
        birth_date: payload.birth_date || null
      })
      .select()
      .single();

    if (createCustomerErr) {
      throw new Error(`No se pudo registrar el cliente: ${createCustomerErr.message}`);
    }
    customer = newCustomer;
  }

  // 3. Buscar si ya tiene pase creado para este comercio
  let { data: pass } = await supabase
    .from('loyalty_passes')
    .select('*')
    .eq('business_id', business.id)
    .eq('customer_id', customer.id)
    .maybeSingle();

  // 4. Si no tiene pase, crearlo con serial único
  if (!pass) {
    const { data: newPass, error: createPassErr } = await supabase
      .from('loyalty_passes')
      .insert({
        business_id: business.id,
        customer_id: customer.id,
        serial_number: generateSerialNumber(),
        wallet_provider: payload.wallet_provider || 'pwa'
      })
      .select()
      .single();

    if (createPassErr) {
      throw new Error(`No se pudo emitir la tarjeta digital: ${createPassErr.message}`);
    }
    pass = newPass;
  }

  return formatPassResponse(pass, customer, business);
}

/**
 * Obtiene toda la información actualizada de una tarjeta por su serial_number
 */
async function getPassBySerial(serialNumber) {
  const { data: pass, error } = await supabase
    .from('loyalty_passes')
    .select(`
      *,
      customers (id, full_name, phone, email, birth_date),
      businesses (id, slug, name, reward_title, stamps_required, primary_color, secondary_color, text_color, logo_url, strip_url)
    `)
    .eq('serial_number', serialNumber)
    .maybeSingle();

  if (error || !pass) {
    const err = new Error('Tarjeta digital no encontrada');
    err.statusCode = 404;
    throw err;
  }

  return formatPassResponse(pass, pass.customers, pass.businesses);
}

/**
 * Estructura uniforme del pase para frontend, cajero y wallets
 */
function formatPassResponse(pass, customer, business) {
  const currentStamps = pass.current_stamps || 0;
  const required = business.stamps_required || 8;

  return {
    serial_number: pass.serial_number,
    current_stamps: currentStamps,
    total_stamps_earned: pass.total_stamps_earned || 0,
    total_rewards_redeemed: pass.total_rewards_redeemed || 0,
    can_redeem: currentStamps >= required,
    stamps_missing: Math.max(0, required - currentStamps),
    last_visit_at: pass.last_visit_at,
    customer: {
      id: customer.id,
      full_name: customer.full_name,
      phone: customer.phone
    },
    business: {
      id: business.id,
      slug: business.slug,
      name: business.name,
      reward_title: business.reward_title,
      stamps_required: required,
      primary_color: business.primary_color,
      secondary_color: business.secondary_color,
      text_color: business.text_color,
      logo_url: business.logo_url,
      strip_url: business.strip_url
    }
  };
}

module.exports = {
  getActiveBusinessBySlug,
  registerOrRetrievePass,
  getPassBySerial
};
