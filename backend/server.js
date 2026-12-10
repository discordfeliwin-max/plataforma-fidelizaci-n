// ============================================================================
// ARCHIVO: backend/server.js
// DESCRIPCIÓN: Punto de entrada principal del servidor API REST (Express)
// ============================================================================

const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Verificar conexión a Supabase al arrancar
require('./config/database');

const { generalApiLimiter } = require('./middlewares/rate-limiter');
const { notFoundHandler, errorHandler } = require('./middlewares/error-handler');

const publicRoutes = require('./routes/public.routes');
const staffRoutes = require('./routes/staff.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Configuración de CORS (permite peticiones desde Live Server en local o tu dominio)
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://127.0.0.1:5501',
  'http://localhost:5501'
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin origin (ej. Postman, apps móviles) o desde orígenes autorizados
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origen no autorizado por política CORS'));
    },
    credentials: true
  })
);

// 2. Parseo de JSON y protección general contra abuso de peticiones
app.use(express.json({ limit: '100kb' }));
app.use('/api', generalApiLimiter);

// 3. Endpoint de verificación de estado (Health Check)
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'plataforma-fidelizacion-api',
    timestamp: new Date().toISOString()
  });
});

// 4. Montaje de rutas por nivel de acceso
app.use('/api/public', publicRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/admin', adminRoutes);

// 5. Manejo centralizado de rutas inexistentes y errores
app.use(notFoundHandler);
app.use(errorHandler);

// 6. Arranque del servidor HTTP
app.listen(PORT, () => {
  console.log(`🚀 Servidor de Fidelización activo en http://localhost:${PORT}`);
  console.log(`🩺 Health Check disponible en http://localhost:${PORT}/api/health`);
});
