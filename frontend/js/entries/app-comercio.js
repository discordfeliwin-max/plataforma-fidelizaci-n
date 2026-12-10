// ============================================================================
// ARCHIVO: frontend/js/entries/app-comercio.js
// DESCRIPCIÓN: Orquestador principal de la vista de Cajero y Administrador
// ============================================================================

import { getCurrentBusinessSlug, UI_CONFIG } from '../core/config.js';
import { apiClient } from '../core/api-client.js';
import {
  saveStaffSession,
  getStaffSession,
  clearStaffSession
} from '../core/storage.js';
import { applyBusinessTheme } from '../domain/brand-theme.js';
import {
  toggleStaffViews,
  bindPinKeypad,
  bindStaffLogout
} from '../ui/ui-staff-auth.js';
import {
  renderScannedCustomer,
  clearScannedCustomer,
  stopQrCamera,
  bindScannerControls
} from '../ui/ui-scanner.js';
import {
  renderAdminMetrics,
  populateBusinessForm,
  bindAdminForm
} from '../ui/ui-admin.js';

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
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

async function loadAdminData() {
  try {
    const res = await apiClient.get('/admin/metrics', true);
    renderAdminMetrics(res);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function switchWorkspaceTab(tabName) {
  const scannerPanel = document.getElementById('panel-scanner');
  const adminPanel = document.getElementById('panel-admin');
  const scannerTabBtn = document.getElementById('tab-btn-scanner');
  const adminTabBtn = document.getElementById('tab-btn-admin');

  const isAdminTab = tabName === 'admin';
  if (scannerPanel) scannerPanel.classList.toggle('hidden', isAdminTab);
  if (adminPanel) adminPanel.classList.toggle('hidden', !isAdminTab);
  if (scannerTabBtn) scannerTabBtn.classList.toggle('active', !isAdminTab);
  if (adminTabBtn) adminTabBtn.classList.toggle('active', isAdminTab);

  if (isAdminTab) {
    stopQrCamera();
    loadAdminData();
  }
}

function bindWorkspaceTabs() {
  const scannerTabBtn = document.getElementById('tab-btn-scanner');
  const adminTabBtn = document.getElementById('tab-btn-admin');

  if (scannerTabBtn) {
    scannerTabBtn.addEventListener('click', () => switchWorkspaceTab('scanner'));
  }
  if (adminTabBtn) {
    adminTabBtn.addEventListener('click', () => switchWorkspaceTab('admin'));
  }
}

function enterWorkspace(session) {
  if (session?.business) {
    applyBusinessTheme(session.business);
    populateBusinessForm(session.business);
    const titleEl = document.getElementById('workspace-business-name');
    if (titleEl) titleEl.textContent = session.business.name;
  }
  toggleStaffViews(true, session);
  switchWorkspaceTab('scanner');
}

async function handlePinSubmit(pin) {
  try {
    const slug = getCurrentBusinessSlug();
    const res = await apiClient.post('/staff/login', {
      business_slug: slug,
      pin
    });

    const session = {
      token: res.token,
      staff: res.staff,
      business: res.business
    };

    saveStaffSession(session);
    enterWorkspace(session);
    showToast(`Bienvenido, ${res.staff.name}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleCodeDetected(serialNumber) {
  try {
    const res = await apiClient.get(`/staff/passes/${encodeURIComponent(serialNumber)}`, true);
    renderScannedCustomer(res.pass);
    showToast('Tarjeta encontrada', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleTransactionAction(serialNumber, type, amount) {
  try {
    const res = await apiClient.post(
      '/staff/transactions',
      { serial_number: serialNumber, type, amount },
      true
    );

    renderScannedCustomer(res.pass);
    const msg =
      type === 'redeem'
        ? '¡Premio canjeado con éxito!'
        : `¡+${amount} sello(s) acreditado(s)!`;
    showToast(msg, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSaveBusiness(updates) {
  try {
    const res = await apiClient.put('/admin/business', updates, true);
    const currentSession = getStaffSession();
    if (currentSession) {
      currentSession.business = res.business;
      saveStaffSession(currentSession);
    }
    applyBusinessTheme(res.business);
    const titleEl = document.getElementById('workspace-business-name');
    if (titleEl) titleEl.textContent = res.business.name;
    showToast('Configuración de marca guardada', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleLogout() {
  await stopQrCamera();
  clearScannedCustomer();
  clearStaffSession();
  toggleStaffViews(false);
  showToast('Sesión cerrada', 'info');
}

function initComercioApp() {
  registerServiceWorker();
  bindPinKeypad(handlePinSubmit);
  bindStaffLogout(handleLogout);
  bindWorkspaceTabs();
  bindScannerControls({
    onCodeDetected: handleCodeDetected,
    onTransactionAction: handleTransactionAction,
    onCameraError: (msg) => showToast(msg, 'error')
  });
  bindAdminForm(handleSaveBusiness);

  const existingSession = getStaffSession();
  if (existingSession && existingSession.token) {
    enterWorkspace(existingSession);
  } else {
    toggleStaffViews(false);
  }
}

document.addEventListener('DOMContentLoaded', initComercioApp);
