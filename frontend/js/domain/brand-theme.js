// ============================================================================
// ARCHIVO: frontend/js/domain/brand-theme.js
// DESCRIPCIÓN: Transformación de identidad visual del comercio a variables CSS
// ============================================================================

const DEFAULT_THEME = {
  primary_color: '#18181b',
  secondary_color: '#f59e0b',
  text_color: '#ffffff'
};

/**
 * Valida que un texto sea un color HEX de 6 dígitos
 */
export function sanitizeHexColor(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const clean = hex.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean : fallback;
}

/**
 * Aplica los colores del comercio en las variables CSS raíz del documento
 */
export function applyBusinessTheme(business = {}) {
  const root = document.documentElement;

  const primary = sanitizeHexColor(business.primary_color, DEFAULT_THEME.primary_color);
  const secondary = sanitizeHexColor(business.secondary_color, DEFAULT_THEME.secondary_color);
  const text = sanitizeHexColor(business.text_color, DEFAULT_THEME.text_color);

  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-secondary', secondary);
  root.style.setProperty('--brand-text', text);

  // Actualizar barra de estado del navegador móvil si existe meta theme-color
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', primary);
  }
}

/**
 * Obtiene las iniciales del negocio cuando no tiene logo_url configurado
 */
export function getBusinessInitials(name = 'Comercio') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CM';
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
