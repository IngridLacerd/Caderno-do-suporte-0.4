// ── CONSTANTES ────────────────────────────────────────────────────────────────

var STORAGE_PROCS   = 'suporte_procs_v3';
var STORAGE_CATS    = 'suporte_cats_v3';
var STORAGE_HISTORY = 'suporte_history_v3';

var DEFAULT_CATS = [
  { id: 'nfc',         label: 'NFC',         icon: 'ti-device-mobile', fixed: true },
  { id: 'xml',         label: 'XML',         icon: 'ti-file-code',     fixed: true },
  { id: 'impressao',   label: 'Impressão',   icon: 'ti-printer',       fixed: true },
  { id: 'atualizacao', label: 'Atualização', icon: 'ti-refresh',       fixed: true },
  { id: 'instalacao',  label: 'Instalação',  icon: 'ti-package',       fixed: true },
  { id: 'geral',       label: 'Geral',       icon: 'ti-tool',          fixed: true }
];

var CUSTOM_ICONS = [
  'ti-settings', 'ti-database', 'ti-wifi', 'ti-server', 'ti-shield',
  'ti-coin', 'ti-chart-bar', 'ti-users', 'ti-key', 'ti-bug'
];

var CAT_COLORS = {
  nfc:         { bg: '#E1F5EE', color: '#085041' },
  xml:         { bg: '#E6F1FB', color: '#0C447C' },
  impressao:   { bg: '#FAEEDA', color: '#633806' },
  atualizacao: { bg: '#EEEDFE', color: '#3C3489' },
  instalacao:  { bg: '#EAF3DE', color: '#27500A' },
  geral:       { bg: '#FAECE7', color: '#712B13' }
};

var STATUS_LABELS = {
  pendente:  'A fazer',
  andamento: 'Em andamento',
  resolvido: 'Resolvido'
};

var STATUS_ICONS = {
  pendente:  'ti-circle-dashed',
  andamento: 'ti-progress',
  resolvido: 'ti-circle-check'
};

var MAX_HISTORY = 30;

// ── ESTADO ────────────────────────────────────────────────────────────────────

var procs      = [];
var cats       = [];
var history    = [];
var currentView = 'dashboard'; // dashboard | favorites | history | category | all
var selCat     = null;
var editId     = null;
var stepCount  = 0;
var pendingStepImages = {}; // stepRowId -> array of base64 images (while editing)

// ── STORAGE SEGURO ────────────────────────────────────────────────────────────

function storageGet(key) {
  try { return localStorage.getItem(key); } catch(e) { return null; }
}

function storageSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch(e) { return false; }
}

// ── PERSISTÊNCIA ──────────────────────────────────────────────────────────────

function loadData() {
  var p = storageGet(STORAGE_PROCS);
  var c = storageGet(STORAGE_CATS);
  var h = storageGet(STORAGE_HISTORY);

  if (c) {
    try { cats = JSON.parse(c); } catch(e) { cats = DEFAULT_CATS.slice(); }
  } else {
    cats = DEFAULT_CATS.slice();
  }

  if (p) {
    try { procs = JSON.parse(p); } catch(e) { procs = getDefaultProcs(); }
  } else {
    procs = getDefaultProcs();
    saveProcs();
  }

  if (h) {
    try { history = JSON.parse(h); } catch(e) { history = []; }
  } else {
    history = [];
  }

  // Garantir campos novos em procedimentos antigos
  for (var i = 0; i < procs.length; i++) {
    if (procs[i].status === undefined) procs[i].status = 'pendente';
    if (procs[i].favorite === undefined) procs[i].favorite = false;
    if (procs[i].client === undefined) procs[i].client = { name: '', phone: '' };
    if (!procs[i].steps) procs[i].steps = [];
    for (var j = 0; j < procs[i].steps.length; j++) {
      if (typeof procs[i].steps[j] === 'string') {
        procs[i].steps[j] = { text: procs[i].steps[j], images: [] };
      }
      if (!procs[i].steps[j].images) procs[i].steps[j].images = [];
    }
  }
}

function saveProcs() {
  storageSet(STORAGE_PROCS, JSON.stringify(procs));
}

function saveCats() {
  storageSet(STORAGE_CATS, JSON.stringify(cats));
}

function saveHistory() {
  storageSet(STORAGE_HISTORY, JSON.stringify(history));
}

function getDefaultProcs() {
  return [
    {
      id: 1,
      title: 'Configurar impressora fiscal',
      cat: 'impressao',
      status: 'resolvido',
      favorite: true,
      steps: [
        { text: 'Verificar se a impressora está conectada à rede ou USB', images: [] },
        { text: 'Acessar Configurações > Periféricos > Impressoras', images: [] },
        { text: 'Clicar em Adicionar impressora e selecionar o modelo', images: [] },
        { text: 'Instalar o driver caso solicitado', images: [] },
        { text: 'Realizar impressão de teste pelo sistema', images: [] }
      ],
      obs: 'Para impressoras Bematech, usar driver versão 3.x ou superior.',
      client: { name: '', phone: '' }
    },
    {
      id: 2,
      title: 'Emitir NFC-e manualmente',
      cat: 'nfc',
      status: 'pendente',
      favorite: false,
      steps: [
        { text: 'Acessar o menu Fiscal > NFC-e', images: [] },
        { text: 'Selecionar a venda pelo número do cupom', images: [] },
        { text: 'Revisar os dados do cliente e itens', images: [] },
        { text: 'Clicar em Transmitir e aguardar o retorno da SEFAZ', images: [] },
        { text: 'Imprimir o DANFE ou enviar por e-mail ao cliente', images: [] }
      ],
      obs: 'Certificado digital deve estar válido. Verificar prazo de validade mensalmente.',
      client: { name: '', phone: '' }
    },
    {
      id: 3,
      title: 'Importar XML de nota de entrada',
      cat: 'xml',
      status: 'andamento',
      favorite: false,
      steps: [
        { text: 'Baixar o XML da NF-e no portal do fornecedor ou e-mail', images: [] },
        { text: 'Acessar Estoque > Entrada de Mercadoria > Importar XML', images: [] },
        { text: 'Selecionar o arquivo .xml baixado', images: [] },
        { text: 'Conferir os itens, quantidades e preços com a NF física', images: [] },
        { text: 'Confirmar a entrada e arquivar o XML', images: [] }
      ],
      obs: '',
      client: { name: '', phone: '' }
    }
  ];
}

// ── HISTÓRICO ─────────────────────────────────────────────────────────────────

function logHistory(procId) {
  var p = findProc(procId);
  if (!p) return;

  // remove entrada anterior do mesmo procedimento
  history = history.filter(function(h) { return h.procId !== procId; });

  history.unshift({
    procId: procId,
    title: p.title,
    cat: p.cat,
    timestamp: Date.now()
  });

  if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
  saveHistory();
}

function clearHistory() {
  if (!confirm('Limpar todo o histórico de acessos?')) return;
  history = [];
  saveHistory();
  render();
}

function formatRelativeTime(ts) {
  var diff = Date.now() - ts;
  var min = Math.floor(diff / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return 'há ' + min + ' min';
  var hr = Math.floor(min / 60);
  if (hr < 24) return 'há ' + hr + 'h';
  var day = Math.floor(hr / 24);
  if (day === 1) return 'ontem';
  return 'há ' + day + ' dias';
}

// ── HELPERS DE DADOS ─────────────────────────────────────────────────────────

function findProc(id) {
  for (var i = 0; i < procs.length; i++) {
    if (procs[i].id === id) return procs[i];
  }
  return null;
}

function getCatMeta(id) {
  for (var i = 0; i < cats.length; i++) {
    if (cats[i].id === id) return cats[i];
  }
  return { label: id, icon: 'ti-tool' };
}

function getBadgeStyle(catId) {
  var s = CAT_COLORS[catId] || { bg: '#F1EFE8', color: '#5F5E5A' };
  return 'background:' + s.bg + ';color:' + s.color;
}

function getFavorites() {
  return procs.filter(function(p) { return p.favorite; });
}

// ── NAVEGAÇÃO / VIEWS ────────────────────────────────────────────────────────

function setView(view, catId) {
  currentView = view;
  selCat = catId || null;
  var s = document.getElementById('search');
  if (s) s.value = '';
  var sf = document.getElementById('status-filter');
  if (sf) sf.value = '';
  render();
  closeSidebar();
}

function onSearchInput() {
  var q = document.getElementById('search').value.trim();
  if (q && currentView === 'dashboard') {
    currentView = 'all';
    selCat = null;
  }
  render();
}

// ── SIDEBAR ───────────────────────────────────────────────────────────────────

function renderSidebar() {
  // itens de visão geral
  setActiveClass('view-dashboard', currentView === 'dashboard');
  setActiveClass('view-favorites', currentView === 'favorites');
  setActiveClass('view-history', currentView === 'history');

  var favCount = document.getElementById('fav-count');
  if (favCount) favCount.textContent = getFavorites().length;

  // categorias
  var list = document.getElementById('cat-list');
  if (list) {
    var html = '';
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var count = procs.filter(function(p) { return p.cat === c.id; }).length;
      var active = (currentView === 'category' && selCat === c.id);
      html += '<div class="cat-item' + (active ? ' active' : '') + '" onclick="setView(\'category\',\'' + c.id + '\')">'
        + '<i class="ti ' + c.icon + ' cat-icon"></i>'
        + '<span>' + esc(c.label) + '</span>'
        + '<span class="cat-count">' + count + '</span>'
        + '</div>';
    }
    list.innerHTML = html;
  }

  var stat = document.getElementById('total-stat');
  if (stat) stat.textContent = procs.length + ' procedimento' + (procs.length !== 1 ? 's' : '') + ' no total';
}

function setActiveClass(id, isActive) {
  var el = document.getElementById(id);
  if (!el) return;
  if (isActive) el.classList.add('active');
  else el.classList.remove('active');
}

// ── RENDER PRINCIPAL ─────────────────────────────────────────────────────────

function render() {
  renderSidebar();

  var dashboardEl = document.getElementById('dashboard-view');
  var historyEl   = document.getElementById('history-view');
  var gridEl      = document.getElementById('cards-grid');

  var q = document.getElementById('search') ? document.getElementById('search').value.trim().toLowerCase() : '';
  var statusFilter = document.getElementById('status-filter') ? document.getElementById('status-filter').value : '';

  // título do topo
  var title = 'Painel';
  if (currentView === 'favorites') title = 'Favoritos';
  else if (currentView === 'history') title = 'Histórico';
  else if (currentView === 'category') title = getCatMeta(selCat).label;
  else if (currentView === 'all') title = 'Todos os procedimentos';

  var titleEl = document.getElementById('content-title');
  var topbarEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = title;
  if (topbarEl) topbarEl.textContent = title;

  // mostrar/esconder seções
  if (currentView === 'dashboard' && !q) {
    dashboardEl.style.display = '';
    historyEl.style.display = 'none';
    gridEl.style.display = 'none';
    renderDashboard();
    var countEl = document.getElementById('content-count');
    if (countEl) countEl.textContent = '';
    return;
  }

  if (currentView === 'history' && !q) {
    dashboardEl.style.display = 'none';
    historyEl.style.display = '';
    gridEl.style.display = 'none';
    renderHistory();
    var countEl2 = document.getElementById('content-count');
    if (countEl2) countEl2.textContent = history.length + ' acesso' + (history.length !== 1 ? 's' : '');
    return;
  }

  // lista de cards (all / favorites / category / busca)
  dashboardEl.style.display = 'none';
  historyEl.style.display = 'none';
  gridEl.style.display = '';

  var filtered = procs.filter(function(p) {
    var matchView = true;
    if (currentView === 'favorites') matchView = p.favorite;
    else if (currentView === 'category') matchView = p.cat === selCat;
    // 'all' e dashboard-com-busca: sem filtro de view

    var matchStatus = !statusFilter || p.status === statusFilter;

    var matchQ = !q
      || p.title.toLowerCase().indexOf(q) !== -1
      || p.steps.some(function(s) { return s.text.toLowerCase().indexOf(q) !== -1; })
      || (p.obs && p.obs.toLowerCase().indexOf(q) !== -1)
      || (p.client && p.client.name && p.client.name.toLowerCase().indexOf(q) !== -1);

    return matchView && matchStatus && matchQ;
  });

  var countEl3 = document.getElementById('content-count');
  if (countEl3) countEl3.textContent = filtered.length + ' procedimento' + (filtered.length !== 1 ? 's' : '');

  if (!filtered.length) {
    gridEl.innerHTML = '<div class="empty-state">'
      + '<i class="ti ti-search"></i>'
      + '<p>Nenhum procedimento encontrado.<br>'
      + (!q && currentView !== 'favorites' ? '<button class="see-link" onclick="openModal()">Criar novo →</button>' : 'Tente outra busca ou filtro.')
      + '</p></div>';
    return;
  }

  var html = '';
  for (var i = 0; i < filtered.length; i++) {
    html += renderCardHtml(filtered[i]);
  }
  gridEl.innerHTML = html;
}

function renderCardHtml(p) {
  var meta = getCatMeta(p.cat);
  var statusLabel = STATUS_LABELS[p.status] || STATUS_LABELS.pendente;
  var statusIcon = STATUS_ICONS[p.status] || STATUS_ICONS.pendente;
  var statusClass = 'badge-status-' + (p.status || 'pendente');

  return '<div class="proc-card" id="card-' + p.id + '">'
    + '<div class="proc-card-top">'
    + '<div class="proc-title-wrap">'
    + '<div>'
    + '<div class="proc-title">' + esc(p.title) + '</div>'
    + '<div class="proc-badges">'
    + '<span class="badge" style="' + getBadgeStyle(p.cat) + '">'
    + '<i class="ti ' + meta.icon + '" style="font-size:12px"></i> ' + esc(meta.label)
    + '</span>'
    + '<span class="badge ' + statusClass + '">'
    + '<i class="ti ' + statusIcon + '" style="font-size:12px"></i> ' + statusLabel
    + '</span>'
    + '</div>'
    + '</div>'
    + '</div>'
    + '<div class="proc-actions">'
    + '<button class="icon-btn fav' + (p.favorite ? ' active' : '') + '" onclick="toggleFavorite(' + p.id + ', event)" title="Favoritar">'
    + '<i class="ti ' + (p.favorite ? 'ti-star-filled' : 'ti-star') + '"></i></button>'
    + '<button class="icon-btn" onclick="openEdit(' + p.id + ')" title="Editar"><i class="ti ti-edit"></i></button>'
    + '<button class="icon-btn del" onclick="deleteProc(' + p.id + ')" title="Excluir"><i class="ti ti-trash"></i></button>'
    + '</div>'
    + '</div>'
    + '<div class="proc-steps-preview">'
    + p.steps.length + ' passo' + (p.steps.length !== 1 ? 's' : '') + ' · '
    + '<button class="see-link" onclick="openView(' + p.id + ')">ver procedimento →</button>'
    + '</div>'
    + '</div>';
}

// ── DASHBOARD ────────────────────────────────────────────────────────────────

function renderDashboard() {
  var total = procs.length;
  var resolvido = procs.filter(function(p) { return p.status === 'resolvido'; }).length;
  var andamento = procs.filter(function(p) { return p.status === 'andamento'; }).length;
  var pendente  = procs.filter(function(p) { return p.status === 'pendente'; }).length;

  setText('m-total', total);
  setText('m-resolvido', resolvido);
  setText('m-andamento', andamento);
  setText('m-pendente', pendente);

  // recentes
  var recentEl = document.getElementById('recent-list');
  if (recentEl) {
    if (!history.length) {
      recentEl.innerHTML = '<div class="mini-empty">Nenhum acesso registrado ainda.</div>';
    } else {
      var html = '';
      var shown = history.slice(0, 5);
      for (var i = 0; i < shown.length; i++) {
        var h = shown[i];
        var exists = findProc(h.procId);
        if (!exists) continue;
        html += '<div class="mini-item" onclick="openView(' + h.procId + ')">'
          + '<i class="ti ti-file-text" style="color:var(--accent)"></i>'
          + '<span class="mini-item-title">' + esc(h.title) + '</span>'
          + '<span class="mini-item-meta">' + formatRelativeTime(h.timestamp) + '</span>'
          + '</div>';
      }
      recentEl.innerHTML = html || '<div class="mini-empty">Nenhum acesso registrado ainda.</div>';
    }
  }

  // favoritos
  var favEl = document.getElementById('fav-list');
  if (favEl) {
    var favs = getFavorites();
    if (!favs.length) {
      favEl.innerHTML = '<div class="mini-empty">Nenhum favorito ainda. Clique na estrela de um procedimento.</div>';
    } else {
      var fhtml = '';
      for (var j = 0; j < favs.length; j++) {
        var f = favs[j];
        var fmeta = getCatMeta(f.cat);
        fhtml += '<div class="mini-item" onclick="openView(' + f.id + ')">'
          + '<i class="ti ti-star-filled" style="color:var(--star)"></i>'
          + '<span class="mini-item-title">' + esc(f.title) + '</span>'
          + '<span class="mini-item-meta">' + esc(fmeta.label) + '</span>'
          + '</div>';
      }
      favEl.innerHTML = fhtml;
    }
  }

  // visão por categoria
  var catGrid = document.getElementById('cat-overview-grid');
  if (catGrid) {
    var chtml = '';
    for (var k = 0; k < cats.length; k++) {
      var c = cats[k];
      var count = procs.filter(function(p) { return p.cat === c.id; }).length;
      chtml += '<div class="proc-card" style="cursor:pointer" onclick="setView(\'category\',\'' + c.id + '\')">'
        + '<div class="proc-card-top">'
        + '<div class="proc-title-wrap"><div>'
        + '<div class="proc-title"><i class="ti ' + c.icon + '" style="color:var(--accent);margin-right:6px"></i>' + esc(c.label) + '</div>'
        + '</div></div>'
        + '</div>'
        + '<div class="proc-steps-preview">' + count + ' procedimento' + (count !== 1 ? 's' : '') + '</div>'
        + '</div>';
    }
    catGrid.innerHTML = chtml;
  }
}

function setText(id, val) {
  var el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── HISTÓRICO (VIEW) ─────────────────────────────────────────────────────────

function renderHistory() {
  var el = document.getElementById('history-list');
  if (!el) return;

  if (!history.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-history"></i><p>Nenhum acesso registrado ainda.<br>Abra um procedimento para começar o histórico.</p></div>';
    return;
  }

  var html = '';
  for (var i = 0; i < history.length; i++) {
    var h = history[i];
    var exists = findProc(h.procId);
    var meta = getCatMeta(h.cat);
    html += '<div class="mini-item"' + (exists ? ' onclick="openView(' + h.procId + ')"' : ' style="opacity:0.5;cursor:default"') + '>'
      + '<i class="ti ' + meta.icon + '" style="color:var(--accent)"></i>'
      + '<span class="mini-item-title">' + esc(h.title) + (!exists ? ' (removido)' : '') + '</span>'
      + '<span class="mini-item-meta">' + formatRelativeTime(h.timestamp) + '</span>'
      + '</div>';
  }
  el.innerHTML = html;
}

// ── FAVORITOS / STATUS ───────────────────────────────────────────────────────

function toggleFavorite(id, e) {
  if (e) e.stopPropagation();
  var p = findProc(id);
  if (!p) return;
  p.favorite = !p.favorite;
  saveProcs();
  render();
}

// ── MODAL VISUALIZAÇÃO ───────────────────────────────────────────────────────

function openView(id) {
  var p = findProc(id);
  if (!p) return;

  logHistory(id);

  var meta = getCatMeta(p.cat);
  var statusLabel = STATUS_LABELS[p.status] || STATUS_LABELS.pendente;
  var statusIcon = STATUS_ICONS[p.status] || STATUS_ICONS.pendente;
  var statusClass = 'badge-status-' + (p.status || 'pendente');

  var stepsHtml = '';
  for (var i = 0; i < p.steps.length; i++) {
    var s = p.steps[i];
    var imgsHtml = '';
    if (s.images && s.images.length) {
      for (var j = 0; j < s.images.length; j++) {
        imgsHtml += '<img src="' + s.images[j] + '" onclick="openLightbox(\'' + s.images[j].replace(/'/g,"\\'") + '\')" alt="Imagem do passo ' + (i+1) + '" />';
      }
    }
    stepsHtml += '<div class="view-step">'
      + '<div class="step-num">' + (i + 1) + '</div>'
      + '<div class="view-step-body">'
      + '<div class="step-text">' + esc(s.text) + '</div>'
      + (imgsHtml ? '<div class="step-images">' + imgsHtml + '</div>' : '')
      + '</div>'
      + '</div>';
  }

  var obsHtml = p.obs ? '<div class="obs-box"><strong>Obs:</strong> ' + esc(p.obs) + '</div>' : '';

  var contactHtml = '';
  if (p.client && (p.client.name || p.client.phone)) {
    contactHtml = '<div class="contact-box">'
      + (p.client.name ? '<span><i class="ti ti-user"></i>' + esc(p.client.name) + '</span>' : '')
      + (p.client.phone ? '<span><i class="ti ti-phone"></i>' + esc(p.client.phone) + '</span>' : '')
      + '</div>';
  }

  var html = '<div id="print-area">'
    + '<div class="view-header">'
    + '<div>'
    + '<div class="view-title">' + esc(p.title) + '</div>'
    + '<div class="view-badges">'
    + '<span class="badge" style="' + getBadgeStyle(p.cat) + '">'
    + '<i class="ti ' + meta.icon + '" style="font-size:12px"></i> ' + esc(meta.label)
    + '</span>'
    + '<span class="badge ' + statusClass + '">'
    + '<i class="ti ' + statusIcon + '" style="font-size:12px"></i> ' + statusLabel
    + '</span>'
    + '</div>'
    + '</div>'
    + '<div class="view-actions">'
    + '<button class="icon-btn fav' + (p.favorite ? ' active' : '') + '" onclick="toggleFavorite(' + p.id + ');reopenView(' + p.id + ')" title="Favoritar">'
    + '<i class="ti ' + (p.favorite ? 'ti-star-filled' : 'ti-star') + '"></i></button>'
    + '<button class="icon-btn" onclick="printProc()" title="Imprimir / exportar PDF"><i class="ti ti-printer"></i></button>'
    + '<button class="icon-btn" onclick="closeModal(\'view-modal\');openEdit(' + p.id + ')" title="Editar"><i class="ti ti-edit"></i></button>'
    + '<button class="icon-btn" onclick="closeModal(\'view-modal\')" title="Fechar"><i class="ti ti-x"></i></button>'
    + '</div>'
    + '</div>'
    + '<div class="view-steps">' + stepsHtml + '</div>'
    + obsHtml
    + contactHtml
    + '</div>';

  document.getElementById('view-modal-content').innerHTML = html;
  document.getElementById('view-modal').style.display = 'flex';
}

function reopenView(id) {
  openView(id);
}

function printProc() {
  window.print();
}

function openLightbox(src) {
  var lb = document.createElement('div');
  lb.className = 'image-lightbox';
  lb.onclick = function() { lb.remove(); };
  var img = document.createElement('img');
  img.src = src;
  lb.appendChild(img);
  document.body.appendChild(lb);
}

// ── MODAL PROCEDIMENTO (CRIAR/EDITAR) ────────────────────────────────────────

function populateCatSelect() {
  var sel = document.getElementById('f-cat');
  if (!sel) return;
  var html = '';
  for (var i = 0; i < cats.length; i++) {
    html += '<option value="' + cats[i].id + '">' + esc(cats[i].label) + '</option>';
  }
  sel.innerHTML = html;
}

function openModal() {
  editId = null;
  stepCount = 0;
  pendingStepImages = {};

  setVal('f-title', '');
  setVal('f-obs', '');
  setVal('f-client-name', '');
  setVal('f-client-phone', '');
  var se = document.getElementById('steps-editor');
  if (se) se.innerHTML = '';

  var mt = document.getElementById('modal-title');
  if (mt) mt.textContent = 'Novo procedimento';

  populateCatSelect();
  setVal('f-status', 'pendente');
  addStep();

  var modal = document.getElementById('proc-modal');
  if (modal) modal.style.display = 'flex';
}

function openEdit(id) {
  var p = findProc(id);
  if (!p) return;

  editId = id;
  stepCount = 0;
  pendingStepImages = {};

  var mt = document.getElementById('modal-title');
  if (mt) mt.textContent = 'Editar procedimento';

  setVal('f-title', p.title);
  setVal('f-obs', p.obs || '');
  setVal('f-client-name', (p.client && p.client.name) || '');
  setVal('f-client-phone', (p.client && p.client.phone) || '');

  var se = document.getElementById('steps-editor');
  if (se) se.innerHTML = '';

  populateCatSelect();
  setVal('f-cat', p.cat);
  setVal('f-status', p.status || 'pendente');

  for (var j = 0; j < p.steps.length; j++) {
    addStep(p.steps[j].text, p.steps[j].images);
  }

  var modal = document.getElementById('proc-modal');
  if (modal) modal.style.display = 'flex';
}

function setVal(id, val) {
  var el = document.getElementById(id);
  if (el) el.value = val;
}

function addStep(text, images) {
  text = text || '';
  images = images || [];
  stepCount++;
  var rowId = 'step-' + stepCount;
  pendingStepImages[rowId] = images.slice();

  var num = document.querySelectorAll('.step-edit-row').length + 1;
  var div = document.createElement('div');
  div.className = 'step-edit-row';
  div.id = rowId;

  div.innerHTML = '<div class="step-edit-top">'
    + '<span>' + num + '.</span>'
    + '<input type="text" placeholder="Descreva o passo..." value="' + esc(text) + '" />'
    + '<button class="icon-btn del" onclick="removeStep(\'' + rowId + '\')" title="Remover passo"><i class="ti ti-x"></i></button>'
    + '</div>'
    + '<div class="step-img-row" id="' + rowId + '-imgs"></div>'
    + '<div>'
    + '<label class="img-upload-btn">'
    + '<i class="ti ti-photo-plus" style="font-size:14px"></i> Adicionar imagem'
    + '<input type="file" accept="image/*" multiple style="display:none" onchange="handleStepImage(event, \'' + rowId + '\')" />'
    + '</label>'
    + '</div>';

  document.getElementById('steps-editor').appendChild(div);
  renderStepImages(rowId);
}

function handleStepImage(event, rowId) {
  var files = event.target.files;
  if (!files || !files.length) return;

  var remaining = files.length;
  for (var i = 0; i < files.length; i++) {
    var file = files[i];
    var reader = new FileReader();
    reader.onload = (function(rId) {
      return function(e) {
        pendingStepImages[rId] = pendingStepImages[rId] || [];
        pendingStepImages[rId].push(e.target.result);
        renderStepImages(rId);
      };
    })(rowId);
    reader.readAsDataURL(file);
  }
  event.target.value = '';
}

function renderStepImages(rowId) {
  var container = document.getElementById(rowId + '-imgs');
  if (!container) return;
  var imgs = pendingStepImages[rowId] || [];
  var html = '';
  for (var i = 0; i < imgs.length; i++) {
    html += '<div class="step-img-thumb">'
      + '<img src="' + imgs[i] + '" alt="prévia" />'
      + '<button class="rm-img" onclick="removeStepImage(\'' + rowId + '\',' + i + ')" title="Remover imagem"><i class="ti ti-x"></i></button>'
      + '</div>';
  }
  container.innerHTML = html;
}

function removeStepImage(rowId, idx) {
  if (!pendingStepImages[rowId]) return;
  pendingStepImages[rowId].splice(idx, 1);
  renderStepImages(rowId);
}

function removeStep(rowId) {
  var el = document.getElementById(rowId);
  if (el) el.remove();
  delete pendingStepImages[rowId];
  renumberSteps();
}

function renumberSteps() {
  var rows = document.querySelectorAll('.step-edit-row');
  for (var i = 0; i < rows.length; i++) {
    rows[i].querySelector('.step-edit-top span').textContent = (i + 1) + '.';
  }
}

function saveProc() {
  var title = (document.getElementById('f-title').value || '').trim();
  if (!title) { showToast('Informe o título do procedimento.'); return; }

  var rows = document.querySelectorAll('.step-edit-row');
  var steps = [];
  for (var i = 0; i < rows.length; i++) {
    var input = rows[i].querySelector('.step-edit-top input');
    var text = input.value.trim();
    if (!text) continue;
    var rowId = rows[i].id;
    steps.push({
      text: text,
      images: (pendingStepImages[rowId] || []).slice()
    });
  }

  if (!steps.length) { showToast('Adicione pelo menos um passo.'); return; }

  var catEl = document.getElementById('f-cat');
  var statusEl = document.getElementById('f-status');
  var obsEl = document.getElementById('f-obs');
  var clientName = document.getElementById('f-client-name').value.trim();
  var clientPhone = document.getElementById('f-client-phone').value.trim();

  var proc = {
    id:       editId || Date.now(),
    title:    title,
    cat:      catEl ? catEl.value : 'geral',
    status:   statusEl ? statusEl.value : 'pendente',
    steps:    steps,
    obs:      obsEl ? obsEl.value.trim() : '',
    client:   { name: clientName, phone: clientPhone },
    favorite: false
  };

  if (editId) {
    var existing = findProc(editId);
    proc.favorite = existing ? existing.favorite : false;
    for (var k = 0; k < procs.length; k++) {
      if (procs[k].id === editId) { procs[k] = proc; break; }
    }
    showToast('Procedimento atualizado.');
  } else {
    procs.unshift(proc);
    showToast('Procedimento salvo.');
  }

  saveProcs();
  closeModal('proc-modal');
  render();
}

function deleteProc(id) {
  if (!confirm('Excluir este procedimento? Essa ação não pode ser desfeita.')) return;
  procs = procs.filter(function(p) { return p.id !== id; });
  history = history.filter(function(h) { return h.procId !== id; });
  saveProcs();
  saveHistory();
  render();
  showToast('Procedimento excluído.');
}

// ── MODAL CATEGORIAS ──────────────────────────────────────────────────────────

function openCatModal() {
  renderCatManage();
  var modal = document.getElementById('cat-modal');
  if (modal) modal.style.display = 'flex';
  var inp = document.getElementById('new-cat-input');
  if (inp) inp.focus();
}

function renderCatManage() {
  var list = document.getElementById('cat-manage-list');
  if (!list) return;
  var html = '';
  for (var i = 0; i < cats.length; i++) {
    var c = cats[i];
    html += '<div class="cat-manage-item' + (c.fixed ? ' fixed' : '') + '">'
      + '<i class="ti ' + c.icon + ' cat-icon"></i>'
      + '<span>' + esc(c.label) + '</span>'
      + '<button class="cat-del-btn" onclick="deleteCat(\'' + c.id + '\')" title="Remover"><i class="ti ti-x"></i></button>'
      + '</div>';
  }
  list.innerHTML = html;
}

function addCat() {
  var input = document.getElementById('new-cat-input');
  if (!input) return;
  var label = input.value.trim();
  if (!label) return;

  for (var i = 0; i < cats.length; i++) {
    if (cats[i].label.toLowerCase() === label.toLowerCase()) {
      showToast('Categoria já existe.');
      return;
    }
  }

  var id   = label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
  var icon = CUSTOM_ICONS[cats.length % CUSTOM_ICONS.length];
  cats.push({ id: id, label: label, icon: icon, fixed: false });

  saveCats();
  input.value = '';
  renderCatManage();
  renderSidebar();
  showToast('Categoria "' + label + '" adicionada.');
}

function deleteCat(id) {
  if (cats.length <= 1) {
    showToast('É preciso manter ao menos uma categoria.');
    return;
  }

  var inUse = procs.some(function(p) { return p.cat === id; });
  var fallback = cats.filter(function(c) { return c.id !== id; })[0];

  if (inUse) {
    if (!confirm('Existem procedimentos nessa categoria. Mover para "' + fallback.label + '"?')) return;
    for (var j = 0; j < procs.length; j++) {
      if (procs[j].cat === id) procs[j].cat = fallback.id;
    }
    saveProcs();
  }

  cats = cats.filter(function(c) { return c.id !== id; });
  if (currentView === 'category' && selCat === id) {
    currentView = 'dashboard';
    selCat = null;
  }
  saveCats();
  renderCatManage();
  render();
}

// ── UTILITÁRIOS ───────────────────────────────────────────────────────────────

function closeModal(id) {
  var el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function checkOverlayClose(e, id) {
  if (e.target && e.target.classList.contains('modal-overlay')) closeModal(id);
}

function esc(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}

var toastTimer;
function showToast(msg) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { t.classList.remove('show'); }, 2500);
}

function toggleSidebar() {
  var sb = document.getElementById('sidebar');
  var ov = document.getElementById('sidebar-overlay');
  if (sb) sb.classList.toggle('open');
  if (ov) ov.classList.toggle('visible');
}

function closeSidebar() {
  var sb = document.getElementById('sidebar');
  var ov = document.getElementById('sidebar-overlay');
  if (sb) sb.classList.remove('open');
  if (ov) ov.classList.remove('visible');
}

// ── INICIALIZAÇÃO ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function() {
  loadData();
  render();

  // ESC fecha modais/lightbox
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeModal('proc-modal');
      closeModal('cat-modal');
      closeModal('view-modal');
      var lb = document.querySelector('.image-lightbox');
      if (lb) lb.remove();
    }
  });
});