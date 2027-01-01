// Ghawth Rescue Auto-Updating Network-First PWA Service Worker (v20270101032444)
const CACHE_NAME = 'ghawth-rescue-v20270101032444';
const OFFLINE_URL = 'index.offline.html';
const PRECACHE = ['index.html', 'index.js', 'index.offline.html', 'index.icon.png', 'index.apple-touch-icon.png'];

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil((async () => {
		const keys = await caches.keys();
		const hadOldGodotCache = keys.some((k) => k !== CACHE_NAME);
		await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
		await self.clients.claim();
		if (hadOldGodotCache) {
			const clients = await self.clients.matchAll({ type: 'window' });
			for (const client of clients) {
				try { client.navigate(client.url); } catch (e) {}
			}
		}
	})());
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;
	event.respondWith((async () => {
		try {
			const netReq = new Request(event.request, { cache: 'no-cache' });
			const netResp = await fetch(netReq);
			if (netResp && netResp.ok && event.request.url.startsWith(self.location.origin)) {
				const cache = await caches.open(CACHE_NAME);
				cache.put(event.request, netResp.clone()).catch(() => {});
			}
			return netResp;
		} catch (err) {
			const cached = await caches.match(event.request);
			if (cached) return cached;
			if (event.request.mode === 'navigate') {
				const offline = await caches.match(OFFLINE_URL);
				if (offline) return offline;
			}
			throw err;
		}
	})());
});
