// ============================================================================
// MAIN SPA ROUTER & INITIALIZER — 0MS NAVIGATION + SWR BACKGROUND SYNC
// ============================================================================
window.App = (function () {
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

  function parseRoute() {
    const raw = (window.location.hash || '#katalog').slice(1);
    const [route, qs] = raw.split('?');
    const params = new URLSearchParams(qs || '');
    return { route: route || 'katalog', params };
  }

  function renderSidebar(activeRoute) {
    const unpaid = window.appState.orders.filter(o => (!window.appState.selectedEventId || o.ID_Event === window.appState.selectedEventId) && o.Status_Bayar !== 'Lunas').length;
    const nav = document.getElementById('adminSidebarNav');
    nav.innerHTML = ADMIN_NAV.map(item => `
      <button type="button" class="nav-item ${activeRoute === item.id || (activeRoute === 'order-form' && item.id === 'orders') ? 'active' : ''}" data-route="${item.id}">
        ${window.UI.ICONS[item.icon] || ''}
        <span>${item.label}</span>
        ${item.id === 'payments' && unpaid > 0 ? `<span class="nav-badge">${unpaid}</span>` : ''}
      </button>
    `).join('');

    nav.querySelectorAll('.nav-item').forEach(btn => {
      btn.onclick = () => {
        closeMobileSidebar();
        window.location.hash = '#' + btn.dataset.route;
      };
    });
  }

  function syncTopEventDropdown() {
    const sel = document.getElementById('globalEventSelect');
    if (!sel) return;
    sel.innerHTML = window.appState.events.map(e =>
      `<option value="${e.ID_Event}" ${window.appState.selectedEventId === e.ID_Event ? 'selected' : ''}>${e.Status === 'Aktif' ? '● ' : ''}${window.UI.esc(e.Nama_Event)}</option>`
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

    if (route === 'katalog' || route === 'keunggulan') {
      pubShell.classList.remove('hidden');
      loginShell.classList.add('hidden');
      adminShell.classList.add('hidden');
      window.PublicPages.renderCatalog();
      if (route === 'keunggulan') document.getElementById('keunggulan')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (route === 'login') {
      pubShell.classList.add('hidden');
      loginShell.classList.remove('hidden');
      adminShell.classList.add('hidden');
      document.getElementById('floatingCartBar').classList.add('hidden');
      window.PublicPages.renderLogin();
      return;
    }

    // Protected Admin Routes
    if (!window.API.isDemoMode() && !window.API.getToken()) {
      window.location.hash = '#login';
      return;
    }

    pubShell.classList.add('hidden');
    loginShell.classList.add('hidden');
    adminShell.classList.remove('hidden');
    document.getElementById('floatingCartBar').classList.add('hidden');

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
    if (window.API.isDemoMode()) {
      document.getElementById('demoBanner').classList.remove('hidden');
    }

    // Render instantly from LocalStorage SWR cache (0ms!)
    routeNow();

    // Wire global listeners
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
      try {
        await window.Store.refreshAdmin();
        routeNow();
        window.UI.toast('Data tersinkronisasi');
      } catch (err) { window.UI.toast(err.message, 'err'); }
    };

    document.getElementById('btnAdminLogout').onclick = async () => {
      const tok = window.API.getToken();
      window.API.setToken('');
      if (tok && !window.API.isDemoMode()) window.API.post('logout', {}).catch(() => {});
      window.UI.toast('Berhasil keluar dari Portal Admin');
      window.location.hash = '#katalog';
    };

    // Background SWR refresh without blocking UI
    if (!window.API.isDemoMode()) {
      try {
        if (window.API.getToken()) await window.Store.refreshAdmin();
        else await window.Store.refreshPublic();
        routeNow();
      } catch (e) {
        console.warn('Background sync skipped:', e.message);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  return { routeNow, syncTopEventDropdown };
})();
