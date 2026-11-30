const CACHE_NAME = 'powerout-v1:'+self.registration.scope;
const APP_FILES = ["./", "./settings.html", "./manifest.json", "./cardio.html", "./sleep.html", "./js/sleep.js", "./history.html", "./workouts.html", "./index.html", "./food-library.html", "./css/style.css", "./js/storage.js", "./js/foods.js", "./js/dashboard.js", "./js/history.js", "./js/training-store.js", "./js/workouts.js", "./js/cardio.js", "./js/app.js", "./js/settings.js", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
 const url = new URL(event.request.url);
 if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
 event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(event.request)).then(cached => cached || fetch(event.request)));
});
