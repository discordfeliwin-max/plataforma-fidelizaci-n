// ============================================================================
// ARCHIVO: frontend/sw.js
// DESCRIPCIÓN: Service Worker para caché offline de PWA y notificaciones Push
// ============================================================================

const CACHE_NAME = 'fidelizacion-pwa-v1';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/comercio.html',
  '/manifest.json',
  '/manifest-comercio.json',
  '/css/variables.css',
  '/css/base.css',
  '/css/cliente.css',
  '/css/comercio.css',
  '/js/core/config.js',
  '/js/core/api-client.js',
  '/js/core/storage.js',
  '/js/core/qr-generator.js',
  '/js/domain/loyalty-rules.js',
  '/js/domain/brand-theme.js',
  '/js/ui/ui-onboarding.js',
  '/js/ui/ui-pass-card.js',
  '/js/ui/ui-staff-auth.js',
  '/js/ui/ui-scanner.js',
  '/js/ui/ui-admin.js',
  '/js/entries/app-cliente.js',
  '/js/entries/app-comercio.js'
];

// 1. Instalación: guarda en caché los archivos principales de la interfaz
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Algunos archivos aún no existen en desarrollo:', err);
      });
    })
  );
  self.skipWaiting();
});

// 2. Activación: limpia versiones viejas de caché
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// 3. Estrategia Network-First para API y Cache-First con respaldo para interfaz
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Nunca cachear peticiones dinámicas a la API
  if (url.pathname.startsWith('/api/') || request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(request))
  );
});

// 4. Receptor de notificaciones Web Push (sellos sumados / promociones)
self.addEventListener('push', (event) => {
  let payload = {
    title: '¡Novedad en tu tarjeta!',
    body: 'Tienes una actualización en tus sellos de fidelización.',
    url: '/index.html'
  };

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: 'loyalty-update',
      data: { url: payload.url }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/index.html';
  event.waitUntil(clients.openWindow(targetUrl));
});
