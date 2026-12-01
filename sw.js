// Service worker: deixa o app instalável e abrindo mesmo sem internet.
// Ao alterar arquivos do site, aumente o número da versão abaixo.
const VERSAO = "rifa-v3";
const ARQUIVOS = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "config.js",
  "manifest.webmanifest",
  "img/poster.webp",
  "img/poster.jpg",
  "img/icon-192.png",
  "img/icon-512.png",
  "img/favicon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Dados da rifa (Google Apps Script): sempre direto da internet
  if (url.hostname.endsWith("google.com") || url.hostname.endsWith("googleusercontent.com")) return;

  // Arquivos do site: tenta a internet primeiro (para pegar atualizações), cai no cache se offline
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(VERSAO).then((c) => c.put(req, copia));
          return resp;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("index.html")))
    );
    return;
  }

  // Fontes do Google: cache primeiro
  if (url.hostname.includes("fonts.g")) {
    e.respondWith(
      caches.match(req).then((r) => r || fetch(req).then((resp) => {
        const copia = resp.clone();
        caches.open(VERSAO).then((c) => c.put(req, copia));
        return resp;
      }))
    );
  }
});
