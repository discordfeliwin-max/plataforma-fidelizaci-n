// ============================================================================
// ARCHIVO: frontend/js/core/api-client.js
// DESCRIPCIÓN: Cliente HTTP centralizado (fetch) con manejo de errores y tokens
// ============================================================================

import { API_BASE_URL } from './config.js';
import { getStaffSession } from './storage.js';

/**
 * Ejecuta una petición HTTP contra el backend y devuelve el JSON limpio
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // Adjuntar token de sesión si se solicita ruta protegida
  if (options.auth) {
    const session = getStaffSession();
    if (session && session.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch {
    throw new Error('Sin conexión con el servidor. Verifica que el backend esté encendido.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Respuesta inválida del servidor (HTTP ${response.status})`);
  }

  if (!response.ok || (data && data.ok === false)) {
    const message = data?.error || `Error en la solicitud (HTTP ${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const apiClient = {
  get: (endpoint, auth = false) => request(endpoint, { method: 'GET', auth }),
  post: (endpoint, body, auth = false) => request(endpoint, { method: 'POST', body, auth }),
  put: (endpoint, body, auth = false) => request(endpoint, { method: 'PUT', body, auth })
};
