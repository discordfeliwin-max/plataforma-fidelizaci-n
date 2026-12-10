// ============================================================================
// ARCHIVO: backend/services/loyalty.service.js
// DESCRIPCIÓN: Autenticación por PIN de staff y transacciones atómicas de sellos
// ============================================================================

const supabase = require('../config/database');
const { signStaffToken } = require('../middlewares/auth-staff');
const { getActiveBusinessBySlug, getPassBySerial } = require('./customer.service');

/**
 * Valida el PIN de un cajero o administrador y emite su token de sesión
 */
async function authenticateStaffByPin({ business_slug, pin }) {
  const business = await getActiveBusinessBySlug(business_slug);

  const { data: staff, error } = await supabase
    .from('staff_users')
    .select('id, business_id, name, role, active')
    .eq('business_id', business.id)
    .eq('pin_hash', pin)
    .eq('active', true)
    .maybeSingle();

  if (error || !staff) {
    const err = new Error('PIN incorrecto o usuario inactivo');
    err.statusCode = 401;
    throw err;
  }

  const token = signStaffToken({
    staff_id: staff.id,
    business_id: business.id,
    business_slug: business.slug,
    name: staff.name,
    role: staff.role
  });

  return {
    token,
    staff: {
      id: staff.id,
      name: staff.name,
      role: staff.role
    },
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
  };
}

/**
 * Ejecuta la función atómica RPC en PostgreSQL para sumar sellos o canjear premio
 */
async function executeStampTransaction({ serial_number, staff_id, business_id, type, amount, note }) {
  // 1. Verificar que el pase pertenezca al mismo comercio del cajero autenticado
  const currentPass = await getPassBySerial(serial_number);

  if (currentPass.business.id !== business_id) {
    const err = new Error('Esta tarjeta pertenece a otro comercio');
    err.statusCode = 403;
    throw err;
  }

  // 2. Llamar a la función atómica definida en schema.sql
  const { data, error } = await supabase.rpc('process_loyalty_transaction', {
    p_serial_number: serial_number,
    p_staff_id: staff_id,
    p_type: type,
    p_amount: amount,
    p_note: note || (type === 'redeem' ? 'Canje de premio en caja' : `Acumulación de ${amount} sello(s)`)
  });

  if (error) {
    const err = new Error(error.message || 'No se pudo procesar el movimiento de sellos');
    err.statusCode = 400;
    throw err;
  }

  // 3. Devolver el pase actualizado completo para refrescar la pantalla del cajero
  const updatedPass = await getPassBySerial(serial_number);

  return {
    transaction_summary: data,
    pass: updatedPass
  };
}

module.exports = {
  authenticateStaffByPin,
  executeStampTransaction
};
