// ============================================================================
// ARCHIVO: frontend/js/entries/app-cliente.js
// DESCRIPCIÓN: Orquestador principal de la vista del cliente (Onboarding + Pase)
// ============================================================================

import { getCurrentBusinessSlug, UI_CONFIG } from '../core/config.js';
import { apiClient } from '../core/api-client.js';
import {
  saveClientPass,
  getSavedPassSerial,
  getCachedClientPass,
  clearClientPass
} from '../core/storage.js';
import { applyBusinessTheme } from '../domain/brand-theme.js';
import {
  renderOnboardingHeader,
  toggleOnboardingView,
  bindOnboardingForm
} from '../ui/ui-onboarding.js';
import {
  renderPassCard,
  togglePassCardView,
  bindPassCardActions
} from '../ui/ui-pass-card.js';

let currentPass = null;
let currentBusiness = null;

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast-notification');
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast show ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;

  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, UI_CONFIG.TOAST_DURATION_MS);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('[PWA] Service Worker no registrado:', err);
    });
  }
}

function displayPass(passData) {
  currentPass = passData;
  currentBusiness = passData.business;
  applyBusinessTheme(passData.business);
  renderPassCard(passData);
  toggleOnboardingView(false);
  togglePassCardView(true);
}

async function loadOnboarding() {
  const slug = getCurrentBusinessSlug();
  togglePassCardView(false);
  toggleOnboardingView(true);

  try {
    const res = await apiClient.get(`/public/business/${encodeURIComponent(slug)}`);
    currentBusiness = res.business;
    applyBusinessTheme(currentBusiness);
    renderOnboardingHeader(currentBusiness);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRegisterSubmit(formValues) {
  try {
    const slug = getCurrentBusinessSlug();
    const res = await apiClient.post('/public/passes/register', {
      business_slug: slug,
      ...formValues
    });

    saveClientPass(res.pass);
    displayPass(res.pass);
    showToast('¡Tu tarjeta digital está lista!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRefreshPass() {
  if (!currentPass?.serial_number) return;
  try {
    const res = await apiClient.get(`/public/passes/${encodeURIComponent(currentPass.serial_number)}`);
    saveClientPass(res.pass);
    displayPass(res.pass);
    showToast('Sellos actualizados', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleWalletDownload(provider) {
  if (!currentPass?.serial_number) return;
  try {
    const res = await apiClient.get(
      `/public/passes/${encodeURIComponent(currentPass.serial_number)}/wallet/${provider}`
    );
    showToast(res.wallet?.message || 'Estructura Wallet generada', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleSwitchAccount() {
  clearClientPass();
  currentPass = null;
  loadOnboarding();
}

async function initClientApp() {
  registerServiceWorker();
  bindOnboardingForm(handleRegisterSubmit);
  bindPassCardActions({
    onRefresh: handleRefreshPass,
    onWalletClick: handleWalletDownload,
    onSwitchAccount: handleSwitchAccount
  });

  const savedSerial = getSavedPassSerial();
  const cachedPass = getCachedClientPass();

  if (cachedPass) {
    displayPass(cachedPass);
  }

  if (savedSerial) {
    try {
      const res = await apiClient.get(`/public/passes/${encodeURIComponent(savedSerial)}`);
      saveClientPass(res.pass);
      displayPass(res.pass);
    } catch (err) {
      if (err.status === 404) {
        clearClientPass();
        await loadOnboarding();
      }
    }
  } else if (!cachedPass) {
    await loadOnboarding();
  }
}

document.addEventListener('DOMContentLoaded', initClientApp);
