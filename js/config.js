// ============================================================================
// KONFIGURASI BACKEND GOOGLE APPS SCRIPT (GAS-PRO-API)
// ============================================================================
// Ganti nilai GAS_URL di bawah dengan URL /exec hasil Deploy Web App Apps Script.
// Selama masih berisi 'PASTE_URL_WEB_APP_GAS_DI_SINI', aplikasi berjalan dalam
// Mode Pratinjau Lokal (Demo Mode) agar Anda tetap bisa menguji seluruh UI.

window.APP_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbx67P6608G_ngBu48nGEztekCu4ZqhA1r5DY5-NmteEJtp5p4woIkLBK3r30JlQkikB/exec',
  APP_VERSION: '1.0.0',
  CACHE_KEYS: {
    PUBLIC: 'jastip_pub_cache_v1',
    ADMIN: 'jastip_adm_cache_v1',
    TOKEN: 'jastip_adm_token_v1',
    CART: 'jastip_pub_cart_v1',
    ORDER_DRAFT: 'jastip_order_draft_v1'
  }
};
