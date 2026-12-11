// Notifications : chargé dans le service worker par importScripts (vite.config.ts).
self.addEventListener('push', (e) => {
  let message = {};
  try {
    message = e.data.json();
  } catch {
    // Message vide ou illisible : iOS exige quand même d'afficher quelque chose.
  }
  e.waitUntil(
    self.registration.showNotification(message.titre || 'Ta veille est prête', {
      body: message.texte || '',
      icon: 'icones/icone-192.png',
      badge: 'icones/badge-96.png',
      lang: 'fr',
      // Une nouvelle veille remplace la précédente au lieu de s'empiler.
      tag: 'veille',
      renotify: true,
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const adresse = `${self.registration.scope}#/aujourdhui`;
  e.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const ouverte = fenetres.find((f) => f.url.startsWith(self.registration.scope));
      if (!ouverte) return self.clients.openWindow(adresse);
      await ouverte.focus();
      return ouverte.navigate(adresse).catch(() => null);
    })(),
  );
});
