/* Guarda só o guia, para ele abrir no salão sem internet. A rede vem sempre primeiro: online, vale a versão publicada.
   A página de venda não passa por aqui. */
const CACHE = 's360-guia-1', ESPERA = 4000;
const GUIA = ['guia.html', 'media/ligacao.svg', 'media/icone-180.png', 'media/fontes/inter-latin-400-normal.woff2', 'media/fontes/inter-latin-600-normal.woff2', 'media/fontes/inter-tight-latin-600-normal.woff2'].map(f => new URL(f, self.registration.scope).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(GUIA)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(n => Promise.all(n.filter(x => x.startsWith('s360-guia-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), chave = u.origin + u.pathname;
  if (e.request.method !== 'GET' || !GUIA.includes(chave)) return;
  e.respondWith((async () => {
    const guardado = await caches.match(chave);
    const rede = fetch(e.request).then(async r => {
      if (r.ok && !r.redirected && r.type === 'basic') { const copia = r.clone(); const c = await caches.open(CACHE); await c.put(chave, copia); }
      return r;
    });
    if (!guardado) return rede;
    rede.catch(() => {});
    /* roteador sem internet às vezes não responde nada: depois de 4 segundos vale o guardado */
    try {
      const r = await Promise.race([rede, new Promise((_, nao) => setTimeout(() => nao(new Error('demorou')), ESPERA))]);
      return r.ok ? r : guardado;
    } catch (erro) { return guardado; }
  })());
});
