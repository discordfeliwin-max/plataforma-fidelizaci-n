// ============================================================================
// ARCHIVO: backend/middlewares/error-handler.js
// DESCRIPCIÓN: Manejo global de errores y rutas no encontradas (404)
// ============================================================================

/**
 * Middleware para capturar rutas inexistentes
 */
function notFoundHandler(req, res, next) {
  res.status(404).json({
    ok: false,
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Middleware global de captura de errores en controladores y servicios
 */
function errorHandler(err, req, res, next) {
  console.error('🔥 [API Error]:', err.message || err);

  // Errores de validación de Zod
  if (err.name === 'ZodError' && Array.isArray(err.issues)) {
    const firstMessage = err.issues[0]?.message || 'Datos de entrada inválidos';
    return res.status(400).json({
      ok: false,
      error: firstMessage,
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  // Errores personalizados con código HTTP definido
  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Error interno del servidor. Intenta nuevamente.'
      : err.message || 'Error inesperado en el servidor';

  res.status(statusCode).json({
    ok: false,
    error: message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
