/* ============================================================
   BLUE Field App — DASHBOARD & REDE
   ============================================================ */

function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}

function ring(value, opts = {}) {
  const size = opts.size || 120;
  const stroke = opts.stroke || 10;
  const label = opts.label || 'IEP';
  const tone = opts.tone || toneFor(value);
  const v = value == null ? 0 : clamp(value, 0, 100);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return `<div class="ring ${tone}" style="--size:${size}px;--stroke:${stroke}px">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle class="ring-bg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
      <circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"
        stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c - c * v / 100).toFixed(2)}"
        transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <div class="ring-mid"><b>${value == null ? '—' : Math.round(value)}</b><small>${label}</small></div>
  </div>`;
}

function kpiCard(o) {
  return `<div class="kpi" style="--tone:${toneColor(o.tone || 'blue')}">
    <div class="k-top"><span class="k-label">${o.label}</span><span class="k-goal">${o.goal || ''}</span></div>
    <div class="k-val">${o.value}${o.suffix ? `<small>${o.suffix}</small>` : ''}</div>
    <div class="k-sub">${o.sub || ''}</div>
  </div>`;
}

function lineChart(points) {
  const clean = points.filter((p) => p && p.iep != null);
  if (clean.length < 2) {
    return `<div class="empty" style="padding:22px 10px"><p class="muted">Histórico insuficiente. Finalize uma auditoria para começar a acompanhar a evolução do IEP.</p></div>`;
  }
  const w = 320, h = 96, pad = 10;
  const vals = clean.map((p) => p.iep);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max - min < 10) { min = Math.max(0, min - 5); max = Math.min(100, max + 5); }
  const x = (i) => pad + (w - pad * 2) * (clean.length === 1 ? 0.5 : i / (clean.length - 1));
  const y = (v) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
  const d = clean.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.iep).toFixed(1)}`).join(' ');
  const area = `${d} L${x(clean.length - 1).toFixed(1)},${h - pad} L${x(0).toFixed(1)},${h - pad} Z`;
  const dots = clean.map((p, i) => `<circle class="pt ${i === clean.length - 1 ? 'last' : ''}" cx="${x(i).toFixed(1)}" cy="${y(p.iep).toFixed(1)}" r="${i === clean.length - 1 ? 4.4 : 3}"/>`).join('');
  const first = clean[0].date || clean[0].ts;
  const last = clean[clean.length - 1].date || clean[clean.length - 1].ts;
  return `<div class="trend-wrap">
    <svg class="trend" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Evolução do IEP">
      <defs><linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b5fff" stop-opacity=".24"/><stop offset="1" stop-color="#0b5fff" stop-opacity="0"/>
      </linearGradient></defs>
      <line class="grid-line" x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}"/>
      <line class="grid-line" x1="${pad}" y1="${h / 2}" x2="${w - pad}" y2="${h / 2}"/>
      <path class="area" d="${area}"/><path class="line" d="${d}"/>${dots}
    </svg>
  </div>
  <div class="chart-foot"><span>${fmtDateShort(first)}</span><span>${fmtDateShort(last)} · IEP ${pct(clean[clean.length - 1].iep)}</span></div>`;
}

function recButton(rec, idx) {
  return `<button class="rec ${rec.sev}" data-act="go-audit-step" data-step="${rec.step || 1}">
    <span class="rec-ico">${icon(rec.icon || 'info')}</span>
    <span class="rec-main"><b>${esc(rec.title)}</b><span>${esc(rec.text)}</span></span>
    ${icon('chevron', 'chev')}
  </button>`;
}

/* ---------- Início ---------- */
function renderHome() {
  const store = currentStore();
  const audit = store.audit;
  const m = computeMetrics(audit);
  const recs = buildRecommendations(store, m);
  const cats = categoryStats(audit);
  const trend = [
    ...(store.history || []).map((h) => ({ date: h.date, iep: h.iep })),
    { date: audit.updatedAt || Date.now(), iep: m.iep }
  ];
  const demoCount = STORES.filter((s) => state.stores[s.id].demo).length;
  const showDemo = demoCount > 0 && !state.hideDemo;
  const recent = STORES.slice().sort((a, b) => (state.stores[b.id].audit.updatedAt || 0) - (state.stores[a.id].audit.updatedAt || 0));

  return `
  ${showDemo ? `<div class="demo-banner">
    ${icon('info')}
    <div><b>Amostra inicial de demonstração</b>${demoCount} loja${demoCount > 1 ? 's' : ''} com dados ilustrativos. Substitua pelas auditorias reais.</div>
    <button data-act="hide-demo">Ocultar</button>
    <button data-act="reset-all">Zerar</button>
  </div>` : ''}

  <div class="home-grid">
    <div class="home-col">
      <section class="hero">
        <div class="hero-head">
          <div>
            <span class="eyebrow light">EXECUÇÃO RED · ${esc(store.type.toUpperCase())}</span>
            <h1>${esc(store.name)}</h1>
            <p>${esc(store.city)} · ${audit.updatedAt ? `auditoria ${relDate(audit.updatedAt)}` : 'nenhuma auditoria iniciada'}</p>
          </div>
          <button class="btn ghost-light sm" data-act="store-picker">${icon('store')} Trocar</button>
        </div>

        <div class="hero-main">
          ${ring(m.iep, { size: 132, stroke: 11, label: 'IEP' })}
          <div class="hero-stats">
            <div class="hs"><b>${m.present}<span>/${m.focusTotal}</span></b><small>SKUs foco na gôndola</small></div>
            <div class="hs"><b>${pct(m.coverage)}</b><small>Cobertura de mix</small></div>
            <div class="hs"><b>${m.critical ? `${m.criticalOk}/${m.critical}` : '0'}</b><small>Validade crítica tratada</small></div>
          </div>
        </div>

        <div class="hero-cta">
          <button class="btn light block" data-act="start-audit">
            ${icon('clipboard')} ${audit.status === 'done' ? 'Auditar novamente' : (m.audited ? 'Continuar auditoria' : 'Iniciar auditoria')}
          </button>
        </div>
        <span class="hero-tag">Meta IEP ≥ 90</span>
      </section>

      <div class="kpi-grid">
        ${kpiCard({ label: 'TRP', value: pct(m.trp), sub: 'Ruptura em picos (qui–dom)', goal: 'meta ≤ 3%', tone: toneFor(m.trp, 'trp') })}
        ${kpiCard({ label: 'IVC', value: pct(m.ivc), sub: 'Validade crítica tratada', goal: 'meta 100%', tone: toneFor(m.ivc, 'ivc') })}
        ${kpiCard({ label: 'MARGEM', value: pct(m.margin), sub: 'Margem bruta média na gôndola', goal: 'varejo', tone: toneFor(m.margin, 'margin') })}
        ${kpiCard({ label: 'PREÇO', value: m.priceOver, suffix: 'itens', sub: 'Acima do preço sugerido', goal: '+8%', tone: m.priceOver > 3 ? 'warn' : 'ok' })}
      </div>

      <section class="card pad">
        <div class="sec-head">
          <div><span class="eyebrow">AÇÃO IMEDIATA</span><h2>Prioridades da loja</h2></div>
          <a class="link" href="#/relatorio">Ver plano</a>
        </div>
        <div class="rec-list">${recs.slice(0, 3).map(recButton).join('')}</div>
        ${recs.length > 3 ? `<p class="muted small mt10">+ ${recs.length - 3} recomendação(ões) no relatório executivo.</p>` : ''}
      </section>

      <section class="card pad">
        <div class="sec-head">
          <div><span class="eyebrow">EVIDÊNCIA</span><h2>Fotos e área gelada</h2></div>
          <span class="badge blue">${audit.photos.length}/8 fotos</span>
        </div>
        <div class="row-between">
          <div class="row-gap">
            <span class="rec-ico" style="width:36px;height:36px;border-radius:10px;background:var(--blue-100);color:var(--blue-700);display:grid;place-items:center">${icon('snow')}</span>
            <div><b style="font-size:13px">Share of Cold ${audit.coolerShare}%</b><div class="muted small">Meta ≥ 60% · ${audit.contamination.length ? audit.contamination.length + ' concorrente(s) na geladeira' : 'sem contaminação registrada'}</div></div>
          </div>
          <button class="btn ghost sm" data-act="go-audit-step" data-step="3">Registrar</button>
        </div>
      </section>
    </div>

    <div class="home-col">
      <section class="card pad">
        <div class="sec-head">
          <div><span class="eyebrow">EVOLUÇÃO</span><h2>IEP nas últimas visitas</h2></div>
          <span class="badge ${toneFor(m.iep)}">${m.iep == null ? 'sem dados' : pct(m.iep, 0)}</span>
        </div>
        ${lineChart(trend)}
      </section>

      <section class="card pad">
        <div class="sec-head">
          <div><span class="eyebrow">MIX</span><h2>Cobertura por categoria</h2></div>
          <span class="badge plain muted" style="font-size:9px">${m.focusTotal} SKUs foco</span>
        </div>
        <div class="bar-list">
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
          <div><span class="eyebrow">ROTA</span><h2>Lojas e última visita</h2></div>
          <a class="link" href="#/lojas">Ver todas</a>
        </div>
        <div class="list">
          ${recent.map((s) => {
            const st = state.stores[s.id];
            const sm = computeMetrics(st.audit);
            return `<button class="list-row" data-act="open-store-report" data-store="${s.id}">
              <span class="avatar sm" style="--c:${s.color}">${esc(s.short)}</span>
              <span class="lr-main"><b>${esc(s.name)}</b><small>${st.audit.updatedAt ? relDate(st.audit.updatedAt) : 'sem auditoria'}</small></span>
              <span class="lr-end"><span class="badge ${toneFor(sm.iep)}">${sm.iep == null ? '—' : pct(sm.iep, 0)}</span>${icon('chevron', 'chev')}</span>
            </button>`;
          }).join('')}
        </div>
      </section>

      ${!isStandalone() ? `<section class="install-card" id="installCard">
        ${icon('install')}
        <div><b>Instalar no celular</b><small>Adicione o BLUE Field à tela inicial e use offline no PDV.</small></div>
        <button class="btn light sm" data-act="install">Instalar</button>
      </section>` : ''}
    </div>
  </div>`;
}

/* ---------- Pontos de venda ---------- */
function renderLojas() {
  const audited = STORES.filter((s) => computeMetrics(state.stores[s.id].audit).audited > 0);
  const ieps = audited.map((s) => computeMetrics(state.stores[s.id].audit).iep).filter((v) => v != null);
  const covs = audited.map((s) => computeMetrics(state.stores[s.id].audit).coverage).filter((v) => v != null);
  const avgIep = ieps.length ? ieps.reduce((a, b) => a + b, 0) / ieps.length : null;
  const avgCov = covs.length ? covs.reduce((a, b) => a + b, 0) / covs.length : null;
  const totalCrit = STORES.reduce((n, s) => n + computeMetrics(state.stores[s.id].audit).critical, 0);

  return `
  <div class="page-head">
    <span class="eyebrow">ROTA ARARAQUARA / SP</span>
    <h1>Pontos de venda</h1>
    <p>${STORES.length} lojas mapeadas · ${audited.length} com auditoria RED</p>
  </div>

  <div class="network-strip">
    <div><b>${pct(avgIep, 0)}</b><small>IEP médio</small></div>
    <div><b>${pct(avgCov, 0)}</b><small>Cobertura média</small></div>
    <div><b>${totalCrit}</b><small>Validade crítica</small></div>
  </div>

  <div class="store-grid">
    ${STORES.map((s) => {
      const st = state.stores[s.id];
      const m = computeMetrics(st.audit);
      return `<article class="store-card">
        <div class="store-top">
          <span class="avatar" style="--c:${s.color}">${esc(s.short)}</span>
          <div><h3>${esc(s.name)}</h3><p>${esc(s.type)} · ${esc(s.city)}</p></div>
          ${auditStatusBadge(st)}
        </div>
        <div class="store-score">
          ${ring(m.iep, { size: 88, stroke: 8, label: 'IEP' })}
          <div class="mini-metrics">
            <div><small>Cobertura</small><b>${m.coverage == null ? '—' : pct(m.coverage, 0)}</b></div>
            <div><small>Rupturas</small><b>${m.absent}</b></div>
            <div><small>FEFO ≤30d</small><b>${m.critical}</b></div>
          </div>
        </div>
        <div class="store-actions">
          <button class="btn primary sm" data-act="audit-store" data-store="${s.id}">${icon('clipboard')} Auditar</button>
          <button class="btn ghost sm" data-act="open-store-report" data-store="${s.id}">Relatório</button>
        </div>
      </article>`;
    }).join('')}
  </div>

  <section class="card pad mt14">
    <div class="sec-head"><div><span class="eyebrow">PROTOCOLO</span><h2>Padrão de execução BLUE</h2></div>${icon('layers')}</div>
    <p class="muted">Cada loja é auditada em 4 pilares: mix & portfólio, share of cold, preço & margem e gestão de ruptura — com protocolo FEFO obrigatório para itens com validade ≤ 30 dias.</p>
    <div class="btn-row mt10">
      <a class="btn ghost sm" href="#/auditoria">${icon('clipboard')} Abrir checklist RED</a>
      <a class="btn ghost sm" href="#/sobre">${icon('info')} Metodologia</a>
    </div>
  </section>`;
}

/* ---------- Metodologia ---------- */
function renderSobre() {
  const pillars = [
    ['Mix & Portfólio', 'Adequação de SKUs ao perfil da loja (mainstream, premium, zero, beyond beer).', 'Cobertura de mix'],
    ['Share of Cold', 'Frentes geladas e pureza visual na geladeira exclusiva Ambev.', 'SoC / Share of Cold'],
    ['Preço & Margem', 'Preço sugerido vs praticado e rentabilidade por m² de gôndola.', 'DPP / GMROI'],
    ['Gestão de Ruptura', 'Ruptura física e virtual nos picos de venda (quinta a domingo).', 'TRP']
  ];
  const kpis = [
    ['IEP', 'Índice de Execução Perfeita', '(Critérios RED atendidos / Total auditado) × 100', '≥ 90% por loja'],
    ['GMROI', 'Gross Margin Return on Investment', 'Lucro bruto total / Custo médio de estoque', '≥ 2,5x por categoria'],
    ['TRP', 'Taxa de Ruptura em Picos', '(SKUs ausentes quinta a domingo / Mix ideal) × 100', '≤ 3,0%'],
    ['IVC', 'Índice de Validade Crítica', '(SKUs ≤30d rebaixados e/ou gelados / Total ≤30d) × 100', '100% de compliance']
  ];

  return `
  <div class="about-hero">
    <span class="eyebrow light">CONSULTORIA BLUE</span>
    <h1>BLUE Execution Audit</h1>
    <p>Metodologia inspirada no programa global Right Execution Daily (RED) da Coca-Cola e na plataforma Pitcher, aplicada ao portfólio Ambev com rigor analítico da Engenharia de Produção (EESC-USP) e vivência de campo.</p>
  </div>

  <section class="card pad">
    <div class="sec-head"><div><span class="eyebrow">MÉTODO</span><h2>Os 4 pilares da auditoria</h2></div></div>
    <div class="method-grid">
      ${pillars.map((p, i) => `<div class="method-card">
        <div class="mc-num">${i + 1}</div>
        <h3>${p[0]}</h3>
        <p>${p[1]}</p>
        <span class="badge blue mt6">${p[2]}</span>
      </div>`).join('')}
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head"><div><span class="eyebrow">FEFO</span><h2>Protocolo de validade crítica</h2></div><span class="badge bad">≤ 30 dias</span></div>
    <p class="muted">First Expire, First Out. Itens com validade igual ou inferior a 30 dias exigem ação imediata para evitar perda e ruptura.</p>
    <div class="fefo-steps mt14">
      <div class="fefo-step"><span><b>Auditoria contínua de lotes:</b> checagem da data de expiração de todos os SKUs em cada visita.</span></div>
      <div class="fefo-step"><span><b>Rebaixo imediato:</b> notificação ao gerente do PDV para remarcação promocional.</span></div>
      <div class="fefo-step"><span><b>Transferência para geladeira:</b> realocação compulsória para as frentes geladas de maior fluxo.</span></div>
      <div class="fefo-step"><span><b>Compliance:</b> registro fotográfico e acompanhamento do IVC até o sell-out.</span></div>
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head"><div><span class="eyebrow">KPI ENGINE</span><h2>Indicadores e metas</h2></div></div>
    <div class="kpi-def">
      ${kpis.map((k) => `<div class="kpi-def-row"><b>${k[0]}</b><span><b style="color:var(--ink)">${k[1]}</b><br>${k[2]}<br><em style="color:var(--blue-700);font-style:normal;font-weight:700">${k[3]}</em></span></div>`).join('')}
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head"><div><span class="eyebrow">APLICATIVO</span><h2>Módulos do BLUE Field App</h2></div></div>
    <div class="method-grid">
      <div class="method-card"><h3>1. Checklist RED & IEP</h3><p>Presença de SKUs, frentes de gôndola e nota IEP calculada em tempo real.</p></div>
      <div class="method-card"><h3>2. Fotos & Cold Share</h3><p>Evidências da geladeira, Share of Cold e alerta de contaminação por concorrentes.</p></div>
      <div class="method-card"><h3>3. Validade & FEFO</h3><p>Leitura de validade com disparo de rebaixo e realocação em itens ≤30 dias.</p></div>
      <div class="method-card"><h3>4. Guided Selling</h3><p>Next Best Action para negociar com o gerente e registrar preços da concorrência.</p></div>
    </div>
  </section>

  <section class="card pad">
    <div class="sec-head"><div><span class="eyebrow">BASE DE DADOS</span><h2>Portfólio auditado</h2></div></div>
    <div class="network-strip" style="margin-bottom:0">
      <div><b>71</b><small>SKUs Ambev</small></div>
      <div><b>${SKUS.filter((s) => s.focus).length}</b><small>SKUs foco RED</small></div>
      <div><b>5</b><small>Categorias</small></div>
    </div>
    <p class="muted small mt10">Catálogo extraído da planilha <em>tabela_skus_ambev_araraquara.xlsx</em>, com preço de fábrica, preço de gôndola, margem estimada e orientação de execução por SKU.</p>
    <div class="btn-row mt10">
      <a class="btn ghost sm" href="#/catalogo">${icon('book')} Ver catálogo</a>
      <a class="btn primary sm" href="#/auditoria">${icon('clipboard')} Auditar loja</a>
    </div>
  </section>

  <p class="muted small" style="text-align:center;margin:18px 0 4px">BLUE Field App v${APP_VERSION} · Consultoria Blue · Araraquara/SP</p>
  <p class="muted small" style="text-align:center;margin:0">Documento operacional confidencial.</p>`;
}
