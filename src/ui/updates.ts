// Offline režim. Nová verzia čaká, kým ju hráč nepotvrdí, nikdy sa nenačíta sama.
export function watchUpdates(onReady: (apply: () => void) => void, onOffline: () => void) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  let accepted = false;
  const firstVisit = !navigator.serviceWorker.controller;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (accepted) location.reload();
    else if (firstVisit) onOffline();
  });

  const offer = (worker: ServiceWorker) =>
    onReady(() => {
      accepted = true;
      worker.postMessage('SKIP_WAITING');
    });

  navigator.serviceWorker
    .register('./sw.js')
    .then((registration) => {
      if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        });
      });
      // Aplikácia na ploche môže zostať otvorená celé dni.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    })
    .catch((error) => console.warn('Offline režim nie je dostupný', error));
}
