// ============================================================================
// ARCHIVO: frontend/js/ui/ui-onboarding.js
// DESCRIPCIÓN: Control exclusivo del DOM para la pantalla de registro del cliente
// ============================================================================

import { getBusinessInitials } from '../domain/brand-theme.js';

/**
 * Rellena el encabezado del onboarding con el nombre, logo y premio del comercio
 */
export function renderOnboardingHeader(business) {
  const nameEl = document.getElementById('onboarding-business-name');
  const rewardEl = document.getElementById('onboarding-reward-text');
  const logoContainer = document.getElementById('onboarding-logo');

  if (nameEl) {
    nameEl.textContent = business.name || 'Programa de Fidelización';
  }

  if (rewardEl) {
    const required = business.stamps_required || 8;
    rewardEl.textContent = `Junta ${required} sellos y gana: ${business.reward_title}`;
  }

  if (logoContainer) {
    if (business.logo_url) {
      logoContainer.innerHTML = `<img src="${business.logo_url}" alt="${business.name}" class="brand-logo" />`;
    } else {
      logoContainer.textContent = getBusinessInitials(business.name);
    }
  }
}

/**
 * Muestra u oculta la vista de registro rápido
 */
export function toggleOnboardingView(visible) {
  const section = document.getElementById('view-onboarding');
  if (!section) return;
  section.classList.toggle('hidden', !visible);
}

/**
 * Conecta el formulario de registro y entrega los datos limpios al callback
 */
export function bindOnboardingForm(onSubmitCallback) {
  const form = document.getElementById('form-register-pass');
  const submitBtn = document.getElementById('btn-register-submit');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const fullName = document.getElementById('input-full-name')?.value.trim() || '';
    const phone = document.getElementById('input-phone')?.value.trim() || '';
    const email = document.getElementById('input-email')?.value.trim() || '';
    const birthDate = document.getElementById('input-birth-date')?.value.trim() || '';

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Generando tu tarjeta...';
    }

    try {
      await onSubmitCallback({
        full_name: fullName,
        phone,
        email,
        birth_date: birthDate
      });
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Obtener mi Tarjeta Digital';
      }
    }
  });
}
