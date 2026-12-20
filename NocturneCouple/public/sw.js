// Rede sempre: nenhuma resposta financeira ou arquivo da aplicação é armazenado.
const VERSION = '__NOCTURNE_BUILD_VERSION__';
const ownedPrefixes = ['nocturnecouple-', 'nocturne-couple-'];
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => ownedPrefixes.some(prefix => key.toLowerCase().startsWith(prefix))).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate' && new URL(event.request.url).origin === self.location.origin) {
    event.respondWith(fetch(event.request).catch(() => new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NocturneCouple</title><body style="background:#111019;color:#F0DDF8;font:16px monospace;padding:24px"><h1>NocturneCouple</h1><p>Sem conexão. Conecte-se à internet para consultar e cadastrar pagamentos.</p><button onclick="location.reload()">Tentar novamente</button></body></html>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
  }
});
