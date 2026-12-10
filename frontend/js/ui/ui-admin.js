// ============================================================================
// ARCHIVO: frontend/js/ui/ui-admin.js
// DESCRIPCIÓN: Control exclusivo del DOM para métricas y edición de marca Admin
// ============================================================================

import { applyBusinessTheme } from '../domain/brand-theme.js';

/**
 * Rellena las tarjetas KPI y la lista de últimos movimientos en caja
 */
export function renderAdminMetrics(metricsData) {
  if (!metricsData || !metricsData.kpis) return;

  const { kpis, recent_transactions = [] } = metricsData;

  const totalCustEl = document.getElementById('kpi-total-customers');
  const retentionEl = document.getElementById('kpi-retention-rate');
  const stampsEl = document.getElementById('kpi-stamps-issued');
  const rewardsEl = document.getElementById('kpi-rewards-redeemed');

  if (totalCustEl) totalCustEl.textContent = kpis.total_customers ?? 0;
  if (retentionEl) retentionEl.textContent = `${kpis.retention_rate_percent ?? 0}%`;
  if (stampsEl) stampsEl.textContent = kpis.total_stamps_issued ?? 0;
  if (rewardsEl) rewardsEl.textContent = kpis.total_rewards_redeemed ?? 0;

  const txListEl = document.getElementById('admin-tx-list');
  if (!txListEl) return;

  if (recent_transactions.length === 0) {
    txListEl.innerHTML = '<p class="text-muted">Aún no hay movimientos registrados.</p>';
    return;
  }

  txListEl.innerHTML = recent_transactions
    .map((tx) => {
      const isEarn = tx.type === 'earn';
      const deltaLabel = isEarn ? `+${tx.stamps_delta} sello(s)` : `Canje (${tx.stamps_delta})`;
      const deltaClass = isEarn ? 'tx-delta-earn' : 'tx-delta-redeem';
      const dateStr = new Date(tx.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <div class="tx-item">
          <div>
            <strong>${tx.customer_name}</strong>
            <div class="text-muted" style="font-size:0.76rem;">${tx.staff_name} · ${dateStr}</div>
          </div>
          <span class="${deltaClass}">${deltaLabel}</span>
        </div>
      `;
    })
    .join('');
}

/**
 * Carga los datos actuales del negocio en el formulario de configuración
 */
export function populateBusinessForm(business) {
  if (!business) return;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.value = val;
  };

  setVal('admin-business-name', business.name);
  setVal('admin-reward-title', business.reward_title);
  setVal('admin-stamps-required', business.stamps_required);
  setVal('admin-primary-color', business.primary_color || '#18181b');
  setVal('admin-secondary-color', business.secondary_color || '#f59e0b');
  setVal('admin-text-color', business.text_color || '#ffffff');
  setVal('admin-logo-url', business.logo_url || '');
  setVal('admin-strip-url', business.strip_url || '');
}

/**
 * Conecta la vista previa de colores en tiempo real y el guardado del formulario
 */
export function bindAdminForm(onSaveBusinessCallback) {
  const form = document.getElementById('form-admin-business');
  const saveBtn = document.getElementById('btn-save-business');
  if (!form) return;

  // Vista previa instantánea al mover los selectores de color
  ['admin-primary-color', 'admin-secondary-color', 'admin-text-color'].forEach((id) => {
    const input = document.getElementById(id);
    if (input) {
      input.addEventListener('input', () => {
        applyBusinessTheme({
          primary_color: document.getElementById('admin-primary-color')?.value,
          secondary_color: document.getElementById('admin-secondary-color')?.value,
          text_color: document.getElementById('admin-text-color')?.value
        });
      });
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = {
      name: document.getElementById('admin-business-name')?.value.trim(),
      reward_title: document.getElementById('admin-reward-title')?.value.trim(),
      stamps_required: Number(document.getElementById('admin-stamps-required')?.value || 8),
      primary_color: document.getElementById('admin-primary-color')?.value,
      secondary_color: document.getElementById('admin-secondary-color')?.value,
      text_color: document.getElementById('admin-text-color')?.value,
      logo_url: document.getElementById('admin-logo-url')?.value.trim(),
      strip_url: document.getElementById('admin-strip-url')?.value.trim()
    };

    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Guardando cambios...';
    }

    try {
      await onSaveBusinessCallback(payload);
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Guardar Configuración';
      }
    }
  });
}
