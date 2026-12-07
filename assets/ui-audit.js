/* ============================================================
   BLUE Field App — AUDITORIA (presença + preço/FEFO)
   ============================================================ */

const WIZ_STEPS = [
  { n: 1, label: 'Presença' },
  { n: 2, label: 'Preço' },
  { n: 3, label: 'Geladeira' },
  { n: 4, label: 'Resumo' }
];

function auditHeader(store, m) {
  return `<button class="back" data-act="go" data-route="lojas">${icon('arrow', 'ic')} Pontos de venda</button>
  <div class="audit-title">
    <div>
      <span class="eyebrow">AUDITORIA RED · ${esc(store.type.toUpperCase())}</span>
      <h1>${esc(store.name)}</h1>
      <p>${esc(store.city)} · ${store.audit.updatedAt ? relDate(store.audit.updatedAt) : 'visita em andamento'} · ${m.audited}/${m.focusTotal} SKUs foco avaliados</p>
    </div>
    ${auditStatusBadge(store)}
  </div>
  <div class="audit-bar">
    <div class="progress ${m.iep == null ? '' : toneFor(m.iep)}"><span style="width:${m.focusTotal ? (m.audited / m.focusTotal) * 100 : 0}%"></span></div>
    <span>${m.audited}/${m.focusTotal}</span>
  </div>
  <div class="wiz">
    ${WIZ_STEPS.map((s) => `<button class="wiz-step ${ui.step === s.n ? 'active' : ''} ${ui.step > s.n ? 'done' : ''}" data-act="step" data-step="${s.n}">
      <span class="num">${ui.step > s.n ? '✓' : s.n}</span><span class="lbl">${s.label}</span>
    </button>`).join('')}
  </div>`;
}

function renderAuditoria() {
  const store = currentStore();
  const audit = store.audit;
  const m = computeMetrics(audit);
  const body = ui.step === 1 ? stepPresence(store, audit)
    : ui.step === 2 ? stepPrice(store, audit, m)
    : ui.step === 3 ? stepCooler(store, audit)
    : stepSummary(store, audit, m);
  return `<div class="audit-head">${auditHeader(store, m)}</div>
  ${body}
  <div class="audit-nav">
    <button class="btn ghost" data-act="prev-step" ${ui.step === 1 ? 'disabled' : ''}>Voltar</button>
    ${ui.step < 4
      ? `<button class="btn primary" data-act="next-step">Continuar ${icon('arrow')}</button>`
      : `<button class="btn success" data-act="finalize" ${m.audited === 0 ? 'disabled' : ''}>${icon('check')} Finalizar auditoria</button>`}
  </div>`;
}

/* ---------- Etapa 1: Presença & frentes ---------- */
function skuRow(s, it) {
  const isIn = it.present === true;
  const isOut = it.present === false;
  const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub} ${s.pack}`);
  return `<div class="sku-row ${isIn ? 'is-in' : ''} ${isOut ? 'is-out' : ''}"
      data-list="audit" data-sku="${s.id}" data-cat="${CAT_SLUG[s.cat]}" data-focus="${s.focus ? '1' : '0'}" data-text="${esc(text)}">
    <div class="sku-info">
      ${s.focus ? '<span class="focus-flag" title="SKU foco RED">★</span>' : ''}
      <div>
        <b>${esc(s.name)}</b>
        <small>${esc(s.brand)} · ${esc(s.pack)} · ${s.id}</small>
        <span class="cat-tag">${esc(s.sub)}</span>
      </div>
    </div>
    <div class="sku-controls">
      <div class="seg" role="group" aria-label="Presença de ${esc(s.name)}">
        <button data-act="presence" data-sku="${s.id}" data-val="1" class="${isIn ? 'on in' : ''}" aria-pressed="${isIn}">${icon('check')} Presente</button>
        <button data-act="presence" data-sku="${s.id}" data-val="0" class="${isOut ? 'on out' : ''}" aria-pressed="${isOut}">Ruptura</button>
      </div>
      ${isIn ? `<div class="stepper" aria-label="Frentes de ${esc(s.name)}">
        <button data-act="fronts" data-sku="${s.id}" data-delta="-1" aria-label="Diminuir frentes">${icon('minus')}</button>
        <span><b>${it.fronts || 1}</b> frentes</span>
        <button data-act="fronts" data-sku="${s.id}" data-delta="1" aria-label="Aumentar frentes">${icon('plus')}</button>
      </div>` : ''}
    </div>
  </div>`;
}

function stepPresence(store, audit) {
  const q = norm(ui.searchAudit).trim();
  const catName = ui.cat === 'todos' ? 'os 71 SKUs' : CAT_BY_SLUG[ui.cat]?.name || 'a categoria';
  let visible = 0;
  const rows = SKUS.map((s) => {
    const matchCat = ui.cat === 'todos' || CAT_SLUG[s.cat] === ui.cat;
    const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub} ${s.pack}`);
    const matchQ = !q || text.includes(q);
    const shown = matchCat && matchQ;
    if (shown) visible++;
    const row = skuRow(s, audit.items[s.id]);
    return shown ? row : row.replace('class="sku-row', 'hidden class="sku-row');
  }).join('');

  return `
  <div class="audit-toolbar">
    <div class="search">${icon('search')}<input id="searchAudit" data-search="audit" value="${esc(ui.searchAudit)}" placeholder="Buscar por SKU, marca ou código" autocomplete="off"></div>
    <div class="cat-scroll">
      <button class="chip ${ui.cat === 'todos' ? 'active' : ''}" data-act="audit-cat" data-cat="todos">Todos <span class="count">71</span></button>
      ${CATEGORIES.map((c) => `<button class="chip ${ui.cat === c.slug ? 'active' : ''}" data-act="audit-cat" data-cat="${c.slug}">${esc(c.name)} <span class="count">${c.count}</span></button>`).join('')}
    </div>
    <div class="toolbar-foot">
      <span id="auditCount">${visible} de ${SKUS.length} SKUs</span>
      <button class="link" data-act="bulk-present" data-cat="${ui.cat}">Marcar ${esc(catName)} como presente</button>
    </div>
  </div>

  <p class="muted small" style="margin:0 2px 10px">Avalie a presença e o número de frentes. Itens com <span style="color:#b0740b;font-weight:700">★</span> são foco RED (must-have).</p>

  <div class="sku-list" id="auditList">${rows}</div>`;
}

/* ---------- Etapa 2: Preço, validade e FEFO ---------- */
function priceFlag(s, it) {
  if (it.price == null || it.price === '' || isNaN(it.price) || it.price <= 0) return { cls: 'muted', label: 'sem preço' };
  const diff = (it.price / s.shelf - 1) * 100;
  if (diff > 8) return { cls: 'bad', label: `+${diff.toFixed(0)}% acima` };
  if (diff < -8) return { cls: 'warn', label: `${diff.toFixed(0)}% abaixo` };
  return { cls: 'ok', label: 'preço aderente' };
}

function priceRow(s, it) {
  const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub}`);
  const flag = priceFlag(s, it);
  const d = daysUntil(it.expiry);
  const critical = d != null && d <= 30;
  const fefoClass = d != null && d <= 7 ? '' : 'warn';
  return `<div class="price-row" data-list="price" data-sku="${s.id}" data-cat="${CAT_SLUG[s.cat]}" data-focus="${s.focus ? '1' : '0'}" data-text="${esc(text)}">
    <div class="pr-head">
      <div>
        <b>${s.focus ? '<span style="color:#b0740b">★</span> ' : ''}${esc(s.name)}</b>
        <small>${esc(s.brand)} · ${esc(s.pack)} · sugerido ${brl(s.shelf)}</small>
      </div>
      <span class="price-flag ${flag.cls}" data-price-flag="${s.id}">${flag.label}</span>
    </div>
    <div class="pr-grid">
      <label class="field">
        <span>Preço praticado</span>
        <div class="input-money"><span>R$</span><input type="number" step="0.01" min="0" inputmode="decimal" value="${it.price == null ? '' : it.price}" data-price="${s.id}" aria-label="Preço praticado de ${esc(s.name)}"></div>
        <small>Sugerido: ${brl(s.shelf)}</small>
      </label>
      <label class="field">
        <span>Validade</span>
        <input type="date" value="${it.expiry || ''}" data-expiry="${s.id}" aria-label="Validade de ${esc(s.name)}">
        <small>${critical ? (d < 0 ? `Vencido há ${Math.abs(d)} dias` : `FEFO: ${daysLabel(d)}`) : 'Sem validade crítica'}</small>
      </label>
    </div>
    ${critical ? `<div class="fefo ${fefoClass}">
      <div class="fefo-top">${icon('alert')} ${d < 0 ? `Produto vencido há ${Math.abs(d)} dias` : `Validade crítica — ${daysLabel(d)}`} · ação FEFO obrigatória</div>
      <div class="fefo-actions">
        <button data-act="markdown" data-sku="${s.id}" class="${it.markdown ? 'on' : ''}" aria-pressed="${!!it.markdown}">${icon('tag')} Rebaixo solicitado</button>
        <button data-act="cooler" data-sku="${s.id}" class="cooler ${it.cooler ? 'on' : ''}" aria-pressed="${!!it.cooler}">${icon('snow')} Realocado p/ geladeira</button>
      </div>
    </div>` : ''}
    <input class="input note-input" data-note="${s.id}" value="${esc(it.note || '')}" placeholder="Observação (opcional)">
  </div>`;
}

function stepPrice(store, audit, m) {
  const present = SKUS.filter((s) => audit.items[s.id] && audit.items[s.id].present === true);
  const base = ui.step2All ? present : present.filter((s) => s.focus);
  const q = norm(ui.searchPrice).trim();
  let visible = 0;
  const rows = base.map((s) => {
    const matchCat = ui.cat === 'todos' || CAT_SLUG[s.cat] === ui.cat;
    const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub}`);
    const matchQ = !q || text.includes(q);
    const shown = matchCat && matchQ;
    if (shown) visible++;
    const row = priceRow(s, audit.items[s.id]);
    return shown ? row : row.replace('class="price-row', 'hidden class="price-row');
  }).join('');

  const critCount = base.filter((s) => {
    const d = daysUntil(audit.items[s.id].expiry);
    return d != null && d <= 30;
  }).length;

  return `
  <div class="audit-toolbar">
    <div class="search">${icon('search')}<input id="searchPrice" data-search="price" value="${esc(ui.searchPrice)}" placeholder="Buscar SKU por nome, marca ou código" autocomplete="off"></div>
    <div class="cat-scroll">
      <button class="chip ${ui.cat === 'todos' ? 'active' : ''}" data-act="audit-cat" data-cat="todos">Todos</button>
      ${CATEGORIES.map((c) => `<button class="chip ${ui.cat === c.slug ? 'active' : ''}" data-act="audit-cat" data-cat="${c.slug}">${esc(c.name)}</button>`).join('')}
    </div>
    <div class="toolbar-foot">
      <span id="priceCount">${visible} de ${base.length} SKUs presentes</span>
      <button class="link" data-act="toggle-step2-all">${ui.step2All ? 'Ver só foco RED' : 'Ver todos presentes'}</button>
    </div>
  </div>

  <div class="card pad" style="margin-bottom:12px;padding:11px 13px">
    <div class="row-between">
      <div class="row-gap" style="gap:7px;font-size:11.5px;color:var(--muted)">
        ${icon('info')} <span><b style="color:var(--ink)">${m.audited}</b> SKUs avaliados · <b style="color:${critCount ? 'var(--bad)' : 'var(--ok)'}">${critCount}</b> com validade ≤30d</span>
      </div>
      <button class="btn ghost xs" data-act="step" data-step="1">${icon('clipboard')} Presença</button>
    </div>
  </div>

  ${base.length === 0
    ? `<div class="card empty">${icon('clipboard', 'e-ico')}<h3>Nenhum SKU presente ainda</h3><p>Volte à etapa de presença e marque os SKUs encontrados na gôndola para registrar preço e validade.</p><button class="btn primary" data-act="step" data-step="1">Ir para presença</button></div>`
    : `<div class="price-list">${rows}</div>`}`;
}
