// ============================================================================
// KONFIGURASI BACKEND GOOGLE APPS SCRIPT (GAS-PRO-API — v8.1)
// ============================================================================
// Pastikan Anda mengisi GAS_URL dengan URL /exec hasil Deploy Web App Anda!
window.APP_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbx67P6608G_ngBu48nGEztekCu4ZqhA1r5DY5-NmteEJtp5p4woIkLBK3r30JlQkikB/exec',
  APP_VERSION: '8.1.0',
  IDLE_TIMEOUT_MS: 30 * 60 * 1000, // Auto-logout otomatis setelah 30 menit idle (F-04)
  CACHE_KEYS: {
    PUBLIC: 'jastip_pub_cache_v8',       // localStorage (HANYA data katalog publik, tanpa PII)
    ADMIN_STATE: 'jastip_adm_state_v8',  // sessionStorage (PII & transaksi hanya selama tab aktif)
    TOKEN: 'jastip_adm_token_v6',        // sessionStorage (token sesi HMAC berumur 2 jam)
    CART: 'jastip_pub_cart_v1',          // localStorage (daftar titipan publik)
    ORDER_DRAFT: 'jastip_order_draft_v1'
  }
};
