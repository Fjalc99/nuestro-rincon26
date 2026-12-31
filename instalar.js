(() => {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  let aviso = null;
  const caja = document.createElement('div');
  caja.style.cssText = 'position:relative;z-index:11;text-align:center;padding:64px 16px 0';
  caja.innerHTML = '<button type="button">📲 Descargar app</button><p class="mut" role="status"></p>';
  const boton = caja.querySelector('button'), texto = caja.querySelector('p');
  document.body.prepend(caja);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e });
  addEventListener('appinstalled', () => caja.remove());
  boton.onclick = async () => {
    if (aviso) { aviso.prompt(); await aviso.userChoice; aviso = null; return }
    texto.textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'En iPhone: abre la página en Safari, pulsa Compartir y «Añadir a pantalla de inicio».'
      : 'Abre el menú ⋮ del navegador y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».';
  };
})();
