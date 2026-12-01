// ============================================================================
// API CLIENT (PURE FETCH — ZERO google.script.run, CORS-SAFE text/plain)
// ============================================================================
window.API = (function () {
  function isDemoMode() {
    const url = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
    return !url || url.indexOf('PASTE_URL') > -1 || url.indexOf('http') !== 0;
  }

  function getToken() {
    return localStorage.getItem(window.APP_CONFIG.CACHE_KEYS.TOKEN) || '';
  }

  function setToken(t) {
    if (t) localStorage.setItem(window.APP_CONFIG.CACHE_KEYS.TOKEN, t);
    else localStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.TOKEN);
  }

  async function get(action) {
    if (isDemoMode()) return { success: true, demo: true };
    const res = await fetch(`${window.APP_CONFIG.GAS_URL}?action=${encodeURIComponent(action)}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Gagal memuat data');
    return json;
  }

  async function post(action, data = {}) {
    if (isDemoMode()) {
      return { success: true, demo: true, data };
    }
    const res = await fetch(window.APP_CONFIG.GAS_URL, {
      method: 'POST',
      // WAJIB text/plain;charset=utf-8 agar tidak memicu CORS preflight di GAS
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token: getToken(), data })
    });
    const json = await res.json();
    if (json.unauthorized) {
      setToken('');
      window.location.hash = '#login';
      throw new Error(json.message || 'Sesi berakhir. Silakan login kembali.');
    }
    if (!json.success) throw new Error(json.message || 'Permintaan gagal');
    return json;
  }

  // Kompresi gambar di browser (target < 900KB, max lebar 1200px) sesuai PRD 6
  function compressImage(file, maxWidth = 1200, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca berkas gambar'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Berkas bukan gambar valid'));
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxWidth) { h = Math.round(h * (maxWidth / w)); w = maxWidth; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ base64: dataUrl, mimeType: 'image/jpeg', fileName: file.name.replace(/\.[^.]+$/, '.jpg') });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  return { isDemoMode, getToken, setToken, get, post, compressImage };
})();
