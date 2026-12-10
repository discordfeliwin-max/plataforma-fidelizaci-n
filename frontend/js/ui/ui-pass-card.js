// ============================================================================
// ARCHIVO: frontend/js/ui/ui-pass-card.js
// DESCRIPCIÓN: Renderizado exclusivo del DOM para la tarjeta digital del cliente
// ============================================================================

import { calculateLoyaltyState } from '../domain/loyalty-rules.js';
import { getBusinessInitials } from '../domain/brand-theme.js';
import { renderPassQrCode } from '../core/qr-generator.js';

/**
 * Muestra u oculta la vista de la tarjeta digital
 */
export function togglePassCardView(visible) {
  const section = document.getElementById('view-pass-card');
  if (!section) return;
  section.classList.toggle('hidden', !visible);
}

/**
 * Pinta todos los datos de la tarjeta digital del cliente
 */
export function renderPassCard(passData) {
  if (!passData || !passData.business) return;

  const { business, customer } = passData;
  const loyalty = calculateLoyaltyState(passData.current_stamps, business.stamps_required);

  // 1. Encabezado y logo del comercio
  const nameEl = document.getElementById('card-business-name');
  const customerEl = document.getElementById('card-customer-name');
  const logoEl = document.getElementById('card-logo');
  const stripEl = document.getElementById('card-strip-img');

  if (nameEl) nameEl.textContent = business.name;
  if (customerEl) customerEl.textContent = customer?.full_name || 'Cliente';

  if (logoEl) {
    if (business.logo_url) {
      logoEl.innerHTML = `<img src="${business.logo_url}" alt="${business.name}" class="brand-logo" />`;
    } else {
      logoEl.textContent = getBusinessInitials(business.name);
    }
  }

  if (stripEl) {
    if (business.strip_url) {
      stripEl.src = business.strip_url;
      stripEl.classList.remove('hidden');
    } else {
      stripEl.classList.add('hidden');
    }
  }

  // 2. Contador, premio y mensaje de estado
  const counterEl = document.getElementById('card-stamps-counter');
  const rewardEl = document.getElementById('card-reward-title');
  const statusEl = document.getElementById('card-status-message');
  const progressEl = document.getElementById('card-progress-fill');

  if (counterEl) {
    counterEl.textContent = `${loyalty.currentStamps} / ${loyalty.stampsRequired}`;
  }
  if (rewardEl) {
    rewardEl.textContent = business.reward_title;
  }
  if (statusEl) {
    statusEl.textContent = loyalty.statusMessage;
  }
  if (progressEl) {
    progressEl.style.width = `${loyalty.progressPercent}%`;
  }

  // 3. Cuadrícula visual de sellos
  const gridEl = document.getElementById('card-stamps-grid');
  if (gridEl) {
    gridEl.innerHTML = loyalty.slots
      .map((slot) => {
        const filledClass = slot.filled ? 'filled' : '';
        const icon = slot.filled ? '★' : slot.isRewardSlot ? '🎁' : slot.number;
        return `<div class="stamp-slot ${filledClass}">${icon}</div>`;
      })
      .join('');
  }

  // 4. Código QR y serial legible
  const qrContainer = document.getElementById('card-qr-container');
  const serialEl = document.getElementById('card-serial-text');

  if (serialEl) serialEl.textContent = passData.serial_number;
  if (qrContainer) {
    renderPassQrCode(qrContainer, passData.serial_number);
  }
}

/**
 * Conecta los botones de refrescar, descargar Wallet y cambiar de tarjeta
 */
export function bindPassCardActions({ onRefresh, onWalletClick, onSwitchAccount }) {
  const refreshBtn = document.getElementById('btn-refresh-pass');
  const appleBtn = document.getElementById('btn-apple-wallet');
  const googleBtn = document.getElementById('btn-google-wallet');
  const switchBtn = document.getElementById('btn-switch-pass');

  if (refreshBtn && onRefresh) {
    refreshBtn.addEventListener('click', onRefresh);
  }
  if (appleBtn && onWalletClick) {
    appleBtn.addEventListener('click', () => onWalletClick('apple'));
  }
  if (googleBtn && onWalletClick) {
    googleBtn.addEventListener('click', () => onWalletClick('google'));
  }
  if (switchBtn && onSwitchAccount) {
    switchBtn.addEventListener('click', onSwitchAccount);
  }
}
