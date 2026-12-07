/* ============================================================
   BLUE Field App — BOOT / ROUTER / EVENTOS
   ============================================================ */
'use strict';

const ROUTES = ['home', 'lojas', 'auditoria', 'catalogo', 'relatorio', 'sobre'];

function currentRoute() {
  const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return ROUTES.includes(h) ? h : 'home';
}
function go(route) {
  const target = '#/' + route;
  if (location.hash === target) {
    closeSheet();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  } else {
    location.hash = target;
  }
}
function rerenderKeepScroll() {
  const y = window.scrollY;
  render();
  requestAnimationFrame(() => window.scrollTo(0, y));
}

function updateNav(route) {
  $$('[data-nav]').forEach((el) => el.classList.toggle('active', el.dataset.nav === route));
  $$('.side-nav a').forEach((el) => el.classList.toggle('active', el.dataset.route === route));
}
function updateStoreChip() {
  const store = currentStore();
  const a = store.audit;
  const dot = a.status === 'done' && a.updatedAt ? 'var(--ok)' : a.updatedAt ? 'var(--warn)' : 'var(--muted-2)';
  const chip = $('#storeChip');
  if (!chip) return;
  chip.innerHTML = `<span class="avatar round" style="--c:${store.color}">${esc(store.short)}</span>
    <span class="sc-name">${esc(store.name)}</span>
    <span class="sc-dot" style="background:${dot}"></span>
    <svg class="ic sc-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
}

function render() {
  const route = currentRoute();
  updateNav(route);
  updateStoreChip();

  const app = $('#app');
  if (!app) return;
  if (route === 'home') app.innerHTML = renderHome();
  else if (route === 'lojas') app.innerHTML = renderLojas();
  else if (route === 'auditoria') app.innerHTML = renderAuditoria();
  else if (route === 'catalogo') app.innerHTML = renderCatalogo();
  else if (route === 'relatorio') app.innerHTML = renderRelatorio();
  else if (route === 'sobre') app.innerHTML = renderSobre();

  const titles = {
    home: 'Início', lojas: 'Pontos de venda', auditoria: 'Auditoria RED',
    catalogo: 'Catálogo de SKUs', relatorio: 'Relatório executivo', sobre: 'Metodologia'
  };
  document.title = `BLUE Field · ${titles[route]}`;
}

/* ---------- Utilitários de filtro ---------- */
function filterList(list, q, cat, focusOnly, countId) {
  const rows = $$(`[data-list="${list}"]`);
  const term = norm(q).trim();
  let n = 0;
  rows.forEach((r) => {
    const ok = (!term || (r.dataset.text || '').includes(term))
      && (cat === 'todos' || r.dataset.cat === cat)
      && (!focusOnly || r.dataset.focus === '1');
    r.hidden = !ok;
    if (ok) n++;
  });
  const el = $('#' + countId);
  if (el) {
    if (list === 'price') el.textContent = `${n} de ${rows.length} SKUs presentes`;
    else el.textContent = `${n} de ${rows.length} SKUs`;
  }
}

function updatePriceBadge(id) {
  const s = SKUS.find((x) => x.id === id);
  const it = currentAudit().items[id];
  if (!s || !it) return;
  const flag = priceFlag(s, it);
  const el = document.querySelector(`[data-price-flag="${id}"]`);
  if (el) { el.className = 'price-flag ' + flag.cls; el.textContent = flag.label; }
}

function refreshCoolerUI() {
  const v = currentAudit().coolerShare;
  const val = $('#coolerValue');
  if (val) val.textContent = v + '%';
  const badge = $('#coolerBadge');
  if (badge) {
    badge.textContent = v + '%';
    badge.className = 'badge ' + (v >= 60 ? 'ok' : v >= 45 ? 'warn' : 'bad');
  }
}

function resetAll() {
  const auditor = state.auditor;
  const sel = state.selectedStore;
  state = blankState();
  state.auditor = auditor;
  state.selectedStore = sel;
  ui = { step: 1, cat: 'todos', searchAudit: '', searchPrice: '', searchCatalog: '', step2All: false, catCatalog: 'todos', catalogFocus: false };
  persistNow();
  closeSheet();
  toast('Auditorias zeradas. Checklists em branco.', 'ok');
  render();
  window.scrollTo({ top: 0 });
}

/* ---------- Cliques ---------- */
function onClick(e) {
  if (e.target.classList && e.target.classList.contains('sheet-overlay')) { closeSheet(); return; }

  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;

  switch (act) {
    case 'close-sheet':
      closeSheet();
      break;

    case 'store-picker':
      openStoreSheet();
      break;

    case 'pick-store': {
      const id = el.dataset.store;
      if (!state.stores[id]) return;
      const changed = state.selectedStore !== id;
      state.selectedStore = id;
      if (currentRoute() === 'auditoria' && changed) ui.step = 1;
      save();
      closeSheet();
      render();
      break;
    }

    case 'settings':
      openSettings();
      break;

    case 'go': {
      const route = el.dataset.route;
      closeSheet();
      if (route) go(route);
      break;
    }

    case 'start-audit':
      ui.step = 1;
      ui.cat = 'todos';
      if (currentRoute() !== 'auditoria') go('auditoria');
      else { render(); window.scrollTo({ top: 0 }); }
      break;

    case 'audit-store': {
      const id = el.dataset.store;
      if (state.stores[id]) state.selectedStore = id;
      ui.step = 1;
      ui.cat = 'todos';
      ui.searchAudit = '';
      save();
      closeSheet();
      go('auditoria');
      toast(`Auditando ${state.stores[state.selectedStore] ? STORES.find((s) => s.id === state.selectedStore).name : ''}`, 'ok');
      break;
    }

    case 'open-store-report': {
      const id = el.dataset.store;
      if (state.stores[id]) state.selectedStore = id;
      save();
      closeSheet();
      go('relatorio');
      break;
    }

    case 'go-audit-step': {
      const n = Number(el.dataset.step) || 1;
      const m = computeMetrics(currentAudit());
      if (n > 1 && m.audited === 0) { toast('Avalie a presença de pelo menos um SKU foco primeiro.', 'warn'); ui.step = 1; }
      else ui.step = clamp(n, 1, 4);
      closeSheet();
      if (currentRoute() !== 'auditoria') go('auditoria');
      else { render(); window.scrollTo({ top: 0 }); }
      break;
    }

    case 'step': {
      const n = Number(el.dataset.step) || 1;
      const m = computeMetrics(currentAudit());
      if (n > 1 && m.audited === 0) { toast('Avalie a presença de pelo menos um SKU foco primeiro.', 'warn'); return; }
      ui.step = clamp(n, 1, 4);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }

    case 'prev-step':
      ui.step = clamp(ui.step - 1, 1, 4);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'next-step': {
      if (ui.step === 1) {
        const m = computeMetrics(currentAudit());
        if (m.audited === 0) { toast('Avalie a presença de pelo menos um SKU foco para continuar.', 'warn'); return; }
      }
      ui.step = clamp(ui.step + 1, 1, 4);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }

    case 'finalize':
      finalizeAudit();
      break;

    case 'presence': {
      const id = el.dataset.sku;
      const val = el.dataset.val === '1';
      const a = currentAudit();
      const it = a.items[id];
      if (!it) return;
      it.present = val;
      it.fronts = val ? Math.max(1, it.fronts || 1) : 0;
      a.updatedAt = Date.now();
      if (a.status === 'done') a.status = 'draft';
      save();
      rerenderKeepScroll();
      break;
    }

    case 'fronts': {
      const id = el.dataset.sku;
      const delta = Number(el.dataset.delta) || 0;
      const a = currentAudit();
      const it = a.items[id];
      if (!it) return;
      it.fronts = clamp((it.fronts || 1) + delta, 1, 12);
      a.updatedAt = Date.now();
      save();
      render();
      break;
    }

    case 'audit-cat': {
      ui.cat = el.dataset.cat || 'todos';
      render();
      break;
    }

    case 'catalog-cat': {
      ui.catCatalog = el.dataset.cat || 'todos';
      render();
      break;
    }

    case 'catalog-focus': {
      ui.catalogFocus = !ui.catalogFocus;
      render();
      break;
    }

    case 'toggle-step2-all': {
      ui.step2All = !ui.step2All;
      render();
      break;
    }

    case 'bulk-present': {
      const cat = el.dataset.cat || 'todos';
      if (cat === 'todos') {
        openConfirm({
          title: 'Marcar todos os SKUs como presentes?',
          text: 'Isso definirá os 71 SKUs como presentes com 1 frente. Você ainda poderá ajustar item a item. Use apenas se a loja realmente tiver o portfólio completo.',
          label: 'Marcar os 71',
          action: 'do-bulk-all',
          danger: false
        });
      } else {
        markAllPresent(cat);
        render();
        toast('SKUs da categoria marcados como presentes.', 'ok');
      }
      break;
    }

    case 'do-bulk-all':
      markAllPresent('todos');
      closeSheet();
      render();
      toast('Todos os SKUs marcados como presentes.', 'ok');
      break;

    case 'markdown':
    case 'cooler': {
      const id = el.dataset.sku;
      const a = currentAudit();
      const it = a.items[id];
      if (!it) return;
      it[act] = !it[act];
      a.updatedAt = Date.now();
      save();
      rerenderKeepScroll();
      break;
    }

    case 'toggle-contam': {
      const brand = el.dataset.brand;
      const a = currentAudit();
      const idx = a.contamination.indexOf(brand);
      if (idx >= 0) a.contamination.splice(idx, 1);
      else a.contamination.push(brand);
      a.updatedAt = Date.now();
      save();
      rerenderKeepScroll();
      break;
    }

    case 'add-photo': {
      const inp = $('#photoInput');
      if (inp) inp.click();
      break;
    }

    case 'del-photo': {
      const a = currentAudit();
      a.photos = a.photos.filter((p) => p.id !== el.dataset.id);
      a.updatedAt = Date.now();
      persistNow();
      rerenderKeepScroll();
      break;
    }

    case 'add-competitor':
      openCompetitorSheet();
      break;

    case 'save-competitor': {
      const brand = $('#compBrand')?.value || '';
      const product = ($('#compProduct')?.value || '').trim();
      const price = parseFloat($('#compPrice')?.value || '');
      if (!product) { toast('Informe o produto do concorrente.', 'warn'); return; }
      if (!(price > 0)) { toast('Informe um preço válido.', 'warn'); return; }
      const a = currentAudit();
      a.competitors.push({ id: uid(), brand, product, price });
      a.updatedAt = Date.now();
      persistNow();
      closeSheet();
      rerenderKeepScroll();
      toast('Preço de concorrente registrado.', 'ok');
      break;
    }

    case 'del-competitor': {
      const a = currentAudit();
      a.competitors = a.competitors.filter((c) => c.id !== el.dataset.id);
      a.updatedAt = Date.now();
      persistNow();
      rerenderKeepScroll();
      break;
    }

    case 'sku':
      openSkuSheet(el.dataset.sku);
      break;

    case 'audit-sku': {
      const id = el.dataset.sku;
      ui.step = 1;
      ui.cat = 'todos';
      ui.searchAudit = id;
      closeSheet();
      if (currentRoute() !== 'auditoria') go('auditoria');
      else { render(); window.scrollTo({ top: 0 }); }
      break;
    }

    case 'export-csv':
      exportCSV();
      break;

    case 'export-backup':
      exportBackup();
      break;

    case 'import-backup': {
      const inp = $('#backupInput');
      if (inp) inp.click();
      break;
    }

    case 'share':
      shareReport();
      break;

    case 'print-report':
      printReport();
      break;

    case 'install':
      installApp();
      break;

    case 'hide-demo':
      state.hideDemo = true;
      save();
      render();
      break;

    case 'reset-all':
      openConfirm({
        title: 'Zerar todas as auditorias?',
        text: 'Todas as notas, fotos, preços e históricos das 5 lojas serão apagados deste dispositivo. Exporte um backup antes se precisar guardar os dados.',
        label: 'Zerar dados',
        action: 'do-reset'
      });
      break;

    case 'do-reset':
      resetAll();
      break;

    case 'save-auditor': {
      const name = ($('#auditorName')?.value || '').trim();
      state.auditor = name || 'Consultor Blue';
      save();
      closeSheet();
      toast('Ajustes salvos.', 'ok');
      render();
      break;
    }

    default:
      break;
  }
}

/* ---------- Digitação ---------- */
function onInput(e) {
  const t = e.target;
  if (!t) return;

  if (t.dataset && t.dataset.search) {
    const kind = t.dataset.search;
    if (kind === 'audit') { ui.searchAudit = t.value; filterList('audit', t.value, ui.cat, false, 'auditCount'); }
    else if (kind === 'price') { ui.searchPrice = t.value; filterList('price', t.value, ui.cat, false, 'priceCount'); }
    else if (kind === 'catalog') { ui.searchCatalog = t.value; filterList('catalog', t.value, ui.catCatalog, ui.catalogFocus, 'catalogCount'); }
    return;
  }

  if (t.dataset && t.dataset.price) {
    const a = currentAudit();
    const it = a.items[t.dataset.price];
    if (!it) return;
    const v = parseFloat(t.value);
    it.price = isNaN(v) ? 0 : v;
    a.updatedAt = Date.now();
    if (a.status === 'done') a.status = 'draft';
    updatePriceBadge(t.dataset.price);
    save();
    return;
  }

  if (t.dataset && t.dataset.note) {
    const a = currentAudit();
    const it = a.items[t.dataset.note];
    if (!it) return;
    it.note = t.value;
    a.updatedAt = Date.now();
    save();
    return;
  }

  if (t.dataset && 'cooler' in t.dataset) {
    const a = currentAudit();
    a.coolerShare = clamp(parseInt(t.value, 10) || 0, 0, 100);
    a.updatedAt = Date.now();
    refreshCoolerUI();
    save();
    return;
  }
}

/* ---------- Mudanças ---------- */
function onChange(e) {
  const t = e.target;
  if (!t) return;

  if (t.dataset && t.dataset.expiry) {
    const a = currentAudit();
    const it = a.items[t.dataset.expiry];
    if (!it) return;
    it.expiry = t.value;
    a.updatedAt = Date.now();
    if (a.status === 'done') a.status = 'draft';
    save();
    rerenderKeepScroll();
    return;
  }

  if (t.dataset && t.dataset.price) {
    const a = currentAudit();
    const it = a.items[t.dataset.price];
    if (!it) return;
    const v = parseFloat(t.value);
    it.price = isNaN(v) ? 0 : v;
    t.value = it.price ? String(it.price) : '';
    updatePriceBadge(t.dataset.price);
    save();
    return;
  }

  if (t.id === 'photoInput') {
    handlePhotos(t.files);
    t.value = '';
    return;
  }

  if (t.id === 'backupInput') {
    if (t.files && t.files[0]) importBackup(t.files[0]);
    t.value = '';
  }
}

/* ---------- Inicialização ---------- */
function boot() {
  render();

  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#modal-root') && $('#modal-root').innerHTML) closeSheet();
  });

  window.addEventListener('hashchange', () => {
    closeSheet();
    render();
    window.scrollTo({ top: 0 });
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    toast('BLUE Field instalado no dispositivo.', 'ok');
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
