// ============================================================================
// ARCHIVO: frontend/js/core/qr-generator.js
// DESCRIPCIÓN: Adaptador desacoplado para renderizar códigos QR en el DOM
// ============================================================================

import { UI_CONFIG } from './config.js';

/**
 * Dibuja un código QR limpio dentro de un contenedor HTML dado
 */
export function renderPassQrCode(containerElement, serialNumber, size = UI_CONFIG.QR_SIZE_PX) {
  if (!containerElement) return;

  if (!serialNumber || typeof serialNumber !== 'string') {
    containerElement.innerHTML = '<span style="color:#18181b;font-size:12px;">Sin código</span>';
    return;
  }

  if (typeof window.QRCode !== 'function') {
    containerElement.innerHTML = `<strong style="color:#18181b;font-family:monospace;">${serialNumber}</strong>`;
    return;
  }

  try {
    new window.QRCode(containerElement, {
      text: serialNumber,
      width: size,
      height: size,
      colorDark: '#09090b',
      colorLight: '#ffffff'
    });
  } catch (err) {
    console.error('[QRGenerator] Error al generar QR:', err);
    containerElement.innerHTML = `<strong style="color:#18181b;font-family:monospace;">${serialNumber}</strong>`;
  }
}
