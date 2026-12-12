// Service worker: rede primeiro (para atualizações chegarem), cache como reserva (funciona offline).
const CACHE = 'ultima-marca-v33';
const BASE = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'src/main.js', 'src/content.js', 'src/sim/rng.js', 'src/sim/world.js', 'src/sim/game.js', 'src/sim/refugio.js', 'src/sim/economia.js', 'src/sim/soldados.js', 'src/sim/barao.js', 'src/sim/magia.js', 'src/sim/guerra.js', 'src/sim/eventos.js', 'src/sim/objetivos.js', 'src/sim/missoes.js', 'src/sim/povo.js', 'src/sim/vida.js', 'src/sim/habilidades.js', 'src/sim/conquistas.js', 'src/sim/animais.js', 'src/sim/escudeiro.js', 'src/sim/ferramentas.js', 'src/sim/chefes.js', 'src/sim/loot.js', 'src/sim/pedidos.js', 'src/sim/campanha.js', 'src/sim/masmorras.js', 'src/sim/pet.js', 'src/sim/bestiario.js', 'src/sim/surpresas.js', 'src/audio.js', 'src/sim/reinos.js', 'src/sim/vilas.js', 'src/sim/conversa.js', 'src/render/draw.js', 'src/render/art.js', 'src/render/ui.js', 'src/render/efeitos.js','src/ui/input.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
