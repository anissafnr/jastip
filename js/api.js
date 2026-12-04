// ============================================================================
// API CLIENT (PURE FETCH — CORS-SAFE text/plain + SESSIONSTORAGE TOKEN F-04)
// ============================================================================
window.API = (function () {
  const imageDataUriCache = {};
  const LEGACY_TOKEN_KEYS = ['jastip_adm_token_v1', 'jastip_admin_token'];

  function isDemoMode() {
    const url = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
    return !url || url.indexOf('PASTE_URL') > -1 || url.indexOf('http') !== 0;
  }

  function purgeLegacyTokens() {
    try {
      LEGACY_TOKEN_KEYS.forEach(k => localStorage.removeItem(k));
      localStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.TOKEN);
    } catch (e) {}
  }

  function getToken() {
    purgeLegacyTokens();
    try { return sessionStorage.getItem(window.APP_CONFIG.CACHE_KEYS.TOKEN) || ''; }
    catch { return ''; }
  }

  function setToken(t) {
    purgeLegacyTokens();
    try {
      if (t) sessionStorage.setItem(window.APP_CONFIG.CACHE_KEYS.TOKEN, t);
      else sessionStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.TOKEN);
    } catch (e) {}
  }

  function hasValidSession() {
    const tok = getToken();
    if (!tok) return false;
    if (isDemoMode()) return true;
    try {
      const parts = tok.split('.');
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        setToken('');
        return false;
      }
      let b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const payload = JSON.parse(atob(b64));
      if (!payload || !payload.x || Number(payload.x) <= Date.now() + 5000) {
        setToken('');
        if (window.Store && window.Store.clearAdminSensitiveState) {
          window.Store.clearAdminSensitiveState();
        }
        return false;
      }
      return true;
    } catch (e) {
      setToken('');
      return false;
    }
  }

  async function get(action) {
    if (isDemoMode()) return { success: true, demo: true };
    const res = await fetch(`${window.APP_CONFIG.GAS_URL}?action=${encodeURIComponent(action)}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Gagal memuat data');
    return json;
  }

  async function post(action, data = {}) {
    if (isDemoMode()) return { success: true, demo: true, data };
    const res = await fetch(window.APP_CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token: getToken(), data })
    });
    const json = await res.json();
    if (json.unauthorized) {
      setToken('');
      if (window.Store && window.Store.clearAdminSensitiveState) {
        window.Store.clearAdminSensitiveState();
      }
      window.location.hash = '#login';
      throw new Error(json.message || 'Sesi berakhir. Silakan login kembali.');
    }
    if (!json.success) throw new Error(json.message || 'Permintaan gagal');
    return json;
  }

  async function resolveSafeDataUri(url) {
    if (!url) return '';
    if (url.startsWith('data:image/')) return url;
    if (imageDataUriCache[url]) return imageDataUriCache[url];
    if (isDemoMode()) return url;
    try {
      const res = await post('getImageBase64', { url });
      if (res && res.data && res.data.dataUri) {
        imageDataUriCache[url] = res.data.dataUri;
        return res.data.dataUri;
      }
    } catch (e) {}
    return url;
  }

  function compressImage(file, maxWidth = 1200, quality = 0.82) {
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
          const isPng = file.type === 'image/png';
          const mime = isPng ? 'image/png' : 'image/jpeg';
          const dataUrl = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
          resolve({ base64: dataUrl, mimeType: mime, fileName: file.name });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  purgeLegacyTokens();
  return { isDemoMode, getToken, setToken, hasValidSession, get, post, compressImage, resolveSafeDataUri };
})();
