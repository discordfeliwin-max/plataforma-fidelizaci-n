// ============================================================================
// ARCHIVO: frontend/js/ui/ui-scanner.js
// DESCRIPCIÓN: Control exclusivo del DOM para cámara escáner QR y acciones de caja
// ============================================================================

import { calculateLoyaltyState } from '../domain/loyalty-rules.js';

let html5QrInstance = null;
let activeSerialNumber = null;

/**
 * Muestra la ficha del cliente escaneado y habilita/deshabilita el botón de canje
 */
export function renderScannedCustomer(passData) {
  const box = document.getElementById('scanned-customer-box');
  if (!box || !passData) return;

  activeSerialNumber = passData.serial_number;
  const loyalty = calculateLoyaltyState(passData.current_stamps, passData.business.stamps_required);

  document.getElementById('scan-customer-name').textContent = passData.customer.full_name;
  document.getElementById('scan-customer-phone').textContent = passData.customer.phone;
  document.getElementById('scan-serial-code').textContent = passData.serial_number;
  document.getElementById('scan-stamps-badge').textContent =
    `${loyalty.currentStamps} / ${loyalty.stampsRequired} sellos`;
  document.getElementById('scan-status-text').textContent = loyalty.statusMessage;

  const redeemBtn = document.getElementById('btn-redeem-reward');
  if (redeemBtn) {
    redeemBtn.disabled = !loyalty.canRedeem;
    redeemBtn.textContent = loyalty.canRedeem
      ? `🎁 Canjear: ${passData.business.reward_title}`
      : `Faltan ${loyalty.missingStamps} sello(s) para canjear`;
  }

  box.classList.remove('hidden');
}

/**
 * Oculta y limpia la ficha del cliente actual
 */
export function clearScannedCustomer() {
  activeSerialNumber = null;
  const box = document.getElementById('scanned-customer-box');
  if (box) box.classList.add('hidden');
}

/**
 * Detiene la cámara de forma segura si está encendida
 */
export async function stopQrCamera() {
  const startBtn = document.getElementById('btn-start-camera');
  const stopBtn = document.getElementById('btn-stop-camera');

  if (html5QrInstance) {
    try {
      await html5QrInstance.stop();
    } catch {
      // Ignorar si ya estaba detenida
    }
    html5QrInstance = null;
  }

  if (startBtn) startBtn.classList.remove('hidden');
  if (stopBtn) stopBtn.classList.add('hidden');
}

/**
 * Conecta los controles de cámara, búsqueda manual y botones de suma/canje
 */
export function bindScannerControls({ onCodeDetected, onTransactionAction, onCameraError }) {
  const startBtn = document.getElementById('btn-start-camera');
  const stopBtn = document.getElementById('btn-stop-camera');
  const manualForm = document.getElementById('form-manual-serial');
  const addOneBtn = document.getElementById('btn-add-1-stamp');
  const addTwoBtn = document.getElementById('btn-add-2-stamps');
  const redeemBtn = document.getElementById('btn-redeem-reward');
  const closeScanBtn = document.getElementById('btn-close-scanned');

  if (startBtn) {
    startBtn.addEventListener('click', async () => {
      if (typeof window.Html5Qrcode !== 'function') {
        onCameraError?.('Librería de cámara no disponible.');
        return;
      }
      try {
        html5QrInstance = new window.Html5Qrcode('qr-reader-viewport');
        startBtn.classList.add('hidden');
        if (stopBtn) stopBtn.classList.remove('hidden');

        await html5QrInstance.start(
          { facingMode: 'environment' },
          { fps: 10 },
          async (decodedText) => {
            await stopQrCamera();
            await onCodeDetected(decodedText.trim().toUpperCase());
          },
          () => {}
        );
      } catch (err) {
        await stopQrCamera();
        onCameraError?.(err.message || 'No se pudo iniciar la cámara.');
      }
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopQrCamera);
  }

  if (manualForm) {
    manualForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const input = document.getElementById('input-manual-serial');
      const code = input?.value.trim().toUpperCase();
      if (!code) return;
      await onCodeDetected(code);
      if (input) input.value = '';
    });
  }

  if (addOneBtn) {
    addOneBtn.addEventListener('click', () => {
      if (activeSerialNumber) onTransactionAction(activeSerialNumber, 'earn', 1);
    });
  }

  if (addTwoBtn) {
    addTwoBtn.addEventListener('click', () => {
      if (activeSerialNumber) onTransactionAction(activeSerialNumber, 'earn', 2);
    });
  }

  if (redeemBtn) {
    redeemBtn.addEventListener('click', () => {
      if (activeSerialNumber) onTransactionAction(activeSerialNumber, 'redeem', 1);
    });
  }

  if (closeScanBtn) {
    closeScanBtn.addEventListener('click', clearScannedCustomer);
  }
}
