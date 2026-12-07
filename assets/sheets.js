/* ============================================================
   BLUE Field App — SHEETS, AJUSTES, EXPORTAÇÃO
   ============================================================ */

function toast(message, kind = 'ok') {
  const root = $('#toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'bad' ? 'alert' : kind === 'warn' ? 'info' : 'check')}<span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = '.2s'; }, 3200);
  setTimeout(() => el.remove(), 3500);
}

function openSheet({ title, sub, body, actions, wide }) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="sheet-overlay">
    <div class="sheet" ${wide ? 'style="max-width:680px"' : ''} role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head">
        <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <button class="sheet-close" data-act="close-sheet" aria-label="Fechar">${icon('x')}</button>
      </div>
      <div class="sheet-body">${body}</div>
      ${actions ? `<div class="sheet-actions">${actions}</div>` : ''}
    </div>
  </div>`;
  document.body.classList.add('sheet-open');
}
function closeSheet() {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
  document.body.classList.remove('sheet-open');
}

/* ---------- Seletor de loja ---------- */
function openStoreSheet() {
  openSheet({
    title: 'Ponto de venda',
    sub: 'Selecione a loja que será auditada',
    body: `<div class="sheet-list">
      ${STORES.map((s) => {
        const m = computeMetrics(state.stores[s.id].audit);
        const on = s.id === state.selectedStore;
        return `<button class="sheet-item ${on ? 'on' : ''}" data-act="pick-store" data-store="${s.id}">
          <span class="avatar" style="--c:${s.color}">${esc(s.short)}</span>
          <span class="si-main"><b>${esc(s.name)}</b><small>${esc(s.type)} · ${esc(s.city)} · ${m.iep == null ? 'sem auditoria' : `IEP ${pct(m.iep, 0)}`}</small></span>
          <span class="badge ${toneFor(m.iep)}">${m.iep == null ? '—' : pct(m.iep, 0)}</span>
          ${on ? icon('check') : ''}
        </button>`;
      }).join('')}
    </div>`
  });
}

/* ---------- Detalhe do SKU ---------- */
function openSkuSheet(id) {
  const s = SKUS.find((x) => x.id === id);
  if (!s) return;
  const it = currentAudit().items[id] || {};
  const store = currentStore();
  const margin = s.margin;
  const status = it.present === true
    ? `<span class="badge ok"><span class="dot"></span>Presente · ${it.fronts || 1} frente(s)</span>`
    : it.present === false
      ? '<span class="badge bad"><span class="dot"></span>Ruptura</span>'
      : '<span class="badge"><span class="dot"></span>Não avaliado</span>';

  openSheet({
    title: s.name,
    sub: `${s.brand} · ${s.pack} · ${s.id}`,
    body: `
    <div class="row-gap" style="flex-wrap:wrap;margin-bottom:14px">
      <span class="badge blue">${esc(s.cat)}</span>
      <span class="badge">${esc(s.sub)}</span>
      ${s.focus ? '<span class="badge warn">★ SKU foco RED</span>' : '<span class="badge">Fora do foco RED</span>'}
    </div>
    <div class="kpi-grid" style="margin-top:0">
      ${kpiCard({ label: 'Fábrica', value: brl(s.factory), sub: 'Preço sugerido de fábrica', tone: 'blue' })}
      ${kpiCard({ label: 'Gôndola', value: brl(s.shelf), sub: 'Preço praticado na região', tone: 'blue' })}
      ${kpiCard({ label: 'Margem', value: pct(margin, 1), sub: 'Margem bruta estimada', tone: toneFor(margin, 'margin'), goal: 'varejo' })}
      ${kpiCard({ label: 'Na loja', value: it.price ? brl(it.price) : '—', sub: esc(store.name), tone: 'ok' })}
    </div>
    <div class="sheet-section">
      <span class="label">Status na auditoria atual</span>
      <div class="row-between"><span class="muted small">${esc(store.name)}</span>${status}</div>
    </div>
    <div class="sheet-section">
      <span class="label">Orientação de execução em loja</span>
      <p class="muted" style="background:var(--bg);border-radius:10px;padding:11px;line-height:1.5">${esc(s.action)}</p>
    </div>
    <div class="sheet-section">
      <span class="label">Formato</span>
      <p class="muted small">${esc(s.pack)} · ${esc(s.container)} · categoria ${esc(s.cat)}</p>
    </div>`,
    actions: `<button class="btn ghost" data-act="close-sheet">Fechar</button>
      <button class="btn primary" data-act="audit-sku" data-sku="${s.id}">${icon('clipboard')} Auditar este SKU</button>`
  });
}

/* ---------- Preço de concorrente ---------- */
function openCompetitorSheet() {
  openSheet({
    title: 'Preço de concorrente',
    sub: 'Registre o preço praticado no PDV para a negociação',
    body: `<div class="sheet-form">
      <label class="field"><span>Marca</span>
        <select id="compBrand">${COMPETITOR_BRANDS.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}</select>
      </label>
      <label class="field"><span>Produto / embalagem</span>
        <input id="compProduct" placeholder="Ex.: Coca-Cola Original Lata 350ml" maxlength="80" autocomplete="off">
      </label>
      <label class="field"><span>Preço praticado (R$)</span>
        <input id="compPrice" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0,00">
      </label>
    </div>`,
    actions: `<button class="btn ghost" data-act="close-sheet">Cancelar</button>
      <button class="btn primary" data-act="save-competitor">${icon('plus')} Adicionar</button>`
  });
}

/* ---------- Ajustes ---------- */
function openSettings() {
  const demoCount = STORES.filter((s) => state.stores[s.id].demo).length;
  openSheet({
    title: 'Ajustes',
    sub: `BLUE Field App v${APP_VERSION}`,
    body: `
    <div class="sheet-form">
      <label class="field"><span>Auditor responsável</span>
        <input id="auditorName" value="${esc(state.auditor)}" maxlength="50" autocomplete="off">
      </label>
    </div>

    <div class="sheet-section">
      <span class="label">Aplicativo</span>
      <div class="btn-row">
        <button class="btn soft sm" data-act="install">${icon('install')} Instalar no celular</button>
        <button class="btn ghost sm" data-act="export-backup">${icon('download')} Backup</button>
        <button class="btn ghost sm" data-act="import-backup">${icon('refresh')} Restaurar</button>
      </div>
      <p class="muted small mt6">Funciona offline. Os dados ficam salvos neste dispositivo.</p>
      <input type="file" id="backupInput" accept="application/json,.json" hidden>
    </div>

    <div class="sheet-section">
      <span class="label">Dados</span>
      <div class="row-between" style="margin-bottom:8px">
        <span class="muted small">${demoCount ? `${demoCount} loja(s) com dados de demonstração` : 'Todas as lojas com dados próprios'}</span>
        ${demoCount ? `<span class="badge warn">demo</span>` : `<span class="badge ok">ok</span>`}
      </div>
      <button class="btn danger-soft sm block" data-act="reset-all">${icon('refresh')} Zerar todas as auditorias</button>
      <p class="muted small mt6">Remove notas, fotos e preços de todas as 5 lojas e recomeça com checklists em branco.</p>
    </div>

    <div class="sheet-section">
      <span class="label">Metodologia</span>
      <p class="muted small" style="line-height:1.5">BLUE Execution Audit — base RED Coca-Cola, protocolo FEFO e KPI Engine (IEP, TRP, IVC). 71 SKUs Ambev mapeados em Araraquara/SP.</p>
      <button class="link mt6" data-act="go" data-route="sobre">Abrir metodologia →</button>
    </div>`,
    actions: `<button class="btn ghost" data-act="close-sheet">Fechar</button>
      <button class="btn primary" data-act="save-auditor">Salvar</button>`
  });
}

/* ---------- Confirmação ---------- */
function openConfirm({ title, text, label, action, danger = true }) {
  openSheet({
    title,
    body: `<p class="muted" style="line-height:1.6">${esc(text)}</p>`,
    actions: `<button class="btn ghost" data-act="close-sheet">Cancelar</button>
      <button class="btn ${danger ? 'danger-soft' : 'primary'}" data-act="${action}">${esc(label || 'Confirmar')}</button>`
  });
}

/* ---------- Instalação PWA ---------- */
function installApp() {
  if (isStandalone()) { toast('O BLUE Field já está instalado neste dispositivo.', 'ok'); return; }
  if (deferredPrompt) {
    const p = deferredPrompt;
    deferredPrompt = null;
    p.prompt();
    p.userChoice.then((choice) => {
      if (choice.outcome === 'accepted') toast('Instalando o BLUE Field...', 'ok');
    }).catch(() => {});
    return;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  openSheet({
    title: 'Instalar no celular',
    sub: 'Adicione à tela inicial e use como aplicativo',
    body: `<div class="sheet-section" style="margin-top:0">
      <span class="label">${ios ? 'iPhone / iPad (Safari)' : 'Android (Chrome)'}</span>
      <div class="fefo-steps">
        ${(ios ? [
          'Abra esta página no Safari.',
          'Toque no botão Compartilhar (quadrado com seta).',
          'Escolha “Adicionar à Tela de Início”.',
          'Confirme em “Adicionar”. O BLUE Field abre em tela cheia.'
        ] : [
          'Abra esta página no Chrome.',
          'Toque no menu ⋮ (canto superior direito).',
          'Escolha “Instalar aplicativo” ou “Adicionar à tela inicial”.',
          'Confirme. O app abre em tela cheia e funciona offline.'
        ]).map((s) => `<div class="fefo-step"><span>${esc(s)}</span></div>`).join('')}
      </div>
    </div>
    <p class="muted small mt14">Em computador, use o ícone de instalação na barra de endereço do Chrome ou Edge.</p>`,
    actions: `<button class="btn primary" data-act="close-sheet">Entendi</button>`
  });
}

/* ---------- Fotos ---------- */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1000;
        let w = img.width, h = img.height;
        const scale = Math.min(1, max / Math.max(w, h));
        w = Math.round(w * scale); h = Math.round(h * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handlePhotos(files) {
  const audit = currentAudit();
  const list = Array.from(files || []);
  if (!list.length) return;
  for (const file of list) {
    if (audit.photos.length >= 8) { toast('Limite de 8 fotos por auditoria.', 'warn'); break; }
    try {
      const data = await compressImage(file);
      audit.photos.push({ id: uid(), data, ts: Date.now() });
    } catch (e) {
      toast('Não foi possível processar a imagem.', 'bad');
    }
  }
  audit.updatedAt = Date.now();
  if (!persistNow()) {
    audit.photos.pop();
    toast('Armazenamento cheio. Remova fotos antigas para continuar.', 'bad');
  }
  rerenderKeepScroll();
}

/* ---------- Exportação / compartilhamento ---------- */
function downloadFile(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function exportCSV() {
  const store = currentStore();
  const audit = store.audit;
  const m = computeMetrics(audit);
  const rows = [];
  rows.push(['BLUE FIELD APP — AUDITORIA RED']);
  rows.push(['Loja', store.name]);
  rows.push(['Tipo', store.type]);
  rows.push(['Cidade', store.city]);
  rows.push(['Data', audit.updatedAt ? fmtDate(audit.updatedAt) : fmtDate(Date.now())]);
  rows.push(['Auditor', audit.auditor || state.auditor]);
  rows.push(['IEP (%)', m.iep == null ? '' : m.iep.toFixed(1)]);
  rows.push(['Cobertura (%)', m.coverage == null ? '' : m.coverage.toFixed(1)]);
  rows.push(['TRP (%)', m.trp == null ? '' : m.trp.toFixed(1)]);
  rows.push(['IVC (%)', m.ivc == null ? '' : m.ivc.toFixed(1)]);
  rows.push(['Share of Cold (%)', audit.coolerShare]);
  rows.push([]);
  rows.push(['ID SKU', 'Categoria', 'Subcategoria', 'Marca', 'Descrição', 'Embalagem', 'Fábrica (R$)', 'Sugerido (R$)', 'Praticado (R$)', 'Margem (%)', 'Presença', 'Frentes', 'Validade', 'Dias', 'Rebaixo', 'Geladeira', 'Foco RED', 'Observação']);
  SKUS.forEach((s) => {
    const it = audit.items[s.id] || {};
    const d = daysUntil(it.expiry);
    rows.push([
      s.id, s.cat, s.sub, s.brand, s.name, s.pack, s.factory.toFixed(2), s.shelf.toFixed(2),
      it.price ? Number(it.price).toFixed(2) : '', s.margin.toFixed(1),
      it.present === true ? 'Presente' : it.present === false ? 'Ruptura' : 'Não avaliado',
      it.fronts || 0, it.expiry || '', d == null ? '' : d,
      it.markdown ? 'Sim' : 'Não', it.cooler ? 'Sim' : 'Não', s.focus ? 'Sim' : 'Não',
      it.note || ''
    ]);
  });
  const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  downloadFile(`blue_auditoria_${store.id}_${dayISO()}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  toast('CSV exportado.', 'ok');
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  downloadFile(`blue_field_backup_${dayISO()}.json`, blob);
  toast('Backup exportado.', 'ok');
}

function shareReport() {
  const store = currentStore();
  const m = computeMetrics(store.audit);
  const lines = [
    `BLUE Field — ${store.name}`,
    `${store.type} · ${store.city}`,
    `Data: ${store.audit.updatedAt ? fmtDate(store.audit.updatedAt) : fmtDate(Date.now())}`,
    '',
    `IEP: ${pct(m.iep, 1)} (meta ≥ 90%)`,
    `Cobertura: ${pct(m.coverage, 1)} · ${m.present}/${m.audited} SKUs foco`,
    `Rupturas foco: ${m.absent}`,
    `Validade crítica: ${m.critical} (${m.criticalOk} tratados) · IVC ${pct(m.ivc, 0)}`,
    `Margem média: ${pct(m.margin, 1)} · Share of Cold: ${store.audit.coolerShare}%`,
    '',
    'Prioridades:',
    ...buildRecommendations(store, m).slice(0, 4).map((r, i) => `${i + 1}. ${r.title}`)
  ];
  const text = lines.join('\n');
  if (navigator.share) {
    navigator.share({ title: `Relatório BLUE — ${store.name}`, text }).catch(() => {});
    return;
  }
  const finish = () => toast('Relatório copiado para a área de transferência.', 'ok');
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
  } else {
    fallbackCopy(text, finish);
  }
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { toast('Não foi possível copiar.', 'bad'); }
  ta.remove();
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !data.stores) throw new Error('formato inválido');
      localStorage.setItem(LS_KEY, JSON.stringify(data));
      const loaded = loadState();
      if (!loaded) throw new Error('load');
      state = loaded;
      closeSheet();
      toast('Backup restaurado.', 'ok');
      render();
    } catch (e) {
      toast('Arquivo de backup inválido.', 'bad');
    }
  };
  reader.readAsText(file);
}

function printReport() {
  closeSheet();
  setTimeout(() => window.print(), 120);
}
