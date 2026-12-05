// ============================================================================
// MAIN SPA ROUTER & INITIALIZER — 0MS NAVIGATION + DYNAMIC FAVICON/BRANDING
// ============================================================================
window.App = (function () {
  const DEFAULT_FAVICON = document.getElementById('appFavicon') ? document.getElementById('appFavicon').href : '';
  const DEFAULT_EMBLEM_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';

  const ADMIN_NAV = [
    { id: 'dashboard',     label: 'Dashboard',      icon: 'dashboard' },
    { id: 'events',        label: 'Event / Trip',   icon: 'events' },
    { id: 'katalog-admin', label: 'Katalog Barang', icon: 'catalog' },
    { id: 'impor-excel',   label: 'Impor Excel',    icon: 'import' },
    { id: 'members',       label: 'Member',         icon: 'members' },
    { id: 'orders',        label: 'Pesanan',        icon: 'orders' },
    { id: 'payments',      label: 'Pembayaran',     icon: 'payments' },
    { id: 'shipping',      label: 'Pengiriman',     icon: 'shipping' },
    { id: 'invoices',      label: 'Nota & Invoice', icon: 'invoices' },
    { id: 'fee-rules',     label: 'Kelola Fee',     icon: 'fee' },
    { id: 'template-nota', label: 'Template Nota',  icon: 'template' },
    { id: 'settings',      label: 'Pengaturan',     icon: 'settings' }
  ];

  function applyBranding() {
    const st = (window.appState && window.appState.settings) || {};
    const favUrl = st.Favicon_URL ? window.UI.imgUrl(st.Favicon_URL) : '';
    const favLink = document.getElementById('appFavicon');
    if (favLink) {
      favLink.href = favUrl || DEFAULT_FAVICON;
      favLink.type = favUrl ? 'image/png' : 'image/svg+xml';
    }
    const emb = document.getElementById('pubBrandEmblem');
    if (emb) {
      emb.innerHTML = favUrl
        ? `<img src="${window.UI.esc(favUrl)}" alt="Logo" referrerpolicy="no-referrer" class="js-img-fallback" /><span style="display:none;align-items:center;justify-content:center;">${DEFAULT_EMBLEM_SVG}</span>`
        : DEFAULT_EMBLEM_SVG;
    }
    const brandName = st.Nama_Toko || 'Jastip by @anissafnr';
    const pubBrand = document.getElementById('pubBrandName');
    if (pubBrand) pubBrand.textContent = brandName;
    const footBrand = document.getElementById('footerBrandName');
    if (footBrand) footBrand.textContent = brandName;
  }

  function parseRoute() {
    const raw = (window.location.hash || '#katalog').slice(1);
    const [route, qs] = raw.split('?');
    return { route: route || 'katalog', params: new URLSearchParams(qs || '') };
  }

  function renderSidebar(activeRoute) {
    const unpaid = window.appState.orders.filter(o => (!window.appState.selectedEventId || o.ID_Event === window.appState.selectedEventId) && o.Status_Bayar !== 'Lunas').length;
    const nav = document.getElementById('adminSidebarNav');
    nav.innerHTML = ADMIN_NAV.map(item => `
      <button type="button" class="nav-item ${activeRoute === item.id || (activeRoute === 'order-form' && item.id === 'orders') || (activeRoute === 'item-form' && item.id === 'katalog-admin') ? 'active' : ''}" data-route="${item.id}">
        ${window.UI.ICONS[item.icon] || ''}
        <span>${item.label}</span>
        ${item.id === 'payments' && unpaid > 0 ? `<span class="nav-badge">${unpaid}</span>` : ''}
      </button>
    `).join('');

    nav.querySelectorAll('.nav-item').forEach(btn => {
      btn.onclick = () => { closeMobileSidebar(); window.location.hash = '#' + btn.dataset.route; };
    });
  }

  function syncTopEventDropdown() {
    const sel = document.getElementById('globalEventSelect');
    if (!sel) return;
    sel.innerHTML = window.UI.sortDesc(window.appState.events).map(e =>
      `<option value="${window.UI.esc(e.ID_Event)}" ${window.appState.selectedEventId === e.ID_Event ? 'selected' : ''}>${e.Status === 'Aktif' ? '● ' : ''}${window.UI.esc(e.Nama_Event)}</option>`
    ).join('');
  }

  function closeMobileSidebar() {
    document.getElementById('adminSidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.add('hidden');
  }

  function routeNow() {
    const { route, params } = parseRoute();
    const pubShell = document.getElementById('publicShell');
    const loginShell = document.getElementById('loginShell');
    const adminShell = document.getElementById('adminShell');

    applyBranding();

    if (route === 'katalog' || route === 'keunggulan') {
      if (window.PublicPages.unmountLogin) window.PublicPages.unmountLogin();
      pubShell.classList.remove('hidden');
      loginShell.classList.add('hidden');
      adminShell.classList.add('hidden');
      window.PublicPages.renderCatalog();
      if (route === 'keunggulan') document.getElementById('keunggulan')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (route === 'login') {
      // Jika sesi masih aktif, langsung arahkan ke Dashboard tanpa menampilkan halaman Login
      if (window.API.hasValidSession()) {
        if (window.location.hash !== '#dashboard') {
          window.location.replace('#dashboard');
        }
        return;
      }
      pubShell.classList.add('hidden');
      loginShell.classList.remove('hidden');
      adminShell.classList.add('hidden');
      document.getElementById('floatingCartBar').classList.add('hidden');
      document.body.classList.remove('has-floating-cart');
      window.PublicPages.renderLogin();
      return;
    }

    if (!window.API.isDemoMode() && !window.API.hasValidSession()) {
      window.location.hash = '#login';
      return;
    }

    if (window.PublicPages.unmountLogin) window.PublicPages.unmountLogin();
    pubShell.classList.add('hidden');
    loginShell.classList.add('hidden');
    adminShell.classList.remove('hidden');
    document.getElementById('floatingCartBar').classList.add('hidden');
      document.body.classList.remove('has-floating-cart');

    const adm = window.appState.currentAdmin || { nama: 'Admin Anissa', role: 'Owner' };
    document.getElementById('adminDisplayName').textContent = adm.nama || 'Admin';
    document.getElementById('adminDisplayRole').textContent = (adm.role || 'ADMIN').toUpperCase();
    document.getElementById('adminAvatar').textContent = (adm.nama || 'AA').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

    syncTopEventDropdown();
    renderSidebar(route);

    switch (route) {
      case 'dashboard':     window.AdminPages.renderDashboard(); break;
      case 'events':        window.AdminPages.renderEvents(); break;
      case 'katalog-admin': window.AdminPages.renderCatalogAdmin(); break;
      case 'item-form':     window.AdminPages.renderItemForm(params.get('id')); break;
      case 'impor-excel':   window.AdminPages.renderImportExcel(); break;
      case 'members':       window.AdminPages.renderMembers(); break;
      case 'orders':        window.AdminPages.renderOrders(); break;
      case 'order-form':    window.AdminPages.renderOrderForm(params.get('id')); break;
      case 'payments':      window.AdminPages.renderPayments(); break;
      case 'shipping':      window.AdminPages.renderShipping(); break;
      case 'invoices':      window.AdminPages.renderInvoices(params.get('id')); break;
      case 'fee-rules':     window.AdminPages.renderFeeRules(); break;
      case 'template-nota': window.AdminPages.renderTemplateNota(); break;
      case 'settings':      window.AdminPages.renderSettings(); break;
      default:              window.AdminPages.renderDashboard();
    }
  }

  async function init() {
    if (window.API.isDemoMode()) document.getElementById('demoBanner').classList.remove('hidden');
    routeNow();

    window.addEventListener('hashchange', routeNow);
    window.addEventListener('cart:updated', () => window.PublicPages.updateCartBars());
    document.getElementById('btnOpenCartTop').onclick = () => window.PublicPages.openCartModal();
    document.getElementById('btnOpenCartFloat').onclick = () => window.PublicPages.openCartModal();

    document.getElementById('btnToggleSidebar').onclick = () => {
      document.getElementById('adminSidebar').classList.toggle('open');
      document.getElementById('sidebarBackdrop').classList.toggle('hidden');
    };
    document.getElementById('sidebarBackdrop').onclick = closeMobileSidebar;

    document.getElementById('globalEventSelect').onchange = (e) => {
      window.appState.selectedEventId = e.target.value;
      window.Store.persistLocal();
      routeNow();
    };

    document.getElementById('btnSyncNow').onclick = async () => {
      window.UI.toast('Menyinkronkan data terbaru...');
      try { await window.Store.refreshAdmin(); routeNow(); window.UI.toast('Data tersinkronisasi'); }
      catch (err) { window.UI.toast(err.message, 'err'); }
    };

    async function performLogout(reasonMsg) {
      const tok = window.API.getToken();
      if (tok && !window.API.isDemoMode()) {
        // Kirim revokasi token ke server SEBELUM menghapus token dari sessionStorage
        window.API.post('logout', {}).catch(() => {});
      }
      window.API.setToken('');
      window.Store.clearAdminSensitiveState();
      window.UI.toast(reasonMsg || 'Berhasil keluar dari Portal Admin', reasonMsg ? 'warn' : 'ok');
      window.location.hash = reasonMsg ? '#login' : '#katalog';
    }

    document.getElementById('btnAdminLogout').onclick = () => performLogout('');

    // Idle Timeout 30 Menit pada Portal Admin (F-04)
    let lastActivityAt = Date.now();
    const markActive = () => { lastActivityAt = Date.now(); };
    ['click', 'keydown', 'touchstart', 'scroll'].forEach(evName => {
      window.addEventListener(evName, markActive, { passive: true });
    });
    setInterval(() => {
      const limit = (window.APP_CONFIG && window.APP_CONFIG.IDLE_TIMEOUT_MS) || (30 * 60 * 1000);
      if (window.API.hasValidSession() && !window.API.isDemoMode() && (Date.now() - lastActivityAt > limit)) {
        performLogout('Sesi berakhir otomatis karena tidak ada aktivitas selama 30 menit.');
      }
    }, 30000);

    if (!window.API.isDemoMode()) {
      try {
        if (window.API.hasValidSession()) await window.Store.refreshAdmin();
        else await window.Store.refreshPublic();
        if (parseRoute().route === 'login' && !window.API.hasValidSession()) {
          if (window.PublicPages.syncTurnstileIfOpen) window.PublicPages.syncTurnstileIfOpen();
        } else {
          routeNow();
        }
      } catch (e) { console.warn('Background sync skipped:', e.message); }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  return { routeNow, syncTopEventDropdown, applyBranding, DEFAULT_FAVICON };
})();
