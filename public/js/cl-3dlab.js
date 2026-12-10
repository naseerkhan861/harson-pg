"use strict";
(() => {
  const { categories, products, featuredIds, uppers, soles, lattices, finishes, tongues, tongueColors, laceColors, metricLabels, sizes, defaultFor, normalize, modelName } = window.Harson3DLabModel;
  const assetBackground = name => 'var(--harson-asset-' + name.replace(/\./g, '-') + ')';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  let state = defaultFor(), history = [], activeTab = 'design', category = '全部', search = '', inEditor = false, compare = false, recommendation = '', recommendationKey = '';
  // Browser-local demo records, isolated by the authenticated Harson-Base user.
  let userScope = null;
  let records = [];
  let orders = [];
  let delivery = '配送';
  let toastTimer;
  function storageKey(kind) {
    if (!userScope)
      throw new Error('Authentication required');
    return `harson.3dlab.${userScope}.${kind}`;
  }
  function read(kind) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey(kind)));
      if (!Array.isArray(value))
        return [];
      return value.filter(item => item && /^HS-[A-Za-z0-9-]+$/.test(item.id)).map(item => {
        const config = normalize(item.config);
        return kind === 'orders' ? {
          id: item.id, config,
          stage: Math.min(5, Math.max(0, Number.isInteger(item.stage) ? item.stage : 0)),
          delivery: item.delivery === '自提' ? '自提' : '配送'
        } : { id: item.id, config };
      });
    }
    catch {
      return [];
    }
  }
  function write() {
    try {
      localStorage.setItem(storageKey('saved'), JSON.stringify(records));
      localStorage.setItem(storageKey('orders'), JSON.stringify(orders));
      return true;
    }
    catch {
      return false;
    }
  }
  async function verifyCurrentUser() {
    document.body.classList.add('auth-pending');
    try {
      const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401 || response.status === 403) {
        window.location.replace('/login');
        return false;
      }
      if (!response.ok)
        throw new Error('Authentication check failed');
      const payload = await response.json();
      if (payload.success !== true || !payload.user?.id) {
        window.location.replace('/login');
        return false;
      }
      const nextScope = encodeURIComponent(String(payload.user.id));
      if (userScope && userScope !== nextScope) {
        window.location.reload();
        return false;
      }
      userScope = nextScope;
      records = read('saved');
      orders = read('orders');
      document.body.classList.remove('auth-pending');
      return true;
    }
    catch {
      $('#authStatus').textContent = '登录状态验证失败，请刷新页面重试。';
      return false;
    }
  }
  function show(el) {
    el?.classList.remove('hidden');
  }
  function hide(el) {
    el?.classList.add('hidden');
  }
  function toast(s) {
    $('#toast').textContent = s;
    show($('#toast'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => hide($('#toast')), 2700);
  }
  function setHTML(element, markup) {
    element.innerHTML = markup;
    element.querySelectorAll('[data-image]').forEach(node => {
      const name = node.dataset.image;
      if (/^[a-z0-9-]+\.webp$/.test(name))
        node.style.backgroundImage = assetBackground(name);
    });
    element.querySelectorAll('[data-color]').forEach(node => {
      if (/^#[0-9a-f]{6}$/i.test(node.dataset.color))
        node.style.backgroundColor = node.dataset.color;
    });
  }
  function productHTML(p, small = false, featured = false, main = false) {
    const colors = p.id === 'via' ? Object.values(uppers).map(v => v.color) : p.id === 'neo' ? Object.values(finishes).map(v => v.color) : [p.color || '#adaba8'];
    const asset = main ? 'via-white.webp' : p.asset;
    return `<button class="${small ? 'menu-mini' : 'product'} ${featured ? 'featured-product' : ''} ${main ? 'featured-main light-card' : ''}" data-id="${p.id}" aria-label="${p.name} ${p.desc}"><div class="product-picture" data-image="${asset}"></div>${!small && (p.interactive || p.preset) ? '<span class="tag customizable">可定制</span>' : ''}<div class="product-info"><div><h3>${p.name}</h3><p>${p.desc}</p></div><div class="product-detail"><span class="swatches">${colors.map(c => `<i data-color="${c}"></i>`).join('')}</span><span class="product-price">¥${p.price} 起</span></div></div></button>`;
  }
  function renderCatalog() {
    $('#categoryFilters').innerHTML = categories.map(c => `<button class="pill ${category === c ? 'active' : ''}" data-category="${c}">${c}</button>`).join('');
    $('#catalogueTitle').textContent = search ? '搜索结果' : category === '全部' ? '全部鞋款' : category;
    const results = products.filter(p => (category === '全部' || p.category === category) && (!search || [p.name, p.desc, p.tags, p.category, p.route].join(' ').toLowerCase().includes(search.toLowerCase())));
    const curated = category === '全部' && !search;
    if (curated) {
      show($('#featuredSection'));
      setHTML($('#featuredGrid'), featuredIds.map((id, i) => productHTML(products.find(p => p.id === id), false, true, i === 0)).join(''));
      show($('#moreHeading h2'));
    }
    else {
      hide($('#featuredSection'));
      hide($('#moreHeading h2'));
    }
    const remaining = curated ? results.filter(p => !featuredIds.includes(p.id)) : results;
    $('#resultCount').textContent = remaining.length + ' 款设计';
    setHTML($('#catalog'), remaining.length ? remaining.map(p => productHTML(p)).join('') : '<div class="empty">没有匹配的鞋款。尝试其他关键词。</div>');
  }
  function chooseCategory(c, scroll = true) {
    category = c;
    search = '';
    $('#searchInput').value = '';
    renderCatalog();
    if (scroll)
      $('#collection').scrollIntoView({ behavior: 'smooth' });
  }
  function showShop(scroll = false) {
    inEditor = false;
    document.body.classList.remove('editor-mode', 'neo-mode');
    hide($('#editor'));
    show($('#shop'));
    $('#explore').classList.add('active');
    $('#create').classList.remove('active');
    updateSuggestions();
    if (scroll)
      window.scrollTo(0, 0);
  }
  function showEditor(config = null) {
    state = normalize(config);
    history = [];
    compare = false;
    recommendation = '';
    recommendationKey = '';
    activeTab = 'design';
    inEditor = true;
    document.body.classList.add('editor-mode');
    hide($('#shop'));
    show($('#editor'));
    hide($('#menuOverlay'));
    hide($('#modalOverlay'));
    $('#explore').classList.remove('active');
    $('#create').classList.add('active');
    renderEditor();
    updateSuggestions();
    window.scrollTo(0, 0);
  }
  function selectProduct(id) {
    hide($('#menuOverlay'));
    const p = products.find(x => x.id === id);
    if (!p)
      return;
    if (p.preset) {
      showEditor(p.preset);
      return;
    }
    if (p.interactive) {
      showEditor({ model: p.id });
      return;
    }
    modal(`<button class="modal-close" data-close>×</button><div class="eyebrow">${p.route} · 展示样款</div><h2>${p.name}</h2><div class="product-picture modal-product-picture" data-image="${p.asset}"></div><p>${p.desc}。该鞋款用于展示 HARSON 产品体系。</p><button class="primary" data-model="${p.route === '全 3D 打印' ? 'neo' : 'via'}">体验同类定制</button>`);
  }
  function renderMenu(c = '全部') {
    $('#menuCategories').innerHTML = categories.slice(1).map(x => `<button class="menu-item ${x === c ? 'active' : ''}" data-menu-category="${x}">${x}<span>›</span></button>`).join('');
    $('#menuTitle').textContent = c === '全部' ? '精选设计' : c;
    const list = c === '全部' ? featuredIds.map(id => products.find(p => p.id === id)) : products.filter(p => p.category === c);
    setHTML($('#menuProducts'), list.map(p => productHTML(p, true)).join('') + `<button class="menu-item" data-browse="${c}">浏览全部 <span>›</span></button>`);
  }
  function modal(html) {
    setHTML($('#modal'), html);
    show($('#modalOverlay'));
  }
  function modalTop(title, kicker = 'HARSON') {
    return `<button class="modal-close" data-close>×</button><div class="eyebrow">${kicker}</div><h2>${title}</h2>`;
  }
  function createDialog() {
    modal(modalTop('选择基础鞋款', '自由创作') + '<div class="create-model-grid">' + ['via', 'neo'].map(id => productHTML(products.find(p => p.id === id))).join('') + '</div><p class="hint">VIA 支持自由组合鞋面与鞋底；NEO 支持晶格、表面与鞋舌定制。</p>');
  }
  function setState(patch, rec = '', key = '') {
    history.push({ ...state });
    state = normalize({ ...state, ...patch });
    compare = false;
    recommendation = rec;
    recommendationKey = key;
    renderEditor();
  }
  function sizeLabel(s = state) {
    return s.fit === 'personal' ? '个人足型档案 · 演示' : s.sizeSys + ' ' + sizes[s.sizeSys][s.sizeIndex];
  }
  function price(s = state) {
    s = normalize(s);
    return (s.model === 'neo' ? 599 + lattices[s.lattice].extra + finishes[s.finish].extra + tongues[s.tongue].extra : 699 + soles[s.sole].extra + uppers[s.upper].extra) + (s.fit === 'personal' ? 99 : 0);
  }
  function lead(s = state) {
    s = normalize(s);
    return s.model === 'neo' ? (s.tongue === 'textile' ? '8–11 天' : '7–10 天') : soles[s.sole].lead;
  }
  function previewAsset(s) {
    s = normalize(s);
    if (s.model !== 'neo')
      return uppers[s.upper].sheet + '-' + soles[s.sole].index + '.webp';
    const f = finishes[s.finish].index;
    if (s.tongue === 'textile' && (s.tongueColor === 'red' || s.laceColor === 'red')) {
      const row = s.tongueColor === 'red' ? (s.laceColor === 'red' ? 2 : 1) : 0;
      return `neo-${s.lattice}-accent-${row * 3 + f}.webp`;
    }
    return `neo-${s.lattice}-${f + tongues[s.tongue].index}.webp`;
  }
  function configName(s) {
    s = normalize(s);
    return s.model === 'neo' ? lattices[s.lattice].name + ' × ' + finishes[s.finish].name + ' × ' + tongues[s.tongue].name + (s.tongue === 'textile' ? ' / ' + tongueColors[s.tongueColor].label + ' · ' + laceColors[s.laceColor].label : '') : uppers[s.upper].name + ' × ' + soles[s.sole].name;
  }
  function configLabel(s) {
    s = normalize(s);
    return s.model === 'neo' ? lattices[s.lattice].label + ' · ' + finishes[s.finish].label + ' · ' + tongues[s.tongue].label + (s.tongue === 'textile' ? '（' + tongueColors[s.tongueColor].label + ' / ' + laceColors[s.laceColor].label + '）' : '') : uppers[s.upper].label + ' × ' + soles[s.sole].label;
  }
  function performance(s) {
    s = normalize(s);
    const v = s.model === 'neo' ? lattices[s.lattice].metrics.map((v, i) => v + tongues[s.tongue].metrics[i]) : soles[s.sole].metrics.map((v, i) => v + uppers[s.upper].metrics[i]);
    return v.map(v => Math.max(1, Math.min(10, v)));
  }
  function stepsFor(s) {
    s = normalize(s);
    return s.model === 'neo' ? ['方案确认', '打印鞋体', s.tongue === 'textile' ? '后处理 · 织物鞋舌装配' : '后处理', '质量检验', '配送 / 到店自提', '制造完成'] : ['方案确认', '鞋底打印 · 鞋面备制', '整鞋组装', '质量检验', '配送 / 到店自提', '制造完成'];
  }
  function renderEditor() {
    const s = compare ? defaultFor(state.model) : state;
    document.body.classList.toggle('neo-mode', state.model === 'neo');
    $('#editorName').textContent = modelName(state);
    $('#editorDesc').textContent = state.model === 'neo' ? (state.tongue === 'integral' ? '一体 3D 打印' : '3D 打印主体 + 织物鞋舌') : '组合鞋';
    $('#configMode').textContent = state.model === 'neo' ? '打印主体定制' : '部件组合';
    $('#previewImg').style.backgroundImage = `${assetBackground(previewAsset(s))}`;
    $('#previewName').textContent = (compare ? '原款对比 · ' : '') + configName(s);
    const vals = performance(s);
    $('#liveRadar').innerHTML = radar(vals);
    $('#liveLabel').textContent = compare ? '原始配置' : configLabel(s);
    $('#metricHighlights').innerHTML = vals.map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v).slice(0, 2).map(({ i, v }) => `<span>${metricLabels[i]} <b>${v}/10</b></span>`).join('');
    $('#compareBtn').classList.toggle('selected', compare);
    $('#compareBtn').textContent = compare ? '返回当前' : '对比';
    $('#undoBtn').disabled = !history.length;
    $('#price').textContent = '¥ ' + price();
    $('#leadShort').textContent = lead();
    $('#leadText').textContent = '预计 ' + lead();
    $('#processFlow').innerHTML = stepsFor(state).slice(0, 5).map(x => `<span>${x}</span>`).join('<i></i>');
    $$('.tabs button').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === activeTab);
      b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false');
    });
    renderTab();
  }
  function group(title, sub, content) {
    return `<div class="group"><div class="group-heading"><div class="group-title">${title}</div><span>${sub || ''}</span></div>${content}</div>`;
  }
  function component(k, p, kind, selected, asset = p.asset) {
    return `<button class="component-card ${kind === 'finish' ? 'finish-card' : ''} ${kind === 'tongue' ? 'tongue-card' : ''} ${selected === k ? 'active' : ''}" data-${kind}="${k}" aria-pressed="${selected === k}" aria-label="${p.name} ${p.desc}"><div class="component-visual" data-image="${asset}"></div><span class="selection-mark">${selected === k ? '✓' : ''}</span><div class="component-details"><strong>${p.name.replace(' / ', ' ')}</strong><small>${p.label}</small><span class="component-extra">${p.extra ? '＋¥' + p.extra : '已包含'}</span></div></button>`;
  }
  function recommendPanel() {
    const options = state.model === 'neo' ? [['breath', '透气'], ['support', '支撑'], ['flexibility', '柔韧'], ['comfort', '柔软鞋舌']] : [['cushion', '缓震'], ['light', '轻盈'], ['grip', '抓地'], ['breath', '透气']];
    return `<div class="recommend-panel"><div class="recommend-head"><strong>按需求推荐</strong><span>会更新下方可选部件</span></div><div class="chiprow">${options.map(([k, label]) => `<button class="chip need-chip ${recommendationKey === k ? 'active' : ''}" data-need="${k}">${label}</button>`).join('')}</div>${recommendation ? `<p class="recommend-feedback" role="status">${recommendation} · 可撤销</p>` : ''}</div>`;
  }
  function colorOptions(title, field, options) {
    return `<div class="accessory-color-group"><h4>${title}</h4><div class="color-options">${Object.entries(options).map(([k, p]) => `<button class="color-choice ${state[field] === k ? 'active' : ''}" data-${field === 'tongueColor' ? 'tongue-color' : 'lace-color'}="${k}" aria-pressed="${state[field] === k}"><i data-color="${p.color || finishes[state.finish].color}"></i>${p.label}</button>`).join('')}</div></div>`;
  }
  function renderTab() {
    let html = '';
    if (activeTab === 'design') {
      html += recommendPanel();
      if (state.model === 'neo') {
        html += group('晶格结构', lattices[state.lattice].label, `<div class="component-grid cols3">${Object.entries(lattices).map(([k, p]) => component(k, p, 'lattice', state.lattice, previewAsset({ ...state, lattice: k }))).join('')}</div>`);
        html += group('表面质感', finishes[state.finish].label, `<div class="component-grid cols3">${Object.entries(finishes).map(([k, p]) => component(k, p, 'finish', state.finish, 'texture-' + k + '.webp')).join('')}</div><p class="micro-note">聚合物外观模拟；表面质感暂不改变性能评分。</p>`);
        html += group('选择鞋舌', tongues[state.tongue].label, `<div class="component-grid cols2">${Object.entries(tongues).map(([k, p]) => component(k, p, 'tongue', state.tongue, previewAsset({ ...state, tongue: k }))).join('')}</div>`);
        if (state.tongue === 'textile')
          html += `<div class="accessory-colors">${colorOptions('鞋舌配色', 'tongueColor', tongueColors)}${colorOptions('鞋带配色', 'laceColor', laceColors)}</div><p class="micro-note">颜色独立选择，不改变性能评分。</p>`;
        else
          html += '<p class="micro-note">一体打印鞋舌与鞋体同色；选择织物鞋舌可搭配独立鞋舌及鞋带颜色。</p>';
      }
      else {
        html += group('选择鞋面', uppers[state.upper].label, `<div class="component-grid">${Object.entries(uppers).map(([k, p]) => component(k, p, 'upper', state.upper)).join('')}</div>`);
        html += group('选择 3D 打印鞋底', soles[state.sole].label, `<div class="component-grid">${Object.entries(soles).map(([k, p]) => component(k, p, 'sole', state.sole)).join('')}</div>`);
      }
      html += '<p class="hint compact-hint"><span class="status-dot"></span> 仅显示当前兼容设计 · 所有组合、性能及价格均为演示</p>';
    }
    else {
      html += group('选择适配方式', '', `<div class="options two"><button class="option ${state.fit === 'standard' ? 'active' : ''}" data-fit="standard"><span><strong>标准尺码</strong><small>常规尺码体系</small></span></button><button class="option ${state.fit === 'personal' ? 'active' : ''}" data-fit="personal"><span><strong>个人适配</strong><small>关联足型档案</small></span></button></div>`);
      if (state.fit === 'standard')
        html += group('尺码', sizeLabel(), `<div class="chiprow size-system-row">${Object.keys(sizes).map(k => `<button data-size-system="${k}" class="chip ${state.sizeSys === k ? 'active' : ''}">${k}</button>`).join('')}</div><div class="chiprow">${sizes[state.sizeSys].map((n, i) => `<button data-size-index="${i}" class="chip ${state.sizeIndex === i ? 'active' : ''}">${n}</button>`).join('')}</div><p class="hint">尺码换算为原型演示值，实际换算以鞋款尺寸表为准。</p>`);
      else
        html += '<div class="fit-card"><h3>已关联足型档案 · DEMO</h3><p>左右足扫描样例<br>个人适配记录已就绪</p></div><button class="ghost" id="scanBtn">模拟重新扫描</button><p class="hint">依据标准鞋型提供个人适配服务；几何生成与实测验证尚未接入。</p>';
    }
    setHTML($('#tabContent'), html);
  }
  function radar(vals) {
    const labels = metricLabels, cx = 145, cy = 91, r = 65;
    const pt = (i, d) => [cx + Math.cos(-Math.PI / 2 + i * Math.PI * 2 / 6) * r * d, cy + Math.sin(-Math.PI / 2 + i * Math.PI * 2 / 6) * r * d], poly = pts => pts.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ');
    let s = '<svg class="radar" viewBox="0 0 290 184" role="img" aria-label="模拟性能雷达图：' + labels.map((v, i) => v + vals[i]).join('、') + '"><defs><linearGradient id="radarFill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#c8ff00" stop-opacity=".46"/><stop offset="100%" stop-color="#92bd00" stop-opacity=".12"/></linearGradient></defs>';
    [.25, .5, .75, 1].forEach(t => s += `<polygon points="${poly(labels.map((_, i) => pt(i, t)))}" fill="none" stroke="#64666c" stroke-opacity=".58" stroke-width="1"/>`);
    labels.forEach((v, i) => {
      let [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.24);
      s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#55575d" stroke-opacity=".75"/><text x="${lx}" y="${ly + 4}" text-anchor="middle">${v}</text>`;
    });
    s += `<polygon points="${poly(vals.map((v, i) => pt(i, v / 10)))}" fill="url(#radarFill)" stroke="#c8ff00" stroke-width="2"/>` + vals.map((v, i) => {
      let [x, y] = pt(i, v / 10);
      return `<circle cx="${x}" cy="${y}" r="2.6" fill="#dcff59"/>`;
    }).join('');
    return s + '</svg>';
  }
  function applyNeed(need) {
    const perModel = state.model === 'neo' ? {
      breath: [{ lattice: 'web' }, '有机晶格 WEB'], support: [{ lattice: 'cell' }, '六边形晶格 CELL'], flexibility: [{ lattice: 'flow' }, '流线晶格 FLOW'], comfort: [{ tongue: 'textile' }, '织物鞋舌 TEXTILE']
    } : {
      cushion: [{ sole: 'flex' }, '运动缓震底 FLEX'],
      light: [{ sole: 'terrace' }, '德训平底 TERRACE'],
      grip: [{ sole: 'trail' }, '户外齿底 TRAIL'],
      breath: [{ upper: 'knit' }, '针织运动鞋面 KNIT'],
      west: [{ sole: 'west' }, '西部靴底 WEST']
    };
    if (!perModel[need])
      return false;
    const [patch, label] = perModel[need];
    activeTab = 'design';
    setState(patch, '已推荐：' + label, need);
    toast('已应用 ' + label);
    return true;
  }
  function saveConfig() {
    records.unshift({ id: 'HS-' + crypto.randomUUID(), config: { ...state }, date: new Date().toLocaleDateString('zh-CN') });
    const persisted = write();
    toast(persisted ? '方案已保存至我的鞋履' : '方案已保存至当前演示会话');
  }
  function configLines(s) {
    s = normalize(s);
    const parts = s.model === 'neo' ? [['晶格结构', lattices[s.lattice].name], ['表面质感', finishes[s.finish].label], ['鞋舌', tongues[s.tongue].label]] : [['鞋面', uppers[s.upper].name], ['鞋底', soles[s.sole].name]];
    if (s.model === 'neo' && s.tongue === 'textile')
      parts.push(['鞋舌配色', tongueColors[s.tongueColor].label], ['鞋带配色', laceColors[s.laceColor].label]);
    return '<div class="modal-list">' + [['基础鞋款', modelName(s)], ...parts, ['足型适配', sizeLabel(s)], ['预估交付', lead(s)], ['演示价格', '¥ ' + price(s)]].map(([label, val]) => `<div class="summary-line"><span>${label}</span><b>${val}</b></div>`).join('') + '</div>';
  }
  function confirmOrder() {
    modal(modalTop('确认你的设计', '即时智造') + '<p>请确认制造方案。此原型不产生实际支付或生产订单。</p>' + configLines(state) + '<div class="group"><div class="group-heading">收货方式</div><div class="chiprow"><button class="chip active" data-delivery="配送">配送到家</button><button class="chip" data-delivery="自提">到店自提</button></div></div><div class="row"><button class="ghost" data-close>返回编辑</button><button class="primary grow" id="confirmOrder">模拟下单</button></div>');
    delivery = '配送';
  }
  function orderNow() {
    const o = { id: 'HS-' + crypto.randomUUID(), config: { ...state }, stage: 1, delivery: delivery || '配送' };
    orders.unshift(o);
    write();
    showTracking(o.id);
  }
  function showTracking(id) {
    const order = orders.find(o => o.id === id);
    if (!order)
      return;
    const steps = stepsFor(order.config);
    modal(modalTop('正在为你制造', '即时智造 · 演示订单') + `<p>${order.id} · ${modelName(order.config)} · ${order.delivery} · 预计 ${lead(order.config)}</p><div class="timeline">${steps.map((s, i) => `<div class="step ${i < order.stage ? 'done' : i === order.stage ? 'now' : ''}">${s}<small>${i < order.stage ? '已完成' : i === order.stage ? '当前阶段 · 模拟' : '待开始'}</small></div>`).join('')}</div><p>进度为模拟展示，不对应实际打印设备或真实订单。</p><div class="row"><button class="ghost" data-close>完成</button><button class="primary grow" data-progress="${order.id}" ${order.stage >= steps.length - 1 ? 'disabled' : ''}>模拟下一步</button></div>`);
  }
  function profile() {
    modal(modalTop('我的鞋履', 'ACCOUNT DEMO') + '<div class="fit-card"><h3>我的数字足型档案</h3><p>样例档案已保存</p></div>' + group('保存方案', records.length + ' 个', records.length ? records.map(r => `<button class="menu-item" data-saved="${r.id}">${modelName(r.config)} · ${configLabel(r.config)}<span>›</span></button>`).join('') : '<p class="hint">尚未保存方案。</p>') + group('制造订单', orders.length + ' 个', orders.length ? orders.map(o => `<button class="menu-item" data-order="${o.id}">${modelName(o.config)} · ${stepsFor(o.config)[o.stage]}<span>›</span></button>`).join('') : '<p class="hint">暂无模拟订单。</p>'));
  }
  function updateSuggestions() {
    if (!$('#suggestions'))
      return;
    $('#suggestions').innerHTML = (inEditor ? (state.model === 'neo' ? ['换成蜂窝晶格', '模拟水泥质感', '使用织物鞋舌', '恢复原款'] : ['换成运动鞋面', '搭配西部靴底', '更适合户外步行', '恢复原款']) : ['找适合通勤的鞋', '查看运动鞋', '开始创作']).map(t => `<button class="suggestion" data-prompt="${t}">${t}</button>`).join('');
  }
  function message(t, who) {
    const d = document.createElement('div');
    d.className = 'chat-msg ' + (who || '');
    d.textContent = t;
    $('#chatBody').append(d);
    $('#chatBody').scrollTop = $('#chatBody').scrollHeight;
  }
  function ask(t) {
    t = t.trim();
    if (!t)
      return;
    message(t, 'user');
    let answer = '';
    if (inEditor) {
      if (/恢复|原款|重置/.test(t)) {
        setState(defaultFor(state.model));
        answer = '已恢复 ' + modelName(state) + ' 原款设计。';
      }
      else if (state.model === 'neo') {
        let patch = null;
        if (/红.*鞋舌|鞋舌.*红|红.*鞋带|鞋带.*红/.test(t)) {
          patch = { tongue: 'textile' };
          if (/鞋舌/.test(t))
            patch.tongueColor = 'red';
          if (/鞋带/.test(t))
            patch.laceColor = 'red';
        }
        else if (/织物|布鞋舌/.test(t))
          patch = { tongue: 'textile' };
        else if (/打印鞋舌|一体鞋舌/.test(t))
          patch = { tongue: 'integral' };
        else if (/水泥|粗糙|矿岩/.test(t))
          patch = { finish: 'stone' };
        else if (/哑光|消光/.test(t))
          patch = { finish: 'matte' };
        else if (/钛黑|缎光/.test(t))
          patch = { finish: 'satin' };
        else if (/蜂窝|六边形/.test(t))
          patch = { lattice: 'cell' };
        else if (/流线|柔韧/.test(t))
          patch = { lattice: 'flow' };
        else if (/有机|透气/.test(t))
          patch = { lattice: 'web' };
        if (patch) {
          activeTab = 'design';
          setState(patch);
          answer = '已更新当前设计：' + configLabel(state) + '。';
        }
        else
          answer = '可以选择晶格结构、表面质感或鞋舌；例如“使用织物鞋舌”。';
      }
      else if (/运动鞋面|针织|网面|透气/.test(t)) {
        setState({ upper: 'knit' });
        answer = '已换为 KNIT 01 运动鞋面。';
      }
      else if (/德比|正装鞋面|棕皮/.test(t)) {
        setState({ upper: 'derby' });
        answer = '已换为 LACE 01 德比鞋面。';
      }
      else if (/乐福鞋面|黑皮/.test(t)) {
        setState({ upper: 'black' });
        answer = '已换为 APRON 01 乐福鞋面。';
      }
      else {
        let need = /西部|牛仔靴|古巴跟/.test(t) ? 'west' : /户外|防滑|抓地|徒步/.test(t) ? 'grip' : /轻|德训|薄/.test(t) ? 'light' : /缓震/.test(t) ? 'cushion' : null;
        answer = need && applyNeed(need) ? '已应用 ' + soles[state.sole].name + '。已更新预览与实时性能。' : '可以指定鞋面或鞋底；例如“搭配西部靴底”。';
      }
    }
    else if (/创作|定制/.test(t)) {
      createDialog();
      answer = '已打开自由创作入口。';
    }
    else {
      let c = /运动|跑步/.test(t) ? '运动鞋' : /靴/.test(t) ? '靴子' : /拖鞋/.test(t) ? '拖鞋' : /商务|正装/.test(t) ? '正装鞋' : '休闲鞋';
      chooseCategory(c);
      answer = '已为你筛选 ' + c + '。';
    }
    message(answer + '（模拟推荐）');
    $('#chatText').value = '';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b)
      return;
    const d = b.dataset, id = b.id;
    if (d.model) {
      showEditor({ model: d.model });
      return;
    }
    if (d.id) {
      selectProduct(d.id);
      return;
    }
    if (d.category) {
      chooseCategory(d.category, false);
      return;
    }
    if (d.menuCategory) {
      renderMenu(d.menuCategory);
      return;
    }
    if (d.browse) {
      hide($('#menuOverlay'));
      showShop();
      chooseCategory(d.browse);
      return;
    }
    if (d.tab) {
      activeTab = d.tab;
      renderEditor();
      return;
    }
    for (const field of ['upper', 'sole', 'lattice', 'finish', 'tongue', 'tongueColor', 'laceColor'])
      if (d[field]) {
        setState({ [field]: d[field] });
        return;
      }
    if (d.need) {
      applyNeed(d.need);
      return;
    }
    if (d.fit) {
      setState({ fit: d.fit });
      return;
    }
    if (d.sizeSystem) {
      setState({ sizeSys: d.sizeSystem });
      return;
    }
    if (d.sizeIndex !== undefined) {
      setState({ sizeIndex: Number(d.sizeIndex) });
      return;
    }
    if (d.close !== undefined) {
      hide($('#modalOverlay'));
      return;
    }
    if (d.delivery) {
      delivery = d.delivery;
      $$('[data-delivery]').forEach(x => x.classList.toggle('active', x === b));
      return;
    }
    if (d.saved) {
      let r = records.find(x => x.id === d.saved);
      if (r)
        showEditor(r.config);
      return;
    }
    if (d.order) {
      showTracking(d.order);
      return;
    }
    if (d.progress) {
      let o = orders.find(x => x.id === d.progress);
      o.stage = Math.min(o.stage + 1, stepsFor(o.config).length - 1);
      write();
      showTracking(o.id);
      return;
    }
    if (d.prompt) {
      ask(d.prompt);
      return;
    }
    switch (id) {
      case 'home':
      case 'explore':
        showShop(true);
        chooseCategory('全部', false);
        break;
      case 'back':
        showShop(true);
        break;
      case 'create':
      case 'menuCreate':
        hide($('#menuOverlay'));
        createDialog();
        break;
      case 'menuToggle':
        renderMenu();
        show($('#menuOverlay'));
        break;
      case 'menuClose':
        hide($('#menuOverlay'));
        break;
      case 'menuAll':
        hide($('#menuOverlay'));
        showShop();
        chooseCategory('全部');
        break;
      case 'clearSearch':
        search = '';
        $('#searchInput').value = '';
        renderCatalog();
        break;
      case 'profileToggle':
        profile();
        break;
      case 'undoBtn':
        if (history.length) {
          state = history.pop();
          recommendation = '';
          recommendationKey = '';
          compare = false;
          renderEditor();
        }
        break;
      case 'resetBtn':
        setState(defaultFor(state.model));
        break;
      case 'compareBtn':
        compare = !compare;
        renderEditor();
        break;
      case 'viewMode':
        toast('此原型使用真实感概念渲染；3D 模型待接入');
        break;
      case 'saveBtn':
        saveConfig();
        break;
      case 'orderBtn':
        confirmOrder();
        break;
      case 'confirmOrder':
        orderNow();
        break;
      case 'scanBtn':
        toast('已模拟足型扫描，并更新样例档案');
        break;
      case 'chatToggle':
        $('#chat').classList.toggle('hidden');
        if (!$('#chat').classList.contains('hidden'))
          $('#chatText').focus();
        break;
      case 'chatClose':
        hide($('#chat'));
        break;
    }
  });
  $('#searchInput').addEventListener('input', e => {
    search = e.target.value.trim();
    if (inEditor)
      showShop();
    if (search)
      category = '全部';
    renderCatalog();
    if (search)
      $('#collection').scrollIntoView({ behavior: 'smooth' });
  });
  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    ask($('#chatText').value);
  });
  $('#modalOverlay').addEventListener('click', e => {
    if (e.target === $('#modalOverlay'))
      hide($('#modalOverlay'));
  });
  $('#menuOverlay').addEventListener('click', e => {
    if (e.target === $('#menuOverlay'))
      hide($('#menuOverlay'));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      hide($('#modalOverlay'));
      hide($('#menuOverlay'));
      hide($('#chat'));
    }
  });
  async function initialize() {
    if (!await verifyCurrentUser())
      return;
    renderCatalog();
    renderMenu();
    updateSuggestions();
  }
  initialize();
  window.addEventListener('pageshow', event => {
    if (event.persisted)
      verifyCurrentUser();
  });
})();
