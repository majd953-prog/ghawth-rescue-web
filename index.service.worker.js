// Ghawth Rescue Auto-Updating Network-First PWA Service Worker (v20270101190200)
const CACHE_NAME = 'ghawth-rescue-v20270101190200';
const OFFLINE_URL = 'index.offline.html';
const PRECACHE = [
	'./',
	'index.html',
	'index.js',
	'index.manifest.json',
	'index.offline.html',
	'index.icon.png',
	'index.192x192.png',
	'index.512x512.png',
	'index.apple-touch-icon.png',
];

self.addEventListener('message', (event) => {
	if (event.data === 'update') {
		self.skipWaiting();
	}
});

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil((async () => {
		const keys = await caches.keys();
		const hadOldCache = keys.some((k) => k !== CACHE_NAME);
		await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
		await self.clients.claim();
		if (hadOldCache) {
			const clients = await self.clients.matchAll({ type: 'window' });
			for (const client of clients) {
				try {
					client.postMessage({ type: 'GHAWTH_SW_UPDATED', version: CACHE_NAME });
				} catch (e) {}
			}
		}
	})());
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;
	if (!event.request.url.startsWith(self.location.origin)) return;

	event.respondWith((async () => {
		try {
			const netResp = await fetch(new Request(event.request, { cache: 'no-cache' }));
			if (netResp && netResp.ok && netResp.type === 'basic') {
				const cache = await caches.open(CACHE_NAME);
				cache.put(event.request, netResp.clone()).catch(() => {});
			}
			return netResp;
		} catch (err) {
			const cached = await caches.match(event.request);
			if (cached) return cached;
			if (event.request.mode === 'navigate') {
				const cachedHome = await caches.match('./') || await caches.match('index.html');
				if (cachedHome) return cachedHome;
				const offline = await caches.match(OFFLINE_URL);
				if (offline) return offline;
			}
			throw err;
		}
	})());
});

