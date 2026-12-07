/* ============================================================
   BLUE Field App — CORE
   Estado, persistência, motor de KPIs e recomendações
   Consultoria Blue · Base RED Coca-Cola · FEFO
   ============================================================ */
'use strict';

/* ---------- Utilidades ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const brl = (v) => (v == null || v === '' || isNaN(v)) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v, d = 1) => (v == null || isNaN(v)) ? '—' : `${Number(v).toFixed(d).replace('.', ',')}%`;
const round1 = (v) => (v == null || isNaN(v)) ? null : Math.round(v * 10) / 10;
const norm = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const DAY = 86400000;

const CAT_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.name, c.slug]));
const CAT_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));
const BRAND_PALETTE = ['#0b5fff', '#7c3aed', '#0891b2', '#e11d48', '#ea580c', '#0eab70', '#d97706', '#334155'];
function brandColor(brand) {
  let h = 0;
  for (let i = 0; i < brand.length; i++) h = (h * 31 + brand.charCodeAt(i)) >>> 0;
  return BRAND_PALETTE[h % BRAND_PALETTE.length];
}

function dayISO(offset = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (isNaN(d)) return '—';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
function fmtDateShort(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function relDate(ts) {
  if (!ts) return 'sem auditoria';
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / DAY);
  if (isNaN(diff)) return '—';
  if (diff <= 0) return 'hoje';
  if (diff === 1) return 'ontem';
  if (diff < 30) return `há ${diff} dias`;
  return fmtDate(ts);
}
function daysUntil(iso) {
  if (!iso) return null;
  const parts = String(iso).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => isNaN(n))) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / DAY);
}
function daysLabel(d) {
  if (d == null) return '';
  if (d < 0) return `vencido há ${Math.abs(d)}d`;
  if (d === 0) return 'vence hoje';
  return `vence em ${d}d`;
}

/* ---------- Ícones ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  store: '<path d="M4 9h16l-1.4-5.5H5.4L4 9Z"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="m8.5 12.5 2.2 2.2 4.8-4.8"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  chart: '<path d="M3 20h18"/><path d="M6 20v-6"/><path d="M11 20V8"/><path d="M16 20V4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17.2" r=".8" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r=".8" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9L12 3Z"/>',
  install: '<path d="M12 3v10"/><path d="m8 9 4 4 4-4"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  snow: '<path d="M12 2v20M4 7l16 10M20 7 4 17"/>',
  tag: '<path d="m20.6 13.6-7 7a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.8 7.8a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  arrow: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L21 15"/><path d="M21 20v-5h-5"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3"/><path d="M8 14h8v7H8z"/>',
  settings: '<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'
};
function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ---------- Estado ---------- */
const LS_KEY = 'blue_field_app_v1';
const APP_VERSION = '1.0.0';

function emptyAudit() {
  const items = {};
  SKUS.forEach((s) => {
    items[s.id] = { present: null, fronts: 0, price: s.shelf, expiry: '', markdown: false, cooler: false, note: '' };
  });
  return {
    status: 'draft',
    updatedAt: null,
    auditor: '',
    items,
    coolerShare: 60,
    contamination: [],
    photos: [],
    competitors: []
  };
}
function emptyStore() {
  return { audit: emptyAudit(), history: [], demo: false };
}
function blankState() {
  const st = {
    version: 1,
    auditor: 'Consultor Blue',
    selectedStore: STORES[0].id,
    hideDemo: false,
    stores: {}
  };
  STORES.forEach((s) => { st.stores[s.id] = emptyStore(); });
  return st;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEED_VISIT_DAYS = { supermercado14: 2, grick: 4, jauserve: 6, assai: 1, atacadao: 9 };

function seedState() {
  const st = blankState();
  STORES.forEach((store) => {
    const rnd = mulberry32(store.seed * 7919 + 11);
    const items = {};
    SKUS.forEach((s) => {
      const bias = s.focus ? 0.06 : -0.02;
      const present = rnd() < Math.min(0.985, store.profile + bias + (rnd() - 0.5) * 0.15);
      let fronts = present ? 1 + Math.floor(rnd() * 4) : 0;
      let price = s.shelf;
      if (present) {
        const r = rnd();
        if (r < 0.09) price = +(s.shelf * 1.14).toFixed(2);
        else if (r < 0.15) price = +(s.shelf * 1.28).toFixed(2);
        else if (r < 0.23) price = +(s.shelf * 0.93).toFixed(2);
      }
      let expiry = '', markdown = false, cooler = false;
      if (present && rnd() < 0.085) {
        expiry = dayISO(6 + Math.floor(rnd() * 24));
        const h = rnd();
        if (h < 0.5) markdown = true; else if (h < 0.78) cooler = true;
      }
      items[s.id] = { present, fronts, price, expiry, markdown, cooler, note: '' };
    });
    const coolerShare = Math.round(clamp(56 + store.profile * 34 + (rnd() - 0.5) * 8, 35, 96));
    const contamination = store.profile > 0.9 ? [] : store.profile > 0.8 ? ['Coca-Cola'] : ['Coca-Cola', 'Heineken'];
    const competitors = [
      { brand: 'Coca-Cola', product: 'Coca-Cola Original Lata 350ml', price: 3.49 },
      { brand: 'Heineken', product: 'Heineken Long Neck 330ml', price: 6.29 },
      { brand: 'Red Bull', product: 'Red Bull Energy Drink 250ml', price: 9.49 }
    ].map((c) => ({ ...c, price: +(c.price * (0.94 + rnd() * 0.12)).toFixed(2) }));

    const audit = {
      status: 'done',
      updatedAt: Date.now() - (SEED_VISIT_DAYS[store.id] || 5) * DAY,
      auditor: 'Consultoria Blue',
      items, coolerShare, contamination, photos: [], competitors
    };

    const cur = computeMetrics(audit);
    const history = [];
    let iep = cur.iep == null ? 76 : cur.iep;
    for (let i = 3; i >= 1; i--) {
      iep = clamp(iep - 2.5 - rnd() * 4.5, 45, 98);
      history.push({
        date: Date.now() - (SEED_VISIT_DAYS[store.id] + i * 13) * DAY,
        iep: round1(iep),
        coverage: round1(Math.min(99, iep + 2.5)),
        trp: round1(Math.max(1, 100 - iep)),
        ivc: round1(Math.min(100, iep + 9))
      });
    }

    st.stores[store.id] = { audit, history, demo: true };
  });
  return st;
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || !p.stores) return null;
    const base = blankState();
    base.auditor = p.auditor || base.auditor;
    base.selectedStore = STORES.some((s) => s.id === p.selectedStore) ? p.selectedStore : base.selectedStore;
    base.hideDemo = !!p.hideDemo;
    STORES.forEach((s) => {
      const src = p.stores[s.id];
      if (!src) return;
      const dst = base.stores[s.id];
      dst.demo = !!src.demo;
      dst.history = Array.isArray(src.history) ? src.history : [];
      if (src.audit) {
        dst.audit = { ...dst.audit, ...src.audit, items: { ...dst.audit.items } };
        Object.keys(dst.audit.items).forEach((id) => {
          if (src.audit.items && src.audit.items[id]) dst.audit.items[id] = { ...dst.audit.items[id], ...src.audit.items[id] };
        });
        dst.audit.photos = Array.isArray(src.audit.photos) ? src.audit.photos : [];
        dst.audit.contamination = Array.isArray(src.audit.contamination) ? src.audit.contamination : [];
        dst.audit.competitors = Array.isArray(src.audit.competitors) ? src.audit.competitors : [];
      }
    });
    return base;
  } catch (e) {
    console.warn('Falha ao carregar dados locais', e);
    return null;
  }
}

let state = loadState() || seedState();
let ui = {
  step: 1,
  cat: 'todos',
  searchAudit: '',
  searchPrice: '',
  searchCatalog: '',
  step2All: false,
  catCatalog: 'todos',
  catalogFocus: false
};
let deferredPrompt = null;

function currentStore() {
  const meta = STORES.find((s) => s.id === state.selectedStore) || STORES[0];
  return { ...meta, ...(state.stores[meta.id] || {}) };
}
function currentAudit() { return state.stores[state.selectedStore].audit; }
function getStore(id) { return state.stores[id]; }

let saveTimer = null;
function persistNow() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; }
  catch (e) { return false; }
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persistNow, 250);
}

/* ---------- Motor de KPIs ---------- */
function computeMetrics(audit) {
  const items = audit.items || {};
  const focus = SKUS.filter((s) => s.focus);
  let audited = 0, present = 0, absent = 0, criteria = 0;
  let critTotal = 0, critOk = 0, priceOver = 0, priceUnder = 0;
  let marginSum = 0, marginN = 0;

  focus.forEach((s) => {
    const it = items[s.id];
    if (!it || it.present == null) return;
    audited++;
    if (it.present) {
      present++;
      let c = 1;
      if ((it.fronts || 0) >= 2) c++;
      if (it.price > 0 && Math.abs(it.price - s.shelf) / s.shelf <= 0.08) c++;
      criteria += c;
    } else {
      absent++;
    }
  });

  SKUS.forEach((s) => {
    const it = items[s.id];
    if (!it || it.present !== true) return;
    if (it.price > 0) {
      const m = (it.price - s.factory) / it.price * 100;
      if (m > 0) { marginSum += m; marginN++; }
    }
    if (it.price > s.shelf * 1.08) priceOver++;
    if (it.price > 0 && it.price < s.shelf * 0.92) priceUnder++;
    const d = daysUntil(it.expiry);
    if (d != null && d <= 30) {
      critTotal++;
      if (it.markdown || it.cooler) critOk++;
    }
  });

  return {
    audited,
    focusTotal: focus.length,
    present,
    absent,
    coverage: audited ? (present / audited) * 100 : null,
    trp: audited ? (absent / audited) * 100 : null,
    iep: audited ? (criteria / (audited * 3)) * 100 : null,
    ivc: critTotal ? (critOk / critTotal) * 100 : (audited ? 100 : null),
    critical: critTotal,
    criticalOk: critOk,
    priceOver,
    priceUnder,
    margin: marginN ? marginSum / marginN : null,
    coolerShare: audit.coolerShare
  };
}

function categoryStats(audit) {
  return CATEGORIES.map((c) => {
    const group = SKUS.filter((s) => s.cat === c.name && s.focus);
    const items = group.map((s) => audit.items[s.id]).filter((it) => it && it.present != null);
    const present = items.filter((i) => i.present).length;
    return {
      ...c,
      focusTotal: group.length,
      audited: items.length,
      present,
      coverage: items.length ? (present / items.length) * 100 : null
    };
  });
}

function toneFor(value, kind = 'high') {
  if (value == null) return 'muted';
  if (kind === 'trp') return value <= 3 ? 'ok' : value <= 8 ? 'warn' : 'bad';
  if (kind === 'ivc') return value >= 100 ? 'ok' : value >= 80 ? 'warn' : 'bad';
  if (kind === 'margin') return value >= 25 ? 'ok' : value >= 18 ? 'warn' : 'bad';
  return value >= 90 ? 'ok' : value >= 75 ? 'warn' : 'bad';
}
function toneColor(tone) {
  return tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : tone === 'bad' ? 'var(--bad)' : tone === 'blue' ? 'var(--blue-600)' : 'var(--muted-2)';
}

/* ---------- Recomendações (Guided Selling) ---------- */
function buildRecommendations(store, m) {
  const audit = store.audit;
  const out = [];
  const items = audit.items;

  const ruptures = SKUS.filter((s) => s.focus && items[s.id] && items[s.id].present === false)
    .sort((a, b) => b.shelf - a.shelf);
  ruptures.slice(0, 3).forEach((s) => {
    out.push({
      sev: 'bad', icon: 'alert', step: 1,
      title: `Repor ${s.name}`,
      text: `SKU foco ausente na gôndola. ${s.action}`
    });
  });
  if (ruptures.length > 3) {
    out.push({
      sev: 'bad', icon: 'layers', step: 1,
      title: `+${ruptures.length - 3} SKUs foco em ruptura`,
      text: 'Priorize a reposição pela curva de maior preço e margem. Verifique estoque e solicite transferência.'
    });
  }

  const over = SKUS.filter((s) => {
    const it = items[s.id];
    return it && it.present === true && it.price > s.shelf * 1.08;
  }).sort((a, b) => (items[b.id].price / b.shelf) - (items[a.id].price / a.shelf));
  over.slice(0, 2).forEach((s) => {
    const it = items[s.id];
    const diff = (it.price / s.shelf - 1) * 100;
    out.push({
      sev: 'warn', icon: 'tag', step: 2,
      title: `Reajustar preço de ${s.name}`,
      text: `Praticado ${brl(it.price)} vs sugerido ${brl(s.shelf)} (+${diff.toFixed(0)}%). Alinhe com a política de gôndola.`
    });
  });

  const crit = SKUS.filter((s) => {
    const it = items[s.id];
    if (!it || it.present !== true) return false;
    const d = daysUntil(it.expiry);
    return d != null && d <= 30 && !(it.markdown || it.cooler);
  }).sort((a, b) => (daysUntil(items[a.id].expiry) - daysUntil(items[b.id].expiry)));
  crit.slice(0, 2).forEach((s) => {
    const d = daysUntil(items[s.id].expiry);
    out.push({
      sev: 'bad', icon: 'alert', step: 2,
      title: `FEFO: ${s.name}`,
      text: `${daysLabel(d)} sem tratamento. Solicite rebaixo e/ou realoque para a geladeira de maior fluxo.`
    });
  });
  if (crit.length > 2) {
    out.push({
      sev: 'warn', icon: 'calendar', step: 2,
      title: `+${crit.length - 2} SKUs com validade crítica`,
      text: 'Há itens ≤30 dias sem rebaixo nem realocação para refrigeração. Priorize o vencimento mais próximo.'
    });
  }

  if (audit.coolerShare < 60) {
    out.push({
      sev: 'warn', icon: 'snow', step: 3,
      title: 'Ampliar Share of Cold',
      text: `Participação Ambev na área gelada em ${audit.coolerShare}% (meta ≥60%). Negocie frentes extras e pureza visual.`
    });
  }
  if (audit.contamination.length) {
    out.push({
      sev: 'warn', icon: 'layers', step: 3,
      title: 'Reduzir contaminação na geladeira',
      text: `Concorrentes identificados: ${audit.contamination.join(', ')}. Reorganize a área gelada para priorizar o portfólio Ambev.`
    });
  }
  if (!out.length) {
    out.push({
      sev: 'ok', icon: 'check', step: 4,
      title: 'Execução dentro da meta',
      text: 'Mix, preço, validade e área gelada estão aderentes. Registre as evidências fotográficas e mantenha a frequência de auditoria.'
    });
  }
  return out;
}

function auditStatusBadge(store) {
  const a = store.audit;
  if (a.status === 'done' && a.updatedAt) return '<span class="badge ok"><span class="dot"></span>Concluída</span>';
  if (a.updatedAt) return '<span class="badge warn"><span class="dot"></span>Rascunho</span>';
  return '<span class="badge"><span class="dot"></span>Não iniciada</span>';
}
