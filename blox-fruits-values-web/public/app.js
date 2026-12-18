let allFruits = [];
let activeView = 'calculator';
let activeFilter = 'All';
let searchQuery = '';
let sortMode = 'value-desc';

const offerSlots = [];
const wantSlots = [];

let modalTargetSide = 'offer';
let modalCategory = 'Physical';
let modalSearch = '';

const FALLBACK_EMOJI = {
  dragon: '🐉',
  control: '🎛️',
  kitsune: '🦊',
  magnet: '🧲',
  yeti: '❄️',
  leopard: '🐯',
  spirit: '👻',
  gas: '💨',
  venom: '🧪',
  shadow: '🌑',
  dough: '🍩',
  trex: '🦖',
  mammoth: '🦣',
  gravity: '🪐',
  Permanent: '💎',
  Gamepass: '🎟️',
};

function fmtShort(num) {
  if (!num && num !== 0) return '0';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return num.toLocaleString('en-US');
}

function parseDemandNum(demand) {
  const m = String(demand || '').match(/(\d+)/);
  return m ? Number(m[1]) : 5;
}

function getFruitVisual(fruit, size = 40) {
  if (fruit?.iconUrl) {
    return `<img src="${fruit.iconUrl}" alt="${fruit.name}" width="${size}" height="${size}" loading="lazy" />`;
  }
  const fallback = FALLBACK_EMOJI[fruit?.id] || FALLBACK_EMOJI[fruit?.category] || '🍇';
  return `<span class="slot-emoji">${fallback}</span>`;
}

function findFruitByName(name) {
  const q = (name || '').trim().toLowerCase();
  return (
    allFruits.find((f) => f.id.toLowerCase() === q) ||
    allFruits.find((f) => f.name.toLowerCase() === q) ||
    allFruits.find((f) => (f.aliases || []).some((a) => a.toLowerCase() === q)) ||
    null
  );
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2000);
}

function switchView(viewName) {
  activeView = viewName;
  document.querySelectorAll('.nav-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });
}

/* ==================== CALCULATOR & PICKER MODAL ==================== */
function renderSlots() {
  const renderSide = (containerId, countId, list, sideName) => {
    const el = document.getElementById(containerId);
    document.getElementById(countId).textContent = `${list.length} / 4`;
    const html = [];
    for (let i = 0; i < 4; i++) {
      const f = list[i];
      if (f) {
        html.push(`
          <div class="slot-box filled" data-side="${sideName}" data-idx="${i}" title="Click to remove">
            <span class="slot-remove">✕</span>
            ${getFruitVisual(f, 40)}
            <strong>${f.name}</strong>
            <small>${fmtShort(f.value)}</small>
          </div>
        `);
      } else {
        html.push(`
          <div class="slot-box empty" data-side="${sideName}">
            <span class="slot-plus">+</span>
            <span>Add Item</span>
          </div>
        `);
      }
    }
    el.innerHTML = html.join('');

    el.querySelectorAll('.slot-box.filled').forEach((node) => {
      node.addEventListener('click', () => {
        list.splice(Number(node.dataset.idx), 1);
        renderSlots();
      });
    });

    el.querySelectorAll('.slot-box.empty').forEach((node) => {
      node.addEventListener('click', () => openPickerModal(sideName));
    });
  };

  renderSide('offer-slots', 'offer-count', offerSlots, 'offer');
  renderSide('want-slots', 'want-count', wantSlots, 'want');
  updateVerdict();
}

function updateVerdict() {
  const offerVal = offerSlots.reduce((s, f) => s + (f.value || 0), 0);
  const wantVal = wantSlots.reduce((s, f) => s + (f.value || 0), 0);
  const offerBeli = offerSlots.reduce((s, f) => s + (f.beli || 0), 0);
  const wantBeli = wantSlots.reduce((s, f) => s + (f.beli || 0), 0);

  document.getElementById('offer-total').textContent = fmtShort(offerVal);
  document.getElementById('want-total').textContent = fmtShort(wantVal);
  document.getElementById('offer-beli').textContent = `$${offerBeli.toLocaleString('en-US')} Beli`;
  document.getElementById('want-beli').textContent = `$${wantBeli.toLocaleString('en-US')} Beli`;

  const badge = document.getElementById('verdict-badge');
  const diffEl = document.getElementById('verdict-diff');
  const beliEl = document.getElementById('beli-check');
  const meterEl = document.getElementById('meter-fill');

  if (!offerSlots.length || !wantSlots.length) {
    badge.textContent = 'ADD ITEMS TO COMPARE';
    badge.className = 'verdict-badge';
    diffEl.textContent = 'Difference: 0';
    beliEl.textContent = '40% Check: Ready';
    meterEl.style.width = '50%';
    return;
  }

  const diff = wantVal - offerVal;
  const ratio = diff / Math.max(offerVal, 1);
  const sign = diff >= 0 ? '+' : '-';
  diffEl.textContent = `Difference: ${sign}${fmtShort(Math.abs(diff))}`;

  const totalBoth = Math.max(offerVal + wantVal, 1);
  const meterPct = Math.max(8, Math.min(92, Math.round((wantVal / totalBoth) * 100)));
  meterEl.style.width = `${meterPct}%`;

  if (ratio >= 0.15) {
    badge.textContent = 'WIN (W) 🔥';
    badge.className = 'verdict-badge verdict-win';
  } else if (ratio >= 0.05) {
    badge.textContent = 'SLIGHT WIN ✅';
    badge.className = 'verdict-badge verdict-win';
  } else if (ratio <= -0.15) {
    badge.textContent = 'LOSE (L) 💀';
    badge.className = 'verdict-badge verdict-lose';
  } else if (ratio <= -0.05) {
    badge.textContent = 'SLIGHT LOSE ⚠️';
    badge.className = 'verdict-badge verdict-fair';
  } else {
    badge.textContent = 'FAIR (F) ⚖️';
    badge.className = 'verdict-badge verdict-fair';
  }

  const hasRobux = [...offerSlots, ...wantSlots].some(
    (f) => f.category === 'Permanent' || f.category === 'Gamepass'
  );
  if (hasRobux) {
    beliEl.textContent = '✅ In-Game Valid (Perm/Gamepass bypasses 40% cap)';
  } else if (offerBeli > 0 && wantBeli > 0) {
    const hi = Math.max(offerBeli, wantBeli);
    const lo = Math.min(offerBeli, wantBeli);
    const pct = Math.round(((hi - lo) / hi) * 100);
    beliEl.textContent =
      pct <= 40 ? `✅ In-Game Allowed (${pct}% ≤ 40%)` : `❌ Blocked In-Game (${pct}% > 40%)`;
  } else {
    beliEl.textContent = '40% Check: Ready';
  }
}

function addFruitToSide(fruit, side) {
  const list = side === 'offer' ? offerSlots : wantSlots;
  if (list.length >= 4) {
    showToast(`${side === 'offer' ? 'Your Offer' : 'Their Offer'} already has 4 items!`);
    return;
  }
  list.push(fruit);
  renderSlots();
  showToast(`Added ${fruit.name} to ${side === 'offer' ? 'Your Offer' : 'Their Offer'}`);
}

function openPickerModal(side) {
  modalTargetSide = side;
  document.getElementById('modal-title').textContent =
    side === 'offer' ? 'Add Item to Your Offer' : 'Add Item to Their Offer';
  document.getElementById('modal-search').value = '';
  modalSearch = '';
  renderModalGrid();
  document.getElementById('picker-modal').classList.remove('hidden');
  document.getElementById('modal-search').focus();
}

function closePickerModal() {
  document.getElementById('picker-modal').classList.add('hidden');
}

function renderModalGrid() {
  const grid = document.getElementById('modal-grid');
  const q = modalSearch.trim().toLowerCase();

  const items = allFruits
    .filter((f) => {
      if (modalCategory !== 'All' && f.category !== modalCategory) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        (f.aliases || []).some((a) => a.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => b.value - a.value);

  grid.innerHTML = items
    .map(
      (f) => `
      <button class="modal-item" data-id="${f.id}" type="button">
        ${getFruitVisual(f, 36)}
        <strong>${f.name}</strong>
        <small>${fmtShort(f.value)}</small>
      </button>
    `
    )
    .join('');

  grid.querySelectorAll('.modal-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fruit = allFruits.find((x) => x.id === btn.dataset.id);
      if (fruit) {
        addFruitToSide(fruit, modalTargetSide);
        closePickerModal();
      }
    });
  });
}

/* ==================== VALUE CARDS ==================== */
function renderFruitCardHtml(f) {
  const priceLabel = f.beli ? 'Beli Price' : 'Robux Cost';
  const priceVal = f.beli
    ? `$${f.beli.toLocaleString('en-US')}`
    : `${(f.robux || 0).toLocaleString('en-US')} R$`;
  const demandScore = parseDemandNum(f.demand);
  const trendColor =
    f.trend === 'Overpaid' ? 'var(--green)' : f.trend === 'Underpaid' ? 'var(--red)' : 'var(--cyan)';

  return `
    <article class="fruit-card">
      <div class="fruit-card-top">
        <div class="fruit-icon-box">${getFruitVisual(f, 38)}</div>
        <div class="fruit-title">
          <h4>${f.name}</h4>
          <span class="rarity-tag rarity-${f.rarity}">${f.rarity}${f.fruitType ? ` • ${f.fruitType}` : ''}</span>
        </div>
      </div>
      <div class="fruit-metrics">
        <div><span>Value</span><strong style="color:var(--cyan)">${fmtShort(f.value)}</strong></div>
        <div><span>Trend</span><strong style="color:${trendColor}">${f.trend || 'Stable'}</strong></div>
        <div><span>${priceLabel}</span><strong>${priceVal}</strong></div>
        <div>
          <span>Demand (${f.demand || '5/10'})</span>
          <div class="demand-bar"><div class="demand-fill" style="width:${demandScore * 10}%"></div></div>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn btn-offer" data-id="${f.id}" data-side="offer" type="button">+ Offer</button>
        <button class="btn btn-want" data-id="${f.id}" data-side="want" type="button">+ Want</button>
      </div>
    </article>
  `;
}

function attachCardButtons(container) {
  container.querySelectorAll('.card-actions .btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fruit = allFruits.find((x) => x.id === btn.dataset.id);
      if (fruit) addFruitToSide(fruit, btn.dataset.side);
    });
  });
}

function renderQuickCards() {
  const quickIds = ['dragon_west', 'dragon', 'kitsune', 'magnet', 'control', 'leopard', 'yeti', 'gas', 'dough', 'portal', 'buddha', 'perm_dragon'];
  const list = quickIds.map((id) => allFruits.find((f) => f.id === id)).filter(Boolean);
  const el = document.getElementById('quick-cards-grid');
  el.innerHTML = list.map(renderFruitCardHtml).join('');
  attachCardButtons(el);
}

function renderValueList() {
  const grid = document.getElementById('cards-grid');
  const q = searchQuery.trim().toLowerCase();

  const list = allFruits.filter((f) => {
    if (activeFilter !== 'All' && f.rarity !== activeFilter) return false;
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.id.toLowerCase().includes(q) ||
      (f.aliases || []).some((a) => a.toLowerCase().includes(q))
    );
  });

  if (sortMode === 'value-desc') list.sort((a, b) => b.value - a.value);
  else if (sortMode === 'value-asc') list.sort((a, b) => a.value - b.value);
  else if (sortMode === 'demand-desc') list.sort((a, b) => parseDemandNum(b.demand) - parseDemandNum(a.demand));
  else list.sort((a, b) => a.name.localeCompare(b.name));

  if (!list.length) {
    grid.innerHTML = '<div class="empty-note">No fruits match your search.</div>';
    return;
  }

  grid.innerHTML = list.map(renderFruitCardHtml).join('');
  attachCardButtons(grid);
}

/* ==================== STOCK, LISTINGS, LEADERBOARD ==================== */
function getTimeLeftLabel(hours) {
  const intervalMs = hours * 3600 * 1000;
  const next = Math.ceil(Date.now() / intervalMs) * intervalMs;
  const mins = Math.max(0, Math.floor((next - Date.now()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `Next change in ${h}h ${m}m` : `Next change in ${m}m`;
}

async function loadStock() {
  document.getElementById('normal-timer').textContent = getTimeLeftLabel(4);
  document.getElementById('mirage-timer').textContent = getTimeLeftLabel(2);

  let stock = { normal: [], mirage: [], updatedAt: null, updatedBy: null };
  try {
    const res = await fetch('/api/stock');
    if (res.ok) stock = await res.json();
  } catch {}

  const renderStockList = (id, names) => {
    const el = document.getElementById(id);
    if (!names || !names.length) {
      el.innerHTML = '<div class="empty-note">Waiting for next stock update...</div>';
      return;
    }
    el.innerHTML = names
      .map((name) => {
        const fruit = findFruitByName(name);
        if (!fruit) return `<div class="stock-row"><div class="stock-left">${name}</div></div>`;
        return `
          <div class="stock-row">
            <div class="stock-left">${getFruitVisual(fruit, 26)}<span>${fruit.name}</span></div>
            <span class="stock-price">$${(fruit.beli || 0).toLocaleString('en-US')}</span>
          </div>
        `;
      })
      .join('');
  };

  renderStockList('normal-stock-list', stock.normal);
  renderStockList('mirage-stock-list', stock.mirage);

  if (stock.updatedAt) {
    const t = new Date(stock.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('stock-updated').textContent = `Last updated at ${t} by ${stock.updatedBy || 'Bot'}`;
  }
}

async function loadListings() {
  const el = document.getElementById('listings-grid');
  try {
    const res = await fetch('/api/trades');
    if (!res.ok) throw new Error();
    const { trades } = await res.json();
    if (!trades || !trades.length) {
      el.innerHTML = '<div class="empty-note">No Discord trade listings yet — post one in Discord with <code>/trade post</code>!</div>';
      return;
    }
    el.innerHTML = trades
      .map((t) => {
        const date = t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '';
        return `
          <article class="listing-card">
            <div class="listing-head">
              <span>Trade #${t.id}</span>
              <span class="listing-status ${t.status === 'completed' ? 'status-completed' : 'status-open'}">${t.status.toUpperCase()}</span>
            </div>
            <div class="listing-sides">
              <div><small>OFFERING</small><strong>${(t.offering || []).join(', ')}</strong></div>
              <div><small>LOOKING FOR</small><strong>${(t.wanting || []).join(', ')}</strong></div>
            </div>
            <div class="listing-head"><span>Posted ${date}</span></div>
          </article>
        `;
      })
      .join('');
  } catch {
    el.innerHTML = '<div class="empty-note">Live listings connect when running with <code>npm start</code>.</div>';
  }
}

async function loadLeaderboard() {
  const el = document.getElementById('lb-list');
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) throw new Error();
    const { leaderboard } = await res.json();
    if (!leaderboard || !leaderboard.length) {
      el.innerHTML = '<div class="empty-note">No XP data yet.</div>';
      return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    el.innerHTML = leaderboard
      .map(
        (u, idx) => `
        <div class="lb-row">
          <div style="display:flex;align-items:center;gap:12px;">
            <span class="lb-rank">${medals[idx] || `#${idx + 1}`}</span>
            <strong>Pirate ${u.userId.slice(-4)}</strong>
          </div>
          <div style="color:var(--muted);font-size:0.86rem;">
            Lvl <strong style="color:var(--cyan)">${u.level}</strong> • ${u.xp.toLocaleString('en-US')} XP • ✅ ${u.vouches} vouches • 🍎 ${u.inventoryCount} rolled
          </div>
        </div>
      `
      )
      .join('');
  } catch {
    el.innerHTML = '<div class="empty-note">Leaderboard connects when running with <code>npm start</code>.</div>';
  }
}

/* ==================== INIT ==================== */
async function init() {
  try {
    const res = await fetch('/api/fruits');
    if (res.ok) {
      const data = await res.json();
      allFruits = data.fruits || [];
    }
  } catch {}

  if (!allFruits.length) {
    const staticRes = await fetch('data/fruits.json');
    allFruits = await staticRes.json();
  }

  document.getElementById('total-count-label').textContent = allFruits.length;

  renderSlots();
  renderQuickCards();
  renderValueList();
  loadStock();
  loadListings();
  loadLeaderboard();

  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });
  document.getElementById('brand-home').addEventListener('click', () => switchView('calculator'));
  document.getElementById('btn-goto-values').addEventListener('click', () => switchView('values'));

  document.getElementById('btn-swap-sides').addEventListener('click', () => {
    const tmp = [...offerSlots];
    offerSlots.length = 0;
    offerSlots.push(...wantSlots);
    wantSlots.length = 0;
    wantSlots.push(...tmp);
    renderSlots();
  });

  document.getElementById('btn-clear-calc').addEventListener('click', () => {
    offerSlots.length = 0;
    wantSlots.length = 0;
    renderSlots();
  });

  document.getElementById('btn-copy-calc').addEventListener('click', async () => {
    if (!offerSlots.length || !wantSlots.length) {
      showToast('Add items to both sides first!');
      return;
    }
    const cmd = `-calc ${offerSlots.map((f) => f.name).join(', ')} | ${wantSlots.map((f) => f.name).join(', ')}`;
    await navigator.clipboard.writeText(cmd).catch(() => {});
    showToast('Copied Discord -calc command!');
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderValueList();
  });

  document.getElementById('sort-select').addEventListener('change', (e) => {
    sortMode = e.target.value;
    renderValueList();
  });

  document.querySelectorAll('#filter-pills .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#filter-pills .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.dataset.filter;
      renderValueList();
    });
  });

  // Modal listeners
  document.getElementById('modal-close').addEventListener('click', closePickerModal);
  document.getElementById('picker-modal').addEventListener('click', (e) => {
    if (e.target.id === 'picker-modal') closePickerModal();
  });
  document.getElementById('modal-search').addEventListener('input', (e) => {
    modalSearch = e.target.value;
    renderModalGrid();
  });
  document.querySelectorAll('#modal-type-tabs .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#modal-type-tabs .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      modalCategory = pill.dataset.cat;
      renderModalGrid();
    });
  });

  document.getElementById('btn-refresh-stock').addEventListener('click', loadStock);
  document.getElementById('btn-refresh-listings').addEventListener('click', loadListings);
  document.getElementById('btn-refresh-lb').addEventListener('click', loadLeaderboard);
}

init();
