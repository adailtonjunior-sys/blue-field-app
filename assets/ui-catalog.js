/* ============================================================
   BLUE Field App — CATÁLOGO & RELATÓRIO
   ============================================================ */

function catalogCard(s) {
  const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub} ${s.pack}`);
  return `<button class="sku-card" data-list="catalog" data-act="sku" data-sku="${s.id}"
      data-cat="${CAT_SLUG[s.cat]}" data-focus="${s.focus ? '1' : '0'}" data-text="${esc(text)}">
    <span class="brand-dot" style="--c:${brandColor(s.brand)}">${esc(s.brand.slice(0, 2).toUpperCase())}</span>
    <span class="sc-main">
      <b>${esc(s.name)}</b>
      <small>${esc(s.brand)} · ${esc(s.pack)} · ${s.id}</small>
    </span>
    <span class="sc-price">
      <b>${brl(s.shelf)}</b>
      <small class="${s.focus ? 'focus' : ''}">${s.focus ? '★ foco RED' : `${pct(s.margin, 0)} margem`}</small>
    </span>
    ${icon('chevron', 'chev')}
  </button>`;
}

function renderCatalogo() {
  const q = norm(ui.searchCatalog).trim();
  const cat = ui.catCatalog;
  let visible = 0;
  const rows = SKUS.map((s) => {
    const matchCat = cat === 'todos' || CAT_SLUG[s.cat] === cat;
    const matchFocus = !ui.catalogFocus || s.focus;
    const text = norm(`${s.name} ${s.brand} ${s.id} ${s.sub} ${s.pack}`);
    const matchQ = !q || text.includes(q);
    const shown = matchCat && matchFocus && matchQ;
    if (shown) visible++;
    const row = catalogCard(s);
    return shown ? row : row.replace('class="sku-card', 'hidden class="sku-card');
  }).join('');

  return `
  <div class="page-head">
    <span class="eyebrow">PORTFÓLIO AMBEV · ARARAQUARA</span>
    <h1>Catálogo de SKUs</h1>
    <p>${SKUS.length} SKUs · ${SKUS.filter((s) => s.focus).length} foco RED · preços de fábrica e gôndola</p>
  </div>

  <div class="audit-toolbar" style="position:static">
    <div class="search">${icon('search')}<input id="searchCatalog" data-search="catalog" value="${esc(ui.searchCatalog)}" placeholder="Buscar SKU, marca ou categoria" autocomplete="off"></div>
    <div class="cat-scroll">
      <button class="chip ${ui.catalogFocus ? 'active' : ''}" data-act="catalog-focus">★ Só foco RED</button>
      <button class="chip ${cat === 'todos' ? 'active' : ''}" data-act="catalog-cat" data-cat="todos">Todos</button>
      ${CATEGORIES.map((c) => `<button class="chip ${cat === c.slug ? 'active' : ''}" data-act="catalog-cat" data-cat="${c.slug}">${esc(c.name)} <span class="count">${c.count}</span></button>`).join('')}
    </div>
    <div class="toolbar-foot">
      <span id="catalogCount">${visible} de ${SKUS.length} SKUs</span>
      <span class="muted small">${CATEGORIES.length} categorias</span>
    </div>
  </div>

  <div class="cat-list" id="catalogList">${rows}</div>`;
}

/* ---------- Relatório executivo ---------- */
function reportStoreChips() {
  return `<div class="store-chips">
    ${STORES.map((s) => {
      const m = computeMetrics(state.stores[s.id].audit);
      const active = s.id === state.selectedStore;
      return `<button class="chip ${active ? 'active' : ''}" data-act="pick-store" data-store="${s.id}">
        <span style="width:6px;height:6px;border-radius:50%;background:${s.color}"></span>${esc(s.name)}
        <span class="count">${m.iep == null ? '—' : pct(m.iep, 0)}</span>
      </button>`;
    }).join('')}
  </div>`;
}

function renderRelatorio() {
  const store = currentStore();
  const audit = store.audit;
  const m = computeMetrics(audit);
  const cats = categoryStats(audit);
  const recs = buildRecommendations(store, m);
  const ruptures = SKUS.filter((s) => s.focus && audit.items[s.id] && audit.items[s.id].present === false)
    .sort((a, b) => b.shelf - a.shelf);
  const critical = SKUS.filter((s) => {
    const it = audit.items[s.id];
    if (!it || it.present !== true) return false;
    const d = daysUntil(it.expiry);
    return d != null && d <= 30;
  }).sort((a, b) => daysUntil(audit.items[a.id].expiry) - daysUntil(audit.items[b.id].expiry));
  const over = SKUS.filter((s) => {
    const it = audit.items[s.id];
    return it && it.present === true && it.price > s.shelf * 1.08;
  }).sort((a, b) => (audit.items[b.id].price / b.shelf) - (audit.items[a.id].price / a.shelf));
  const trend = [...(store.history || []).map((h) => ({ date: h.date, iep: h.iep })), { date: audit.updatedAt || Date.now(), iep: m.iep }];

  return `
  <div class="page-head">
    <span class="eyebrow">RELATÓRIO EXECUTIVO</span>
    <h1>Diagnóstico da loja</h1>
    <p>Diagnóstico RED, FEFO, mix e rentabilidade com plano de ação para o gestor do PDV.</p>
  </div>

  <div class="report-toolbar no-print">
    ${reportStoreChips()}
    <div class="actions">
      <button class="btn ghost sm" data-act="export-csv">${icon('download')} CSV</button>
      <button class="btn ghost sm" data-act="share">${icon('share')} Compartilhar</button>
      <button class="btn primary sm" data-act="print-report">${icon('print')} Imprimir / PDF</button>
    </div>
  </div>

  ${m.audited === 0 ? `<div class="card empty">
    ${icon('chart', 'e-ico')}
    <h3>Nenhuma auditoria nesta loja</h3>
    <p>Faça a primeira auditoria RED para gerar o diagnóstico executivo, o plano de ação e o histórico de IEP.</p>
    <button class="btn primary" data-act="audit-store" data-store="${store.id}">${icon('clipboard')} Auditar ${esc(store.name)}</button>
  </div>` : `
  <div class="report" id="report">
    <div class="report-head">
      <div class="report-brand">
        <img src="icons/icon-192.png" alt="BLUE">
        <div><b>BLUE FIELD</b><small>Consultoria Blue · Execution Audit</small></div>
      </div>
      <div class="report-meta">
        <b>${esc(store.name)}</b>
        <span>${esc(store.type)} · ${esc(store.city)}</span>
        <span>${audit.updatedAt ? fmtDate(audit.updatedAt) : 'sem data'} · ${esc(audit.auditor || state.auditor)}</span>
      </div>
    </div>

    <div class="report-hero">
      ${ring(m.iep, { size: 112, stroke: 10, label: 'IEP' })}
      <div class="report-kpis">
        <div class="rkpi"><small>Cobertura</small><b>${pct(m.coverage, 0)}</b><span>${m.present}/${m.audited}</span></div>
        <div class="rkpi"><small>Rupturas foco</small><b>${m.absent}</b><span>SKUs</span></div>
        <div class="rkpi"><small>FEFO ≤30d</small><b>${m.critical}</b><span>${m.criticalOk} tratados</span></div>
        <div class="rkpi"><small>Margem média</small><b>${pct(m.margin, 1)}</b><span>gôndola</span></div>
      </div>
    </div>

    <p class="muted small" style="line-height:1.55">${executiveSummary(store, m)}</p>

    <h3>Evolução do IEP</h3>
    ${lineChart(trend)}

    <h3>Cobertura por categoria</h3>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>Categoria</th><th class="num">SKUs foco</th><th class="num">Presentes</th><th class="num">Cobertura</th></tr></thead>
        <tbody>
          ${cats.map((c) => `<tr>
            <td><b>${esc(c.name)}</b></td>
            <td class="num">${c.focusTotal}</td>
            <td class="num">${c.present}</td>
            <td class="num"><span class="price-flag ${toneFor(c.coverage) === 'muted' ? 'muted' : toneFor(c.coverage)}">${c.coverage == null ? '—' : pct(c.coverage, 1)}</span></td>
          </tr>`).join('')}
          <tr><td><b>Total</b></td><td class="num"><b>${m.focusTotal}</b></td><td class="num"><b>${m.present}</b></td><td class="num"><b>${pct(m.coverage, 1)}</b></td></tr>
        </tbody>
      </table>
    </div>

    <h3>Rupturas de SKUs foco (${ruptures.length})</h3>
    ${ruptures.length === 0 ? '<p class="muted small">Nenhuma ruptura de SKU foco registrada.</p>' : `<div class="table-wrap">
      <table class="data">
        <thead><tr><th>SKU</th><th>Categoria</th><th class="num">Sugerido</th><th>Orientação</th></tr></thead>
        <tbody>${ruptures.slice(0, 15).map((s) => `<tr>
          <td><b>${esc(s.name)}</b><br><span class="muted" style="font-size:9px">${s.id}</span></td>
          <td>${esc(s.cat)}</td>
          <td class="num">${brl(s.shelf)}</td>
          <td>${esc(s.action)}</td>
        </tr>`).join('')}</tbody>
      </table>
      ${ruptures.length > 15 ? `<p class="muted small mt6">+${ruptures.length - 15} SKUs em ruptura.</p>` : ''}
    </div>`}

    <h3>Validade crítica — FEFO (${critical.length})</h3>
    ${critical.length === 0 ? '<p class="muted small">Nenhum SKU com validade ≤30 dias. IVC em 100%.</p>' : `<div class="table-wrap">
      <table class="data">
        <thead><tr><th>SKU</th><th>Validade</th><th class="num">Dias</th><th>Status</th></tr></thead>
        <tbody>${critical.map((s) => {
          const it = audit.items[s.id];
          const d = daysUntil(it.expiry);
          const done = it.markdown || it.cooler;
          return `<tr>
            <td><b>${esc(s.name)}</b></td>
            <td>${fmtDate(it.expiry)}</td>
            <td class="num">${d < 0 ? d : d}</td>
            <td><span class="badge ${done ? 'ok' : 'bad'}">${done ? (it.markdown ? 'Rebaixado' : 'Geladeira') : (d < 0 ? 'Vencido' : 'Pendente')}</span></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`}

    <h3>Preços acima do sugerido (${over.length})</h3>
    ${over.length === 0 ? '<p class="muted small">Todos os preços praticados estão dentro da faixa de ±8%.</p>' : `<div class="table-wrap">
      <table class="data">
        <thead><tr><th>SKU</th><th class="num">Sugerido</th><th class="num">Praticado</th><th class="num">Variação</th></tr></thead>
        <tbody>${over.slice(0, 12).map((s) => {
          const it = audit.items[s.id];
          return `<tr>
            <td><b>${esc(s.name)}</b></td>
            <td class="num">${brl(s.shelf)}</td>
            <td class="num">${brl(it.price)}</td>
            <td class="num"><span class="badge warn">+${((it.price / s.shelf - 1) * 100).toFixed(0)}%</span></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`}

    <h3>Plano de ação — Guided Selling</h3>
    <ol class="report-recs">
      ${recs.map((r) => `<li><b>${esc(r.title)}</b> — ${esc(r.text)}</li>`).join('')}
    </ol>

    <h3>Evidências e área gelada</h3>
    <div class="network-strip" style="margin-bottom:8px">
      <div><b>${audit.coolerShare}%</b><small>Share of Cold</small></div>
      <div><b>${audit.photos.length}</b><small>Fotos</small></div>
      <div><b>${audit.competitors.length}</b><small>Preços concorr.</small></div>
    </div>
    ${audit.contamination.length ? `<p class="muted small">Concorrentes na geladeira: <b>${esc(audit.contamination.join(', '))}</b>.</p>` : '<p class="muted small">Nenhuma contaminação concorrente registrada na área gelada.</p>'}
    ${audit.photos.length ? `<div class="photo-grid" style="grid-template-columns:repeat(4,1fr);margin-top:10px">${audit.photos.map((p) => `<div class="photo-item"><img src="${p.data}" alt="Evidência" loading="lazy"></div>`).join('')}</div>` : ''}

    ${audit.competitors.length ? `<h3>Preços da concorrência</h3><div class="table-wrap"><table class="data">
      <thead><tr><th>Produto</th><th>Marca</th><th class="num">Preço</th></tr></thead>
      <tbody>${audit.competitors.map((c) => `<tr><td>${esc(c.product)}</td><td>${esc(c.brand)}</td><td class="num">${brl(c.price)}</td></tr>`).join('')}</tbody>
    </table></div>` : ''}

    <div class="report-foot">
      <span>Consultoria Blue · documento confidencial</span>
      <span>BLUE Field App v${APP_VERSION} · ${fmtDate(Date.now())}</span>
    </div>
  </div>`}`;
}

function executiveSummary(store, m) {
  if (m.iep == null) return 'Sem auditoria registrada.';
  const tone = m.iep >= 90 ? 'dentro da meta' : m.iep >= 75 ? 'em evolução' : 'crítica';
  const parts = [
    `A execução da loja ${store.name} está ${tone}, com IEP de ${pct(m.iep, 1)} (meta ≥90%).`,
    `A cobertura de mix dos SKUs foco é ${pct(m.coverage, 1)}, com ${m.absent} ruptura(s) de itens must-have.`
  ];
  if (m.critical) {
    parts.push(`Há ${m.critical} SKU(s) com validade ≤30 dias, dos quais ${m.criticalOk} já receberam rebaixo ou realocação para geladeira (IVC ${pct(m.ivc, 0)}).`);
  } else {
    parts.push('Nenhum SKU foi registrado em validade crítica nesta visita (IVC 100%).');
  }
  if (m.priceOver) parts.push(`${m.priceOver} item(ns) estão com preço acima da faixa de +8% do sugerido.`);
  parts.push(`O Share of Cold Ambev está em ${store.audit.coolerShare}%${store.audit.coolerShare >= 60 ? ', acima da meta' : ', abaixo da meta de 60%'}.`);
  return parts.join(' ');
}
