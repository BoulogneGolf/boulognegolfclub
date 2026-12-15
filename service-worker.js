// Limpieza del sitio anterior.
// El sitio viejo dejaba instalado en cada navegador un "service worker" en esta misma
// dirección, que seguía mostrando la versión guardada aunque el sitio ya hubiera cambiado.
// Este archivo lo reemplaza: borra todo lo guardado, se desinstala solo y recarga la página.
// El sitio nuevo no usa service worker. No borrar este archivo: hace falta mientras queden
// visitantes con el sitio viejo guardado.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const nombres = await caches.keys();
      await Promise.all(nombres.map((n) => caches.delete(n)));
      await self.registration.unregister();
      const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const v of ventanas) {
        try { await v.navigate(v.url); } catch (e) { /* la pestaña se actualiza en la próxima visita */ }
      }
    })()
  );
});
