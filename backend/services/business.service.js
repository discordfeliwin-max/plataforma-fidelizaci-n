// ============================================================================
// ARCHIVO: backend/services/business.service.js
// DESCRIPCIÓN: Configuración de marca del comercio y cálculo de KPIs de retención
// ============================================================================

const supabase = require('../config/database');

/**
 * Actualiza los parámetros de marca y reglas de fidelización de un comercio
 */
async function updateBusinessSettings(businessId, updates) {
  if (!updates || Object.keys(updates).length === 0) {
    const err = new Error('No se enviaron campos para actualizar');
    err.statusCode = 400;
    throw err;
  }

  const { data, error } = await supabase
    .from('businesses')
    .update(updates)
    .eq('id', businessId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`No se pudo actualizar el comercio: ${error?.message || 'Error desconocido'}`);
  }

  return data;
}

/**
 * Calcula los indicadores clave (KPIs) y obtiene los últimos movimientos del comercio
 */
async function getBusinessMetrics(businessId) {
  // 1. Total de clientes inscritos
  const { count: totalCustomers, error: custErr } = await supabase
    .from('customers')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', businessId);

  if (custErr) {
    throw new Error(`Error al contar clientes: ${custErr.message}`);
  }

  // 2. Sumatoria de sellos emitidos, premios canjeados y clientes recurrentes (2+ sellos históricos)
  const { data: passesData, error: passErr } = await supabase
    .from('loyalty_passes')
    .select('current_stamps, total_stamps_earned, total_rewards_redeemed, last_visit_at')
    .eq('business_id', businessId);

  if (passErr) {
    throw new Error(`Error al consultar pases: ${passErr.message}`);
  }

  const passes = passesData || [];
  const totalStampsIssued = passes.reduce((acc, item) => acc + (item.total_stamps_earned || 0), 0);
  const totalRewardsRedeemed = passes.reduce((acc, item) => acc + (item.total_rewards_redeemed || 0), 0);
  const recurringCustomers = passes.filter((item) => (item.total_stamps_earned || 0) >= 2).length;
  const retentionRate =
    totalCustomers && totalCustomers > 0
      ? Math.round((recurringCustomers / totalCustomers) * 100)
      : 0;

  // 3. Últimas 10 transacciones registradas en caja
  const { data: recentTransactions, error: txErr } = await supabase
    .from('stamp_transactions')
    .select(`
      id,
      type,
      stamps_delta,
      note,
      created_at,
      loyalty_passes (
        serial_number,
        customers ( full_name, phone )
      ),
      staff_users ( name )
    `)
    .eq('business_id', businessId)
    .order('created_at', { ascending: false })
    .limit(10);

  if (txErr) {
    throw new Error(`Error al consultar historial: ${txErr.message}`);
  }

  return {
    kpis: {
      total_customers: totalCustomers || 0,
      recurring_customers: recurringCustomers,
      retention_rate_percent: retentionRate,
      total_stamps_issued: totalStampsIssued,
      total_rewards_redeemed: totalRewardsRedeemed
    },
    recent_transactions: (recentTransactions || []).map((tx) => ({
      id: tx.id,
      type: tx.type,
      stamps_delta: tx.stamps_delta,
      note: tx.note,
      created_at: tx.created_at,
      customer_name: tx.loyalty_passes?.customers?.full_name || 'Cliente',
      serial_number: tx.loyalty_passes?.serial_number || '',
      staff_name: tx.staff_users?.name || 'Sistema'
    }))
  };
}

module.exports = {
  updateBusinessSettings,
  getBusinessMetrics
};
