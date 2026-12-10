// ============================================================================
// ARCHIVO: frontend/js/core/storage.js
// DESCRIPCIÓN: Gestión centralizada de localStorage y sessionStorage
// ============================================================================

import { STORAGE_KEYS } from './config.js';

/**
 * Guarda el pase completo del cliente y su código serial en el dispositivo
 */
export function saveClientPass(passData) {
  if (!passData || !passData.serial_number) return;
  try {
    localStorage.setItem(STORAGE_KEYS.PASS_SERIAL, passData.serial_number);
    localStorage.setItem(STORAGE_KEYS.PASS_CACHE, JSON.stringify(passData));
  } catch (err) {
    console.warn('[Storage] No se pudo guardar el pase en localStorage:', err);
  }
}

/**
 * Obtiene el serial_number guardado del cliente (si ya se registró antes)
 */
export function getSavedPassSerial() {
  try {
    return localStorage.getItem(STORAGE_KEYS.PASS_SERIAL) || null;
  } catch {
    return null;
  }
}

/**
 * Obtiene la copia en caché del pase (útil para mostrar el QR al instante u offline)
 */
export function getCachedClientPass() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PASS_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Borra el pase guardado del dispositivo (cerrar tarjeta / cambiar cuenta)
 */
export function clearClientPass() {
  try {
    localStorage.removeItem(STORAGE_KEYS.PASS_SERIAL);
    localStorage.removeItem(STORAGE_KEYS.PASS_CACHE);
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

/**
 * Guarda la sesión autenticada del cajero o administrador
 */
export function saveStaffSession(sessionData) {
  if (!sessionData || !sessionData.token) return;
  try {
    sessionStorage.setItem(STORAGE_KEYS.STAFF_SESSION, JSON.stringify(sessionData));
  } catch (err) {
    console.warn('[Storage] No se pudo guardar la sesión de staff:', err);
  }
}

/**
 * Recupera la sesión activa del cajero o administrador
 */
export function getStaffSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.STAFF_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Cierra la sesión del cajero o administrador
 */
export function clearStaffSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.STAFF_SESSION);
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}
