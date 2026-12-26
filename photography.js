(() => {
  const gallery = document.querySelector('.photo-grid');
  const dialog = document.getElementById('photo-dialog');
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;

  const caption = document.getElementById('photo-dialog-caption');
  const image = document.getElementById('photo-dialog-img');
  const status = document.getElementById('photo-dialog-status');
  const full = document.getElementById('photo-full');
  const download = document.getElementById('photo-download');
  let loadController;
  let objectUrl;

  function clearFullImage() {
    if (loadController) loadController.abort();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    full.hidden = true;
    download.hidden = true;
    full.removeAttribute('href');
    download.removeAttribute('href');
  }

  async function openPhoto(link) {
    clearFullImage();
    const controller = new AbortController();
    loadController = controller;
    const preview = link.querySelector('img');
    caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
    image.src = preview.src;
    image.alt = preview.alt;
    status.textContent = 'Loading full-resolution photograph…';
    dialog.showModal();

    try {
      // Images larger than the upload limit are stored in consecutive byte
      // parts. Joining them restores the original lossless WebP exactly.
      const paths = JSON.parse(link.dataset.parts);
      const chunks = await Promise.all(paths.map(async (path) => {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok) throw new Error('Unable to load photograph');
        return response.arrayBuffer();
      }));
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(new Blob(chunks, { type: 'image/webp' }));
      image.src = objectUrl;
      full.href = objectUrl;
      download.href = objectUrl;
      download.download = link.dataset.filename;
      full.hidden = false;
      download.hidden = false;
      status.textContent = link.dataset.fullWidth + ' × ' + link.dataset.fullHeight + ' · original resolution';
    } catch (error) {
      if (!controller.signal.aborted) status.textContent = 'Full-resolution image unavailable. Close and try again.';
    }
  }

  gallery.addEventListener('click', (event) => {
    const link = event.target.closest('.photo-open');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPhoto(link);
  });

  dialog.querySelector('.photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    clearFullImage();
    image.removeAttribute('src');
  });
})();
