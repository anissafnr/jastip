// ============================================================================
// KONFIGURASI BACKEND GOOGLE APPS SCRIPT (GAS-PRO-API)
// ============================================================================
// Pastikan Anda mengisi GAS_URL dengan URL /exec hasil Deploy Web App Anda!
window.APP_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbx67P6608G_ngBu48nGEztekCu4ZqhA1r5DY5-NmteEJtp5p4woIkLBK3r30JlQkikB/exec',
  APP_VERSION: '3.0.0',
  CACHE_KEYS: {
    PUBLIC: 'jastip_pub_cache_v2',
    ADMIN: 'jastip_adm_cache_v2',
    TOKEN: 'jastip_adm_token_v1',
    CART: 'jastip_pub_cart_v1',
    ORDER_DRAFT: 'jastip_order_draft_v1'
  }
};
