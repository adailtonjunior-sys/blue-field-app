/* ============================================================
   BLUE Field App — AUDITORIA (geladeira, fotos, resumo)
   ============================================================ */

function stepCooler(store, audit) {
  const photoSlots = Array.from({ length: 8 }, (_, i) => audit.photos[i]).filter(Boolean);
  const critCount = SKUS.filter((s) => {
    const it = audit.items[s.id];
    if (!it || it.present !== true) return false;
    const d = daysUntil(it.expiry);
    return d != null && d <= 30;
  }).length;

  return `
  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">SHARE OF COLD</span><h2>Participação na área gelada</h2></div>
      <span class="badge ${audit.coolerShare >= 60 ? 'ok' : audit.coolerShare >= 45 ? 'warn' : 'bad'}" id="coolerBadge">${audit.coolerShare}%</span>
    </div>
    <div class="cooler-box">
      <div class="cooler-num"><b id="coolerValue">${audit.coolerShare}%</b><span>do espaço gelado é Ambev (meta ≥ 60%)</span></div>
      <input type="range" min="0" max="100" step="1" value="${audit.coolerShare}" data-cooler aria-label="Share of Cold Ambev">
      <div class="range-legend"><span>0%</span><span>Meta 60%</span><span>100%</span></div>
    </div>
    <div class="contam">
      <span class="label">Marcas concorrentes presentes na geladeira</span>
      <div class="chips">
        ${['Coca-Cola', 'Pepsi', 'Heineken', 'Amstel', 'Devassa', 'Red Bull', 'Monster', 'Schweppes'].map((b) => {
          const on = audit.contamination.includes(b);
          return `<button class="chip chip-check ${on ? 'on' : ''}" data-act="toggle-contam" data-brand="${b}" aria-pressed="${on}">${on ? '✓ ' : ''}${b}</button>`;
        }).join('')}
      </div>
      <p class="muted small mt10">Selecione as marcas que ocupam frentes na geladeira. O app cruza com o Share of Cold e gera ação de negociação.</p>
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">EVIDÊNCIAS</span><h2>Fotos da execução</h2></div>
      <span class="badge blue">${audit.photos.length}/8</span>
    </div>
    <p class="muted small">Fotografe gôndola, geladeira, ilhas e pontos de destaque. As imagens ficam salvas no dispositivo para o relatório.</p>
    <div class="photo-grid">
      ${photoSlots.map((p) => `<div class="photo-item">
        <img src="${p.data}" alt="Evidência fotográfica da execução" loading="lazy">
        <button data-act="del-photo" data-id="${p.id}" aria-label="Remover foto">${icon('x')}</button>
      </div>`).join('')}
      ${audit.photos.length < 8 ? `<button class="photo-add" data-act="add-photo">${icon('camera')}<span>Adicionar foto</span></button>` : ''}
    </div>
    <input type="file" id="photoInput" accept="image/*" capture="environment" multiple hidden>
    <p class="muted small mt10">${audit.photos.length ? 'Toque em uma foto para ampliar não é necessário — as evidências entram no relatório.' : 'Dica: registre ao menos 1 foto da geladeira e 1 da gôndola para comprovar a execução.'}</p>
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">REAÇÃO COMPETITIVA</span><h2>Preços da concorrência</h2></div>
      <span class="badge">${audit.competitors.length}</span>
    </div>
    <p class="muted small">Registre os preços praticados pelos concorrentes para sustentar a negociação com o gerente.</p>
    <div class="comp-list">
      ${audit.competitors.length === 0 ? '<p class="muted small">Nenhum preço de concorrente registrado.</p>' : audit.competitors.map((c) => `<div class="comp-row">
        <span class="avatar sm" style="--c:${brandColor(c.brand)}">${esc(c.brand.slice(0, 2).toUpperCase())}</span>
        <span class="cr-main"><b>${esc(c.product)}</b><small>${esc(c.brand)}</small></span>
        <span class="cr-price">${brl(c.price)}</span>
        <button class="del" data-act="del-competitor" data-id="${c.id}" aria-label="Remover preço">${icon('trash')}</button>
      </div>`).join('')}
    </div>
    <button class="btn ghost block mt10" data-act="add-competitor">${icon('plus')} Registrar preço de concorrente</button>
  </section>

  <section class="card pad">
    <div class="row-between">
      <div class="row-gap">
        <span style="width:36px;height:36px;border-radius:10px;background:var(--bad-bg);color:var(--bad);display:grid;place-items:center">${icon('alert')}</span>
        <div><b style="font-size:13px">${critCount} SKU(s) com validade ≤30 dias</b><div class="muted small">${critCount ? 'Trate o FEFO na etapa de preço antes de finalizar.' : 'Nenhum item em validade crítica nesta visita.'}</div></div>
      </div>
      ${critCount ? `<button class="btn ghost xs" data-act="step" data-step="2">Tratar FEFO</button>` : ''}
    </div>
  </section>`;
}

function stepSummary(store, audit, m) {
  const cats = categoryStats(audit);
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
  const recs = buildRecommendations(store, m);
  const criticalOpen = critical.filter((s) => !(audit.items[s.id].markdown || audit.items[s.id].cooler));

  return `
  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">RESUMO DA VISITA</span><h2>Nota de execução</h2></div>
      ${auditStatusBadge(store)}
    </div>
    <div class="report-hero" style="padding:6px 0 4px">
      ${ring(m.iep, { size: 118, stroke: 10, label: 'IEP' })}
      <div class="report-kpis" style="grid-template-columns:1fr 1fr">
        <div class="rkpi"><small>Cobertura</small><b>${pct(m.coverage, 0)}</b></div>
        <div class="rkpi"><small>TRP</small><b>${pct(m.trp, 1)}</b></div>
        <div class="rkpi"><small>IVC</small><b>${pct(m.ivc, 0)}</b></div>
        <div class="rkpi"><small>Margem</small><b>${pct(m.margin, 1)}</b></div>
      </div>
    </div>
    <div class="bar-list mt10">
      ${cats.map((c) => {
        const tone = toneFor(c.coverage);
        return `<div class="bar-row">
          <div class="br-top"><b>${esc(c.name)}</b><span>${c.coverage == null ? '—' : pct(c.coverage, 0)}</span></div>
          <div class="track ${tone}"><i style="width:${c.coverage == null ? 0 : clamp(c.coverage, 0, 100)}%"></i></div>
        </div>`;
      }).join('')}
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">RUPTURA</span><h2>SKUs foco ausentes</h2></div>
      <span class="badge ${ruptures.length ? 'bad' : 'ok'}">${ruptures.length}</span>
    </div>
    ${ruptures.length === 0 ? '<p class="muted small">Nenhuma ruptura de SKU foco registrada. Execução de mix dentro do esperado.</p>' : `<div class="list">
      ${ruptures.slice(0, 8).map((s) => `<div class="list-row">
        <span class="avatar sm" style="--c:${brandColor(s.brand)}">${esc(s.brand.slice(0, 2).toUpperCase())}</span>
        <span class="lr-main"><b>${esc(s.name)}</b><small>${s.id} · sugerido ${brl(s.shelf)}</small></span>
        <span class="lr-end"><span class="badge bad">Repor</span></span>
      </div>`).join('')}
    </div>${ruptures.length > 8 ? `<p class="muted small mt10">+${ruptures.length - 8} SKUs no relatório completo.</p>` : ''}`}
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">FEFO</span><h2>Validade crítica ≤30 dias</h2></div>
      <span class="badge ${critical.length ? (criticalOpen.length ? 'bad' : 'ok') : 'ok'}">${critical.length}</span>
    </div>
    ${critical.length === 0 ? '<p class="muted small">Nenhum SKU em validade crítica. Protocolo FEFO em compliance.</p>' : `<div class="list">
      ${critical.slice(0, 8).map((s) => {
        const it = audit.items[s.id];
        const d = daysUntil(it.expiry);
        const done = it.markdown || it.cooler;
        return `<div class="list-row">
          <span class="avatar sm" style="--c:${done ? '#0eab70' : '#e04147'}">${icon(done ? 'check' : 'alert')}</span>
          <span class="lr-main"><b>${esc(s.name)}</b><small>${fmtDate(it.expiry)} · ${daysLabel(d)}${it.markdown ? ' · rebaixo' : ''}${it.cooler ? ' · geladeira' : ''}</small></span>
          <span class="lr-end"><span class="badge ${done ? 'ok' : 'bad'}">${done ? 'Tratado' : 'Pendente'}</span></span>
        </div>`;
      }).join('')}
    </div>`}
    ${criticalOpen.length ? `<p class="muted small mt10">${criticalOpen.length} item(ns) ainda sem rebaixo ou realocação para geladeira.</p>` : ''}
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">PREÇO</span><h2>Fora da faixa sugerida</h2></div>
      <span class="badge ${over.length ? 'warn' : 'ok'}">${over.length}</span>
    </div>
    ${over.length === 0 ? '<p class="muted small">Todos os preços praticados estão dentro da faixa de ±8% do sugerido.</p>' : `<div class="list">
      ${over.slice(0, 5).map((s) => {
        const it = audit.items[s.id];
        return `<div class="list-row">
          <span class="avatar sm" style="--c:${brandColor(s.brand)}">${esc(s.brand.slice(0, 2).toUpperCase())}</span>
          <span class="lr-main"><b>${esc(s.name)}</b><small>praticado ${brl(it.price)} · sugerido ${brl(s.shelf)}</small></span>
          <span class="lr-end"><span class="badge warn">+${((it.price / s.shelf - 1) * 100).toFixed(0)}%</span></span>
        </div>`;
      }).join('')}
    </div>`}
  </section>

  <section class="card pad">
    <div class="sec-head">
      <div><span class="eyebrow">GUIDED SELLING</span><h2>Plano de ação</h2></div>
      <span class="badge blue">${recs.length}</span>
    </div>
    <div class="rec-list">${recs.map(recButton).join('')}</div>
  </section>

  <section class="card pad">
    <div class="row-between">
      <div class="row-gap">
        <span style="width:36px;height:36px;border-radius:10px;background:var(--blue-100);color:var(--blue-700);display:grid;place-items:center">${icon('save')}</span>
        <div><b style="font-size:12.5px">Rascunho salvo automaticamente</b><div class="muted small">Auditor: ${esc(state.auditor)} · ${audit.photos.length} foto(s) · ${audit.competitors.length} preço(s) de concorrente</div></div>
      </div>
    </div>
    <div class="btn-row mt10">
      <button class="btn ghost sm" data-act="export-csv">${icon('download')} Exportar CSV</button>
      <button class="btn ghost sm" data-act="share">${icon('share')} Compartilhar</button>
      <button class="btn ghost sm" data-act="go" data-route="catalogo">${icon('book')} Catálogo</button>
    </div>
    <p class="muted small mt10">Ao finalizar, a nota IEP entra no histórico da loja e o relatório executivo é atualizado.</p>
  </section>`;
}

function markAllPresent(cat) {
  const a = currentAudit();
  SKUS.filter((s) => cat === 'todos' || CAT_SLUG[s.cat] === cat).forEach((s) => {
    const it = a.items[s.id];
    if (!it) return;
    it.present = true;
    it.fronts = Math.max(1, it.fronts || 1);
  });
  a.updatedAt = Date.now();
  if (a.status === 'done') a.status = 'draft';
  save();
}

function finalizeAudit() {
  const store = currentStore();
  const a = store.audit;
  const m = computeMetrics(a);
  if (!m.audited) {
    toast('Avalie pelo menos um SKU foco antes de finalizar.', 'warn');
    return;
  }
  a.status = 'done';
  a.updatedAt = Date.now();
  a.auditor = state.auditor;
  state.stores[store.id].demo = false;
  store.history = store.history || [];
  store.history.push({
    date: Date.now(),
    iep: round1(m.iep),
    coverage: round1(m.coverage),
    trp: round1(m.trp),
    ivc: round1(m.ivc)
  });
  if (store.history.length > 12) store.history = store.history.slice(-12);
  persistNow();
  toast('Auditoria finalizada. Relatório atualizado!', 'ok');
  ui.step = 1;
  go('relatorio');
}
