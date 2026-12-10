// ============================================================================
// ARCHIVO: frontend/js/ui/ui-staff-auth.js
// DESCRIPCIÓN: Control exclusivo del DOM para el teclado PIN y sesión de staff
// ============================================================================

import { UI_CONFIG } from '../core/config.js';

let currentPin = '';

/**
 * Actualiza visualmente los 4 a 6 puntos del PIN marcado
 */
function updatePinDots() {
  const dots = document.querySelectorAll('#pin-dots-container .pin-dot');
  dots.forEach((dot, index) => {
    dot.classList.toggle('active', index < currentPin.length);
  });
}

/**
 * Limpia el PIN digitado en pantalla
 */
export function resetPinInput() {
  currentPin = '';
  updatePinDots();
}

/**
 * Alterna entre la pantalla de bloqueo por PIN y el panel operativo del negocio
 */
export function toggleStaffViews(isAuthenticated, session = null) {
  const lockView = document.getElementById('view-staff-login');
  const workspaceView = document.getElementById('view-staff-workspace');
  const staffBadge = document.getElementById('staff-role-badge');
  const adminTabBtn = document.getElementById('tab-btn-admin');

  if (lockView) lockView.classList.toggle('hidden', isAuthenticated);
  if (workspaceView) workspaceView.classList.toggle('hidden', !isAuthenticated);

  if (isAuthenticated && session?.staff) {
    const roleLabel = session.staff.role === 'admin' ? 'Admin' : 'Cajero';
    if (staffBadge) {
      staffBadge.textContent = `${session.staff.name} (${roleLabel})`;
    }
    if (adminTabBtn) {
      adminTabBtn.classList.toggle('hidden', session.staff.role !== 'admin');
    }
  }
}

/**
 * Conecta los botones numéricos, borrar y entrar del teclado PIN
 */
export function bindPinKeypad(onPinSubmitCallback) {
  const keypad = document.getElementById('pin-keypad-grid');
  if (!keypad) return;

  keypad.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-key]');
    if (!btn) return;

    const key = btn.dataset.key;

    if (key === 'clear') {
      resetPinInput();
      return;
    }

    if (key === 'enter') {
      if (currentPin.length < UI_CONFIG.MIN_PIN_LENGTH) return;
      const pinToVerify = currentPin;
      resetPinInput();
      await onPinSubmitCallback(pinToVerify);
      return;
    }

    if (/^\d$/.test(key) && currentPin.length < UI_CONFIG.MAX_PIN_LENGTH) {
      currentPin += key;
      updatePinDots();

      // Auto-enviar al completar los 4 dígitos estándar para agilizar en caja
      if (currentPin.length === UI_CONFIG.MIN_PIN_LENGTH) {
        const pinToVerify = currentPin;
        resetPinInput();
        await onPinSubmitCallback(pinToVerify);
      }
    }
  });
}

/**
 * Conecta el botón de cerrar sesión / bloquear caja
 */
export function bindStaffLogout(onLogoutCallback) {
  const logoutBtn = document.getElementById('btn-staff-logout');
  if (logoutBtn && onLogoutCallback) {
    logoutBtn.addEventListener('click', onLogoutCallback);
  }
}
