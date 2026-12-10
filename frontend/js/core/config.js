// ============================================================================
// ARCHIVO: frontend/js/core/config.js
// DESCRIPCIÓN: Configuración global, URL de la API y constantes del frontend
// ============================================================================

const isLocalhost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';

// Cambia la URL de producción cuando subas el backend a Northflank / Render / Railway
export const API_BASE_URL = isLocalhost
  ? 'http://localhost:3000/api'
  : 'https://tu-backend-en-produccion.com';

// Identificador del comercio por defecto (puede sobrescribirse por ?comercio=slug en la URL)
export function getCurrentBusinessSlug() {
  const params = new URLSearchParams(window.location.search);
  return (params.get('comercio') || 'mi-comercio').trim().toLowerCase();
}

export const STORAGE_KEYS = {
  PASS_SERIAL: 'fidelizacion_pass_serial',
  PASS_CACHE: 'fidelizacion_pass_cache',
  STAFF_SESSION: 'fidelizacion_staff_session'
};

export const UI_CONFIG = {
  TOAST_DURATION_MS: 3200,
  QR_SIZE_PX: 168,
  MIN_PIN_LENGTH: 4,
  MAX_PIN_LENGTH: 6
};
