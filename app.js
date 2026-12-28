/* ==========================================================================
   闪闪星星屋 - Core Application Logic
   Pure vanilla JS · Zero backend · LocalStorage persistence · PWA Offline
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'star_house_state_v1';
  const SCHEMA_VERSION = 1;

  const CATEGORIES = [
    { id: 'all', name: '全部', icon: '🌈' },
    { id: 'study', name: '学习阅读', icon: '📚' },
    { id: 'habit', name: '生活习惯', icon: '🪥' },
    { id: 'chores', name: '劳动帮忙', icon: '🧹' },
    { id: 'sport', name: '运动健康', icon: '⚽' },
    { id: 'kindness', name: '品格礼貌', icon: '💖' }
  ];

  const AVATAR_OPTIONS = [
    '🐻', '🐰', '🐼', '🦊', '🐱', '🐶', '🦄', '🦁',
    '🐨', '🐯', '🐸', '🐧', '🦖', '🦋', '🌟', '🚀'
  ];

  const TASK_EMOJI_OPTIONS = [
    '📖', '✏️', '🎨', '🎹', '🧠', '🪥', '🛌', '🥣',
    '🧸', '🧹', '🪴', '🍽️', '👕', '⚽', '🏃', '💧',
    '😴', '🤝', '💖', '😊', '🙏', '⭐', '🏆', '🎵'
  ];

  const REWARD_EMOJI_OPTIONS = [
    '📺', '🍦', '🎡', '📚', '🎁', '🍕', '🎨', '🎮',
    '🧸', '🚲', '🍿', '🎟️', '🌙', '🛝', '🧁', '🏖️'
  ];

  const LEVELS = [
    { level: 1, title: '星星小萌芽', min: 0 },
    { level: 2, title: '闪亮小豆丁', min: 20 },
    { level: 3, title: '快乐小达人', min: 50 },
    { level: 4, title: '阳光小队长', min: 100 },
    { level: 5, title: '超级小英雄', min: 180 },
    { level: 6, title: '银河小冠军', min: 300 },
    { level: 7, title: '宇宙传奇星', min: 500 }
  ];

  const BADGE_DEFS = [
    {
      id: 'first_star',
      icon: '🌱',
      name: '初次发光',
      desc: '完成第 1 次好表现记录',
      check: (kid) => kid.records.some((r) => r.type === 'earn')
    },
    {
      id: 'streak_3',
      icon: '🔥',
      name: '坚持3天',
      desc: '连续 3 天都来赚星星',
      check: (kid) => calcStreak(kid.records) >= 3
    },
    {
      id: 'streak_7',
      icon: '🏅',
      name: '一周之星',
      desc: '连续 7 天坚持打卡',
      check: (kid) => calcStreak(kid.records) >= 7
    },
    {
      id: 'total_30',
      icon: '✨',
      name: '积星小能手',
      desc: '累计获得 30 颗星星',
      check: (kid) => calcTotalEarned(kid) >= 30
    },
    {
      id: 'total_100',
      icon: '👑',
      name: '百星王者',
      desc: '累计获得 100 颗星星',
      check: (kid) => calcTotalEarned(kid) >= 100
    },
    {
      id: 'first_redeem',
      icon: '🎟️',
      name: '心愿达成',
      desc: '首次自己兑换小奖励',
      check: (kid) => kid.vouchers.length >= 1
    },
    {
      id: 'study_5',
      icon: '📚',
      name: '阅读小博士',
      desc: '累计完成 5 次学习阅读',
      check: (kid) => kid.records.filter((r) => r.type === 'earn' && r.category === 'study').length >= 5
    },
    {
      id: 'custom_3',
      icon: '🌈',
      name: '自主发现家',
      desc: '自己写下 3 件超棒的事',
      check: (kid) => kid.records.filter((r) => r.type === 'earn' && r.isCustom).length >= 3
    }
  ];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function defaultTasks() {
    return [
      { id: uid('t'), title: '认真完成作业', category: 'study', emoji: '✏️', stars: 3, dailyLimit: 1 },
      { id: uid('t'), title: '阅读绘本/课外书20分钟', category: 'study', emoji: '📖', stars: 2, dailyLimit: 2 },
      { id: uid('t'), title: '练习才艺或画一幅画', category: 'study', emoji: '🎨', stars: 2, dailyLimit: 1 },
      { id: uid('t'), title: '早晚认真刷牙洗脸', category: 'habit', emoji: '🪥', stars: 1, dailyLimit: 2 },
      { id: uid('t'), title: '按时睡觉不赖床', category: 'habit', emoji: '😴', stars: 2, dailyLimit: 1 },
      { id: uid('t'), title: '好好吃饭不挑食', category: 'habit', emoji: '🥣', stars: 1, dailyLimit: 2 },
      { id: uid('t'), title: '自己收拾玩具/书桌', category: 'chores', emoji: '🧸', stars: 2, dailyLimit: 1 },
      { id: uid('t'), title: '帮忙摆碗筷或倒垃圾', category: 'chores', emoji: '🍽️', stars: 2, dailyLimit: 2 },
      { id: uid('t'), title: '户外运动30分钟', category: 'sport', emoji: '⚽', stars: 2, dailyLimit: 1 },
      { id: uid('t'), title: '主动喝够温开水', category: 'sport', emoji: '💧', stars: 1, dailyLimit: 2 },
      { id: uid('t'), title: '主动问好讲礼貌', category: 'kindness', emoji: '😊', stars: 1, dailyLimit: 2 },
      { id: uid('t'), title: '主动分享或帮助别人', category: 'kindness', emoji: '🤝', stars: 3, dailyLimit: 2 }
    ];
  }

  function defaultRewards() {
    return [
      { id: uid('r'), title: '睡前多听一个故事', emoji: '🌙', cost: 6, desc: '爸爸妈妈陪着加更啦' },
      { id: uid('r'), title: '选一道今晚的菜', emoji: '🍕', cost: 8, desc: '今天你是家庭小主厨' },
      { id: uid('r'), title: '看动画片20分钟', emoji: '📺', cost: 10, desc: '护眼定时，开心放松' },
      { id: uid('r'), title: '冰淇淋/小零食1份', emoji: '🍦', cost: 12, desc: '甜蜜的小确幸奖励' },
      { id: uid('r'), title: '贴纸/盲盒小惊喜', emoji: '🎁', cost: 20, desc: '选一个可爱的小礼物' },
      { id: uid('r'), title: '买一本喜欢的书', emoji: '📚', cost: 25, desc: '把好故事带回家' },
      { id: uid('r'), title: '周末去公园/游乐场', emoji: '🎡', cost: 40, desc: '全家一起开心出游' },
      { id: uid('r'), title: '神秘大心愿券', emoji: '🏆', cost: 60, desc: '和爸爸妈妈约定大惊喜' }
    ];
  }

  function createKidProfile(name = '小宝贝', avatar = '🐻', motto = '每一点小进步，都值得被看见 ✨') {
    return {
      id: uid('kid'),
      name,
      avatar,
      motto,
      stars: 0,
      tasks: defaultTasks(),
      rewards: defaultRewards(),
      records: [],
      vouchers: [],
      pending: []
    };
  }

  function createDefaultState() {
    const firstKid = createKidProfile('小宝贝', '🐻');
    return {
      version: SCHEMA_VERSION,
      activeKidId: firstKid.id,
      kids: [firstKid],
      settings: {
        soundEnabled: true,
        approvalMode: false,
        pinEnabled: true,
        pinCode: '1234'
      }
    };
  }

  // Date helpers (strictly local timezone)
  function formatDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatTimeShort(ts) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatFriendlyDate(dateKey) {
    const today = formatDateKey();
    if (dateKey === today) return '今天';
    const yd = new Date();
    yd.setDate(yd.getDate() - 1);
    if (dateKey === formatDateKey(yd)) return '昨天';
    const [, m, d] = dateKey.split('-');
    return `${Number(m)}月${Number(d)}日`;
  }

  function formatHeaderDate() {
    const d = new Date();
    const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 ${weeks[d.getDay()]} ✨`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryInfo(id) {
    return CATEGORIES.find((c) => c.id === id) || { id: 'kindness', name: '好表现', icon: '⭐' };
  }

  function calcTotalEarned(kid) {
    return kid.records
      .filter((r) => r.type === 'earn')
      .reduce((sum, r) => sum + (Number(r.stars) || 0), 0);
  }

  function calcTodayStars(kid) {
    const today = formatDateKey();
    return kid.records
      .filter((r) => r.type === 'earn' && r.dateKey === today)
      .reduce((sum, r) => sum + (Number(r.stars) || 0), 0);
  }

  function calcTodayTaskCount(kid, taskId) {
    const today = formatDateKey();
    return kid.records.filter(
      (r) => r.type === 'earn' && r.dateKey === today && r.taskId === taskId
    ).length;
  }

  function calcStreak(records) {
    const earnedDays = new Set(
      records.filter((r) => r.type === 'earn').map((r) => r.dateKey)
    );
    if (earnedDays.size === 0) return 0;

    const d = new Date();
    if (!earnedDays.has(formatDateKey(d))) {
      d.setDate(d.getDate() - 1);
      if (!earnedDays.has(formatDateKey(d))) return 0;
    }

    let streak = 0;
    while (earnedDays.has(formatDateKey(d))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function getLevelInfo(totalEarned) {
    let current = LEVELS[0];
    let next = null;
    for (let i = 0; i < LEVELS.length; i++) {
      if (totalEarned >= LEVELS[i].min) {
        current = LEVELS[i];
        next = LEVELS[i + 1] || null;
      }
    }
    if (!next) {
      return { current, next: null, pct: 100, needed: 0 };
    }
    const span = next.min - current.min;
    const progress = totalEarned - current.min;
    return {
      current,
      next,
      pct: Math.min(100, Math.max(0, Math.round((progress / span) * 100))),
      needed: Math.max(0, next.min - totalEarned)
    };
  }

  // Persistence
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return normalizeState(parsed);
    } catch {
      return createDefaultState();
    }
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.kids) || raw.kids.length === 0) {
      return createDefaultState();
    }
    const kids = raw.kids.map((k) => ({
      id: k.id || uid('kid'),
      name: String(k.name || '小宝贝').slice(0, 20),
      avatar: k.avatar || '🐻',
      motto: String(k.motto || '每一点小进步，都值得被看见 ✨').slice(0, 40),
      stars: Math.max(0, Number(k.stars) || 0),
      tasks: Array.isArray(k.tasks) ? k.tasks.map((t) => ({
        id: t.id || uid('t'),
        title: String(t.title || '好表现').slice(0, 30),
        category: CATEGORIES.some((c) => c.id === t.category && c.id !== 'all') ? t.category : 'kindness',
        emoji: t.emoji || '⭐',
        stars: Math.max(1, Math.min(100, Number(t.stars) || 1)),
        dailyLimit: Math.max(0, Math.min(20, Number(t.dailyLimit ?? 1)))
      })) : defaultTasks(),
      rewards: Array.isArray(k.rewards) ? k.rewards.map((r) => ({
        id: r.id || uid('r'),
        title: String(r.title || '小奖励').slice(0, 30),
        emoji: r.emoji || '🎁',
        cost: Math.max(1, Math.min(9999, Number(r.cost) || 10)),
        desc: String(r.desc || '').slice(0, 40)
      })) : defaultRewards(),
      records: Array.isArray(k.records) ? k.records : [],
      vouchers: Array.isArray(k.vouchers) ? k.vouchers : [],
      pending: Array.isArray(k.pending) ? k.pending : []
    }));

    const activeKidId = kids.some((k) => k.id === raw.activeKidId)
      ? raw.activeKidId
      : kids[0].id;

    return {
      version: SCHEMA_VERSION,
      activeKidId,
      kids,
      settings: {
        soundEnabled: raw.settings?.soundEnabled !== false,
        approvalMode: Boolean(raw.settings?.approvalMode),
        pinEnabled: raw.settings?.pinEnabled !== false,
        pinCode: /^\d{4}$/.test(String(raw.settings?.pinCode || '')) ? String(raw.settings.pinCode) : '1234'
      }
    };
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('存储空间不足，请先导出备份哦', 'warn');
    }
  }

  function getActiveKid() {
    return state.kids.find((k) => k.id === state.activeKidId) || state.kids[0];
  }

  // UI Session State (not persisted)
  let currentTab = 'home';
  let selectedCategory = 'all';
  let rewardView = 'shop';
  let historyFilter = 'all';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedDateKey = formatDateKey();
  let parentUnlocked = false;
  let pinBuffer = '';
  let deferredInstallPrompt = null;

  // Web Audio Synthesizer (zero files, crisp friendly chimes!)
  let audioCtx = null;
  function playTone(type = 'star') {
    if (!state.settings.soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const seq = type === 'redeem'
        ? [[523.25, 0, 0.12], [659.25, 0.09, 0.12], [783.99, 0.18, 0.14], [1046.5, 0.28, 0.28]]
        : type === 'soft'
          ? [[440, 0, 0.08]]
          : [[659.25, 0, 0.11], [880, 0.08, 0.16], [1174.66, 0.16, 0.22]];

      seq.forEach(([freq, delay, dur]) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type === 'redeem' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.001, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.14, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      });
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  // Confetti burst
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');
  let confettiPieces = [];
  let confettiRaf = null;

  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeConfetti);
  resizeConfetti();

  function launchConfetti(count = 42, originX = window.innerWidth / 2, originY = window.innerHeight * 0.35) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#FFB020', '#FF6B8A', '#2EC98E', '#4BA3FF', '#9B7BFF', '#FFE46B'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 1.3) - Math.PI * 1.15;
      const speed = 5 + Math.random() * 8;
      confettiPieces.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed * (Math.random() < 0.5 ? -1 : 1) * 0.8 + (Math.random() - 0.5) * 4,
        vy: -Math.abs(Math.sin(angle) * speed) - 2 - Math.random() * 3,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 14,
        alpha: 1,
        shape: Math.random() < 0.4 ? 'circle' : 'rect'
      });
    }
    if (!confettiRaf) animateConfetti();
  }

  function animateConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiPieces = confettiPieces.filter((p) => p.alpha > 0.04 && p.y < confettiCanvas.height + 30);
    confettiPieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.alpha -= 0.014;
      confettiCtx.save();
      confettiCtx.globalAlpha = Math.max(0, p.alpha);
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate((p.rot * Math.PI) / 180);
      confettiCtx.fillStyle = p.color;
      if (p.shape === 'circle') {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        confettiCtx.fill();
      } else {
        confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      }
      confettiCtx.restore();
    });
    if (confettiPieces.length > 0) {
      confettiRaf = requestAnimationFrame(animateConfetti);
    } else {
      confettiRaf = null;
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  function popStarIcon() {
    const el = document.querySelector('.big-star-icon');
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 320);
  }

  // Toast Notifications
  const toastContainer = document.getElementById('toast-container');
  function showToast(message, variant = 'default', undoFn = null, duration = 3000) {
    const el = document.createElement('div');
    el.className = `toast ${variant}`;
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);

    if (undoFn) {
      const btn = document.createElement('button');
      btn.className = 'toast-undo';
      btn.textContent = '撤销';
      btn.addEventListener('click', () => {
        undoFn();
        el.remove();
      });
      el.appendChild(btn);
      duration = 5200;
    }

    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  // Universal Modal
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalFooter = document.getElementById('modal-footer');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  function openModal({ title, bodyHtml, footerButtons = [] }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalFooter.innerHTML = '';
    footerButtons.forEach(({ label, className = 'btn ghost', onClick }) => {
      const b = document.createElement('button');
      b.className = className;
      b.textContent = label;
      b.addEventListener('click', () => onClick && onClick(closeModal));
      modalFooter.appendChild(b);
    });
    modalBackdrop.hidden = false;
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    modalBody.innerHTML = '';
    modalFooter.innerHTML = '';
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
  });

  // Tab Navigation
  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tab}`);
    });
    if (tab === 'parent') {
      renderParentTab();
    } else if (tab === 'rewards') {
      renderRewardsTab();
    } else if (tab === 'growth') {
      renderGrowthTab();
    } else {
      renderHomeTab();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('brand-home-btn').addEventListener('click', () => switchTab('home'));

  // Header Controls
  document.getElementById('sound-toggle-btn').addEventListener('click', () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState();
    renderHeader();
    if (state.settings.soundEnabled) playTone('soft');
    showToast(state.settings.soundEnabled ? '已开启音效 🔔' : '已关闭音效 🔕', 'default', null, 1800);
  });

  document.getElementById('kid-switch-chip').addEventListener('click', openKidSwitcherModal);

  function openKidSwitcherModal() {
    const items = state.kids.map((k) => {
      const active = k.id === state.activeKidId;
      return `
        <button class="manage-item" data-switch-kid="${escapeHtml(k.id)}" style="width:100%;text-align:left;cursor:pointer;${active ? 'border-color:#d97a00;background:#fff3cc;' : ''}">
          <span class="manage-emoji">${escapeHtml(k.avatar)}</span>
          <div class="manage-info">
            <div class="manage-title">${escapeHtml(k.name)} ${active ? '✓' : ''}</div>
            <div class="manage-meta">可用星星 ⭐ ${k.stars} · 累计 ${calcTotalEarned(k)}</div>
          </div>
        </button>
      `;
    }).join('');

    openModal({
      title: '切换宝贝',
      bodyHtml: `<div class="manage-list">${items}</div>`,
      footerButtons: [
        { label: '关闭', className: 'btn ghost', onClick: (close) => close() }
      ]
    });

    modalBody.querySelectorAll('[data-switch-kid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeKidId = btn.dataset.switchKid;
        saveState();
        closeModal();
        renderAll();
        const kid = getActiveKid();
        showToast(`已切换到 ${kid.avatar} ${kid.name}`, 'success', null, 1800);
      });
    });
  }

  // Rendering Functions
  function renderHeader() {
    const kid = getActiveKid();
    document.getElementById('header-date').textContent = formatHeaderDate();
    document.getElementById('header-kid-avatar').textContent = kid.avatar;
    document.getElementById('header-kid-name').textContent = kid.name;
    document.getElementById('sound-icon').textContent = state.settings.soundEnabled ? '🔔' : '🔕';

    const pendingTotal = state.kids.reduce((sum, k) => sum + k.pending.length, 0);
    document.getElementById('parent-nav-dot').hidden = pendingTotal === 0;
  }

  function renderHomeTab() {
    const kid = getActiveKid();
    const totalEarned = calcTotalEarned(kid);
    const levelInfo = getLevelInfo(totalEarned);
    const todayStars = calcTodayStars(kid);
    const streak = calcStreak(kid.records);
    const todayDoneCount = kid.records.filter(
      (r) => r.type === 'earn' && r.dateKey === formatDateKey()
    ).length;

    document.getElementById('hero-avatar').textContent = kid.avatar;
    document.getElementById('hero-name').textContent = `${kid.name}，你真棒！`;
    document.getElementById('hero-motto').textContent = kid.motto || '每一点小进步，都值得被看见';
    document.getElementById('level-badge').textContent = `Lv.${levelInfo.current.level} ${levelInfo.current.title}`;
    document.getElementById('star-balance').textContent = kid.stars;
    document.getElementById('today-stars').textContent = `+${todayStars}`;
    document.getElementById('streak-days').textContent = `${streak} 天`;
    document.getElementById('total-earned-label').textContent = `累计 ${totalEarned} ⭐`;
    document.getElementById('level-progress-label').textContent = levelInfo.next
      ? `距离「${levelInfo.next.title}」还差 ${levelInfo.needed} 颗星`
      : '已经是最高级别宇宙传奇星啦！🎉';
    document.getElementById('level-progress-bar').style.width = `${levelInfo.pct}%`;
    document.getElementById('today-done-count').textContent = `今日已完成 ${todayDoneCount} 项`;
    document.getElementById('custom-deed-sub').textContent = state.settings.approvalMode
      ? '写下来发给爸爸妈妈确认，通过就加星星 ✨'
      : '自己写下来，马上给自己加星星 ✨';

    // Category Chips
    const chipWrap = document.getElementById('task-category-chips');
    chipWrap.innerHTML = CATEGORIES.map((c) => `
      <button class="cat-chip ${selectedCategory === c.id ? 'active' : ''}" data-cat="${c.id}" role="tab" aria-selected="${selectedCategory === c.id}">
        ${c.icon} ${c.name}
      </button>
    `).join('');
    chipWrap.querySelectorAll('.cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        renderHomeTab();
      });
    });

    // Task Cards
    const taskGrid = document.getElementById('task-grid');
    const tasks = selectedCategory === 'all'
      ? kid.tasks
      : kid.tasks.filter((t) => t.category === selectedCategory);

    if (tasks.length === 0) {
      taskGrid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🌟</div>
          <div>这个分类还没有任务哦，可以在「家长区」添加～</div>
        </div>
      `;
      return;
    }

    taskGrid.innerHTML = tasks.map((t) => {
      const done = calcTodayTaskCount(kid, t.id);
      const limit = Number(t.dailyLimit) || 0;
      const reachedMax = limit > 0 && done >= limit;
      const limitText = limit === 0
        ? (done > 0 ? `今日已完成 ${done} 次` : '不限次数')
        : `今日 ${done}/${limit} 次`;
      return `
        <button class="task-card cat-${escapeHtml(t.category)} ${reachedMax ? 'done-max' : ''}" data-task-id="${escapeHtml(t.id)}">
          ${done > 0 ? `<span class="task-done-ribbon">${reachedMax ? '今日完成 ✓' : `已做${done}次`}</span>` : ''}
          <div class="task-icon-wrap">${escapeHtml(t.emoji)}</div>
          <div class="task-title">${escapeHtml(t.title)}</div>
          <div class="task-reward-pill">⭐ +${t.stars}</div>
          <div class="task-limit-meta">${limitText}</div>
        </button>
      `;
    }).join('');

    taskGrid.querySelectorAll('.task-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        const rect = card.getBoundingClientRect();
        completeTask(card.dataset.taskId, rect.left + rect.width / 2, rect.top + rect.height / 2);
      });
    });
  }

  function completeTask(taskId, x, y) {
    const kid = getActiveKid();
    const task = kid.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const done = calcTodayTaskCount(kid, task.id);
    const limit = Number(task.dailyLimit) || 0;
    if (limit > 0 && done >= limit) {
      playTone('soft');
      showToast(`「${task.title}」今天已经打卡 ${limit} 次啦，明天再来赚星星吧～`, 'warn');
      return;
    }

    const record = {
      id: uid('rec'),
      type: 'earn',
      taskId: task.id,
      title: task.title,
      emoji: task.emoji,
      category: task.category,
      stars: task.stars,
      dateKey: formatDateKey(),
      timestamp: Date.now(),
      isCustom: false
    };

    const prevBadges = getUnlockedBadgeIds(kid);
    kid.records.unshift(record);
    kid.stars += task.stars;
    saveState();

    playTone('star');
    launchConfetti(36, x, y);
    renderHeader();
    renderHomeTab();
    popStarIcon();

    checkNewBadges(kid, prevBadges);

    showToast(`太棒啦！「${task.title}」+${task.stars} ⭐`, 'success', () => {
      undoRecord(kid.id, record.id);
    });
  }

  function undoRecord(kidId, recordId) {
    const kid = state.kids.find((k) => k.id === kidId);
    if (!kid) return;
    const idx = kid.records.findIndex((r) => r.id === recordId);
    if (idx === -1) return;
    const rec = kid.records[idx];
    if (rec.type === 'earn') {
      kid.stars = Math.max(0, kid.stars - rec.stars);
    } else if (rec.type === 'spend') {
      kid.stars += rec.stars;
    }
    kid.records.splice(idx, 1);
    saveState();
    renderAll();
    showToast('已经撤销这条记录啦', 'default', null, 1800);
  }

  function getUnlockedBadgeIds(kid) {
    return new Set(BADGE_DEFS.filter((b) => b.check(kid)).map((b) => b.id));
  }

  function checkNewBadges(kid, prevSet) {
    const newly = BADGE_DEFS.filter((b) => !prevSet.has(b.id) && b.check(kid));
    if (newly.length > 0) {
      const b = newly[0];
      setTimeout(() => {
        showToast(`🏅 解锁新勋章：「${b.name}」${b.icon}`, 'success', null, 3800);
      }, 450);
    }
  }

  // Custom Good Deed Modal
  document.getElementById('open-custom-deed-btn').addEventListener('click', openCustomDeedModal);

  function openCustomDeedModal() {
    let chosenEmoji = '🌈';
    let chosenStars = 2;
    const isApproval = state.settings.approvalMode;

    openModal({
      title: '🌈 我做了一件超棒的事！',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="custom-deed-title">我做了什么棒棒的事？</label>
          <input type="text" id="custom-deed-title" class="input" placeholder="例如：今天主动安慰了哭鼻子的小朋友" maxlength="36" />
        </div>
        <div class="form-group">
          <label class="form-label">给自己点几颗小星星？</label>
          <div class="star-choice-row" id="custom-star-choices">
            ${[1, 2, 3, 5].map((n) => `
              <button type="button" class="star-choice ${n === chosenStars ? 'selected' : ''}" data-stars="${n}">⭐ ${n}星</button>
            `).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">选一个可爱图标</label>
          <div class="emoji-picker" id="custom-emoji-picker">
            ${['🌈', '💖', '📖', '🧹', '🎨', '🤝', '🏆', '🎵', '🌱', '⭐', '😊', '🚀'].map((em) => `
              <button type="button" class="emoji-opt ${em === chosenEmoji ? 'selected' : ''}" data-em="${em}">${em}</button>
            `).join('')}
          </div>
        </div>
        ${isApproval ? '<p class="muted-text">提示：已开启确认模式，提交后爸爸妈妈在「家长区」点确认就能加上星星。</p>' : ''}
      `,
      footerButtons: [
        { label: '先取消', className: 'btn ghost', onClick: (close) => close() },
        {
          label: isApproval ? '发送给爸妈确认' : '马上领星星 ✨',
          className: 'btn primary',
          onClick: (close) => {
            const title = document.getElementById('custom-deed-title').value.trim();
            if (!title) {
              showToast('先写下你做的超棒的事吧～', 'warn', null, 2000);
              return;
            }
            const kid = getActiveKid();
            if (isApproval) {
              kid.pending.unshift({
                id: uid('pend'),
                title,
                emoji: chosenEmoji,
                stars: chosenStars,
                dateKey: formatDateKey(),
                timestamp: Date.now()
              });
              saveState();
              close();
              renderHeader();
              playTone('soft');
              showToast('已发送给爸爸妈妈确认啦 📨', 'success');
              return;
            }

            const prevBadges = getUnlockedBadgeIds(kid);
            const record = {
              id: uid('rec'),
              type: 'earn',
              taskId: null,
              title,
              emoji: chosenEmoji,
              category: 'kindness',
              stars: chosenStars,
              dateKey: formatDateKey(),
              timestamp: Date.now(),
              isCustom: true
            };
            kid.records.unshift(record);
            kid.stars += chosenStars;
            saveState();
            close();
            playTone('star');
            launchConfetti(48);
            renderHeader();
            renderHomeTab();
            popStarIcon();
            checkNewBadges(kid, prevBadges);
            showToast(`记录成功！「${title}」+${chosenStars} ⭐`, 'success', () => {
              undoRecord(kid.id, record.id);
            });
          }
        }
      ]
    });

    modalBody.querySelectorAll('.star-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenStars = Number(btn.dataset.stars);
        modalBody.querySelectorAll('.star-choice').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
    modalBody.querySelectorAll('.emoji-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenEmoji = btn.dataset.em;
        modalBody.querySelectorAll('.emoji-opt').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
    setTimeout(() => document.getElementById('custom-deed-title')?.focus(), 80);
  }

  // Rewards Tab
  document.getElementById('seg-shop').addEventListener('click', () => {
    rewardView = 'shop';
    renderRewardsTab();
  });
  document.getElementById('seg-vouchers').addEventListener('click', () => {
    rewardView = 'vouchers';
    renderRewardsTab();
  });

  function renderRewardsTab() {
    const kid = getActiveKid();
    document.getElementById('rewards-star-balance').textContent = kid.stars;

    const pendingVouchers = kid.vouchers.filter((v) => !v.used).length;
    const countEl = document.getElementById('pending-voucher-count');
    countEl.textContent = pendingVouchers;
    countEl.hidden = pendingVouchers === 0;

    document.getElementById('seg-shop').classList.toggle('active', rewardView === 'shop');
    document.getElementById('seg-vouchers').classList.toggle('active', rewardView === 'vouchers');
    document.getElementById('rewards-shop-view').hidden = rewardView !== 'shop';
    document.getElementById('rewards-vouchers-view').hidden = rewardView !== 'vouchers';

    // Shop view
    const rewardGrid = document.getElementById('reward-grid');
    const affordableCount = kid.rewards.filter((r) => kid.stars >= r.cost).length;
    document.getElementById('affordable-hint').textContent = affordableCount > 0
      ? `哇，有 ${affordableCount} 个奖励可以兑换啦！`
      : '再攒攒星星就能换到啦～';

    if (kid.rewards.length === 0) {
      rewardGrid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎁</div>
          <div>奖励屋还是空的，快请爸爸妈妈在「家长区」上架奖励吧！</div>
        </div>
      `;
    } else {
      rewardGrid.innerHTML = kid.rewards.map((r) => {
        const canAfford = kid.stars >= r.cost;
        const pct = Math.min(100, Math.round((kid.stars / r.cost) * 100));
        const gap = Math.max(0, r.cost - kid.stars);
        return `
          <div class="reward-card ${canAfford ? 'affordable' : ''}">
            <div>
              <div class="reward-emoji">${escapeHtml(r.emoji)}</div>
              <div class="reward-title">${escapeHtml(r.title)}</div>
              <div class="reward-desc">${escapeHtml(r.desc || '')}</div>
            </div>
            <div>
              <div class="reward-cost">⭐ ${r.cost} 颗星</div>
              <div class="progress-track">
                <div class="progress-fill ${canAfford ? 'mint' : 'coral'}" style="width:${pct}%"></div>
              </div>
              <div class="reward-gap ${canAfford ? 'ready' : ''}">
                ${canAfford ? '星星够啦！可以兑换 ✨' : `还差 ${gap} 颗星`}
              </div>
              <button class="btn block sm ${canAfford ? 'coral' : 'ghost'}" data-redeem-id="${escapeHtml(r.id)}" ${canAfford ? '' : 'disabled'}>
                ${canAfford ? '我要兑换 🎁' : '继续加油'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      rewardGrid.querySelectorAll('[data-redeem-id]').forEach((btn) => {
        btn.addEventListener('click', () => openRedeemModal(btn.dataset.redeemId));
      });
    }

    // Vouchers view
    const voucherList = document.getElementById('voucher-list');
    if (kid.vouchers.length === 0) {
      voucherList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎟️</div>
          <div>还没有兑换券哦，攒够星星去「奖励屋」换一张吧！</div>
        </div>
      `;
    } else {
      voucherList.innerHTML = kid.vouchers.map((v) => `
        <div class="voucher-card ${v.used ? 'used' : ''}">
          <div class="voucher-emoji">${escapeHtml(v.emoji)}</div>
          <div class="voucher-body">
            <div class="voucher-title">${escapeHtml(v.title)}</div>
            <div class="voucher-meta">消耗 ⭐ ${v.cost} · 兑换于 ${escapeHtml(formatFriendlyDate(v.dateKey))}</div>
            <span class="voucher-code">券码 ${escapeHtml(v.code)}</span>
          </div>
          <div class="voucher-status-col">
            <span class="status-tag ${v.used ? 'used' : 'pending'}">${v.used ? '已兑现 ✓' : '待兑现'}</span>
            <button class="btn xs ${v.used ? 'ghost' : 'mint'}" data-toggle-voucher="${escapeHtml(v.id)}">
              ${v.used ? '改回未兑' : '家长核销'}
            </button>
          </div>
        </div>
      `).join('');

      voucherList.querySelectorAll('[data-toggle-voucher]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = kid.vouchers.find((item) => item.id === btn.dataset.toggleVoucher);
          if (!v) return;
          v.used = !v.used;
          v.usedAt = v.used ? Date.now() : null;
          saveState();
          renderRewardsTab();
          playTone('soft');
          showToast(v.used ? `太棒啦！「${v.title}」已兑现 🎉` : '已改回待兑现状态', 'success', null, 2000);
        });
      });
    }
  }

  function openRedeemModal(rewardId) {
    const kid = getActiveKid();
    const reward = kid.rewards.find((r) => r.id === rewardId);
    if (!reward || kid.stars < reward.cost) return;

    openModal({
      title: '确认兑换心仪奖励',
      bodyHtml: `
        <div class="celebrate-box">
          <div class="celebrate-emoji">${escapeHtml(reward.emoji)}</div>
          <div class="celebrate-title">${escapeHtml(reward.title)}</div>
          <div class="celebrate-cost">⭐ ${reward.cost} 颗星星</div>
          <p class="muted-text">兑换后还剩下 <strong>${kid.stars - reward.cost}</strong> 颗星星，<br/>会为你生成一张专属奖励兑换券哦！</p>
        </div>
      `,
      footerButtons: [
        { label: '再攒攒看', className: 'btn ghost', onClick: (close) => close() },
        {
          label: '确定兑换 🎉',
          className: 'btn coral',
          onClick: (close) => {
            const prevBadges = getUnlockedBadgeIds(kid);
            const code = `STAR-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
            kid.stars -= reward.cost;
            kid.vouchers.unshift({
              id: uid('v'),
              rewardId: reward.id,
              title: reward.title,
              emoji: reward.emoji,
              cost: reward.cost,
              code,
              dateKey: formatDateKey(),
              timestamp: Date.now(),
              used: false,
              usedAt: null
            });
            kid.records.unshift({
              id: uid('rec'),
              type: 'spend',
              title: `兑换奖励：${reward.title}`,
              emoji: reward.emoji,
              category: 'reward',
              stars: reward.cost,
              dateKey: formatDateKey(),
              timestamp: Date.now()
            });
            saveState();
            close();
            playTone('redeem');
            launchConfetti(65);
            rewardView = 'vouchers';
            renderHeader();
            renderRewardsTab();
            checkNewBadges(kid, prevBadges);
            showToast(`兑换成功！快把券码 ${code} 给爸妈看吧 🎟️`, 'success', null, 4000);
          }
        }
      ]
    });
  }

  // Growth Tab (Calendar, Badges, History)
  document.getElementById('cal-prev-btn').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderGrowthTab();
  });
  document.getElementById('cal-next-btn').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderGrowthTab();
  });
  document.getElementById('history-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-pill');
    if (!btn) return;
    historyFilter = btn.dataset.filter;
    document.querySelectorAll('#history-filters .filter-pill').forEach((p) => {
      p.classList.toggle('active', p === btn);
    });
    renderHistoryList();
  });

  function renderGrowthTab() {
    const kid = getActiveKid();
    document.getElementById('cal-month-title').textContent = `${calYear}年${calMonth + 1}月`;

    // Build daily earn totals map
    const dailyEarn = {};
    kid.records.forEach((r) => {
      if (r.type === 'earn') {
        dailyEarn[r.dateKey] = (dailyEarn[r.dateKey] || 0) + r.stars;
      }
    });

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayKey = formatDateKey();

    let cells = '';
    for (let i = 0; i < firstDay; i++) {
      cells += '<div class="cal-cell empty"></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dk = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const stars = dailyEarn[dk] || 0;
      const cls = [
        'cal-cell',
        stars > 0 ? 'has-stars' : '',
        dk === todayKey ? 'today' : '',
        dk === selectedDateKey ? 'selected' : ''
      ].filter(Boolean).join(' ');
      cells += `
        <button class="${cls}" data-dk="${dk}" aria-label="${dk} ${stars > 0 ? `获得${stars}颗星` : '暂无记录'}">
          <span>${d}</span>
          ${stars > 0 ? `<span class="cal-cell-stars">⭐${stars}</span>` : ''}
        </button>
      `;
    }
    const calGrid = document.getElementById('cal-grid');
    calGrid.innerHTML = cells;
    calGrid.querySelectorAll('[data-dk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDateKey = btn.dataset.dk;
        renderGrowthTab();
      });
    });

    // Selected day detail
    const dayRecords = kid.records.filter((r) => r.dateKey === selectedDateKey);
    const dayDetail = document.getElementById('cal-day-detail');
    if (dayRecords.length === 0) {
      dayDetail.innerHTML = `<div class="muted-text" style="text-align:center;">${escapeHtml(formatFriendlyDate(selectedDateKey))}（${escapeHtml(selectedDateKey)}）还没有记录哦～</div>`;
    } else {
      const earnedSum = dayRecords.filter((r) => r.type === 'earn').reduce((s, r) => s + r.stars, 0);
      dayDetail.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:13.5px;">${escapeHtml(formatFriendlyDate(selectedDateKey))}的闪光时刻</strong>
          <span class="section-hint">赚到 ⭐ ${earnedSum}</span>
        </div>
        <div class="history-list">
          ${dayRecords.map((r) => `
            <div class="history-item">
              <div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div>
              <div class="history-body">
                <div class="history-title">${escapeHtml(r.title)}</div>
                <div class="history-meta">${formatTimeShort(r.timestamp)}</div>
              </div>
              <div class="history-delta ${r.type === 'earn' ? 'plus' : 'minus'}">
                ${r.type === 'earn' ? '+' : '-'}${r.stars} ⭐
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Badges
    const unlockedIds = getUnlockedBadgeIds(kid);
    document.getElementById('badges-summary').textContent = `已解锁 ${unlockedIds.size}/${BADGE_DEFS.length}`;
    document.getElementById('badges-grid').innerHTML = BADGE_DEFS.map((b) => {
      const ok = unlockedIds.has(b.id);
      return `
        <div class="badge-card ${ok ? 'unlocked' : ''}">
          <div class="badge-icon">${b.icon}</div>
          <div class="badge-name">${escapeHtml(b.name)}</div>
          <div class="badge-desc">${escapeHtml(b.desc)}</div>
        </div>
      `;
    }).join('');

    renderHistoryList();
  }

  function renderHistoryList() {
    const kid = getActiveKid();
    const list = kid.records.filter((r) => {
      if (historyFilter === 'earn') return r.type === 'earn';
      if (historyFilter === 'spend') return r.type === 'spend';
      return true;
    }).slice(0, 60);

    const wrap = document.getElementById('history-list');
    if (list.length === 0) {
      wrap.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📜</div>
          <div>暂时没有成长记录，去「记表现」赚第一颗星星吧！</div>
        </div>
      `;
      return;
    }

    wrap.innerHTML = list.map((r) => `
      <div class="history-item">
        <div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div>
        <div class="history-body">
          <div class="history-title">${escapeHtml(r.title)}</div>
          <div class="history-meta">${escapeHtml(formatFriendlyDate(r.dateKey))} ${formatTimeShort(r.timestamp)}</div>
        </div>
        <div class="history-delta ${r.type === 'earn' ? 'plus' : 'minus'}">
          ${r.type === 'earn' ? '+' : '-'}${r.stars} ⭐
        </div>
        <button class="btn xs ghost" data-del-rec="${escapeHtml(r.id)}" title="撤销删除">✕</button>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-del-rec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.settings.pinEnabled && !parentUnlocked) {
          showToast('如需删除历史记录，请先到「家长区」解锁密码锁 🔐', 'warn');
          return;
        }
        undoRecord(kid.id, btn.dataset.delRec);
      });
    });
  }

  // Parent PIN Lock
  const pinKeypad = document.getElementById('pin-keypad');
  pinKeypad.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (!btn) return;
    const key = btn.dataset.key;
    const errEl = document.getElementById('pin-error');
    errEl.textContent = '';

    if (key === 'clear') {
      pinBuffer = '';
    } else if (key === 'back') {
      pinBuffer = pinBuffer.slice(0, -1);
    } else if (pinBuffer.length < 4) {
      pinBuffer += key;
    }
    updatePinDots();

    if (pinBuffer.length === 4) {
      if (pinBuffer === state.settings.pinCode) {
        parentUnlocked = true;
        pinBuffer = '';
        updatePinDots();
        playTone('star');
        renderParentTab();
      } else {
        errEl.textContent = '密码不对哦，再试一次（默认 1234）';
        pinBuffer = '';
        setTimeout(updatePinDots, 180);
      }
    }
  });

  function updatePinDots() {
    document.querySelectorAll('#pin-dots span').forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinBuffer.length);
    });
  }

  document.getElementById('lock-parent-btn').addEventListener('click', () => {
    parentUnlocked = false;
    pinBuffer = '';
    updatePinDots();
    renderParentTab();
  });

  function renderParentTab() {
    const needsLock = state.settings.pinEnabled && !parentUnlocked;
    document.getElementById('parent-lock-view').hidden = !needsLock;
    document.getElementById('parent-unlocked-view').hidden = needsLock;
    if (needsLock) {
      updatePinDots();
      return;
    }

    const kid = getActiveKid();
    document.getElementById('adjust-target-name').textContent = `当前：${kid.avatar} ${kid.name}（⭐ ${kid.stars}）`;

    // Pending approvals across ALL kids so parent dot always matches visible list
    const allPending = [];
    state.kids.forEach((k) => {
      k.pending.forEach((p) => {
        allPending.push({ kid: k, item: p });
      });
    });
    allPending.sort((a, b) => (b.item.timestamp || 0) - (a.item.timestamp || 0));

    const pendingSection = document.getElementById('pending-section');
    const pendingList = document.getElementById('pending-list');
    document.getElementById('pending-count-badge').textContent = allPending.length;
    pendingSection.hidden = allPending.length === 0;
    if (allPending.length > 0) {
      pendingList.innerHTML = allPending.map(({ kid: pk, item: p }) => `
        <div class="manage-item">
          <div class="manage-emoji">${escapeHtml(p.emoji)}</div>
          <div class="manage-info">
            <div class="manage-title">${escapeHtml(p.title)}</div>
            <div class="manage-meta">${escapeHtml(pk.avatar)} ${escapeHtml(pk.name)} · 申请 +${p.stars} ⭐ · ${escapeHtml(formatFriendlyDate(p.dateKey))}</div>
          </div>
          <div class="manage-btns">
            <button class="btn mint xs" data-approve-kid="${escapeHtml(pk.id)}" data-approve="${escapeHtml(p.id)}">通过</button>
            <button class="btn ghost xs" data-reject-kid="${escapeHtml(pk.id)}" data-reject="${escapeHtml(p.id)}">退回</button>
          </div>
        </div>
      `).join('');

      pendingList.querySelectorAll('[data-approve]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pk = state.kids.find((k) => k.id === btn.dataset.approveKid);
          if (!pk) return;
          const idx = pk.pending.findIndex((x) => x.id === btn.dataset.approve);
          if (idx === -1) return;
          const p = pk.pending.splice(idx, 1)[0];
          const prevBadges = getUnlockedBadgeIds(pk);
          pk.records.unshift({
            id: uid('rec'),
            type: 'earn',
            taskId: null,
            title: p.title,
            emoji: p.emoji,
            category: 'kindness',
            stars: p.stars,
            dateKey: p.dateKey || formatDateKey(),
            timestamp: Date.now(),
            isCustom: true
          });
          pk.stars += p.stars;
          saveState();
          playTone('star');
          launchConfetti(32);
          checkNewBadges(pk, prevBadges);
          renderAll();
          showToast(`已确认 ${pk.name}「${p.title}」，+${p.stars} ⭐`, 'success');
        });
      });

      pendingList.querySelectorAll('[data-reject]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pk = state.kids.find((k) => k.id === btn.dataset.rejectKid);
          if (!pk) return;
          const idx = pk.pending.findIndex((x) => x.id === btn.dataset.reject);
          if (idx === -1) return;
          pk.pending.splice(idx, 1);
          saveState();
          renderAll();
          showToast('已退回这条申请', 'default', null, 1800);
        });
      });
    }

    // Kids list
    const kidsList = document.getElementById('kids-list');
    kidsList.innerHTML = state.kids.map((k) => {
      const active = k.id === kid.id;
      return `
        <div class="kid-card ${active ? 'active' : ''}">
          <div class="kid-card-top">
            <span class="kid-card-avatar">${escapeHtml(k.avatar)}</span>
            <div>
              <div class="kid-card-name">${escapeHtml(k.name)}</div>
              <div class="kid-card-stars">⭐ ${k.stars} 可用</div>
            </div>
          </div>
          <div class="kid-card-actions">
            ${active ? '<span class="status-tag used">当前宝贝</span>' : `<button class="btn primary xs" data-select-kid="${escapeHtml(k.id)}">切换</button>`}
            <button class="btn ghost xs" data-edit-kid="${escapeHtml(k.id)}">编辑</button>
            ${state.kids.length > 1 ? `<button class="btn danger xs" data-del-kid="${escapeHtml(k.id)}">删除</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    kidsList.querySelectorAll('[data-select-kid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeKidId = btn.dataset.selectKid;
        saveState();
        renderAll();
      });
    });
    kidsList.querySelectorAll('[data-edit-kid]').forEach((btn) => {
      btn.addEventListener('click', () => openKidModal(state.kids.find((k) => k.id === btn.dataset.editKid)));
    });
    kidsList.querySelectorAll('[data-del-kid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = state.kids.find((k) => k.id === btn.dataset.delKid);
        if (!target || state.kids.length <= 1) return;
        openModal({
          title: '确认删除宝贝档案',
          bodyHtml: `<p>确定要删除 <strong>${escapeHtml(target.avatar)} ${escapeHtml(target.name)}</strong> 的全部星星和记录吗？此操作无法撤销哦。</p>`,
          footerButtons: [
            { label: '取消', className: 'btn ghost', onClick: (c) => c() },
            {
              label: '确定删除',
              className: 'btn danger',
              onClick: (c) => {
                state.kids = state.kids.filter((k) => k.id !== target.id);
                if (state.activeKidId === target.id) state.activeKidId = state.kids[0].id;
                saveState();
                c();
                renderAll();
                showToast('已删除宝贝档案', 'default', null, 1800);
              }
            }
          ]
        });
      });
    });

    // Manage Tasks
    const tasksWrap = document.getElementById('manage-tasks-list');
    tasksWrap.innerHTML = kid.tasks.map((t) => {
      const cat = getCategoryInfo(t.category);
      const limitText = t.dailyLimit === 0 ? '不限次' : `每日限${t.dailyLimit}次`;
      return `
        <div class="manage-item">
          <div class="manage-emoji">${escapeHtml(t.emoji)}</div>
          <div class="manage-info">
            <div class="manage-title">${escapeHtml(t.title)}</div>
            <div class="manage-meta">${cat.icon} ${cat.name} · ⭐ +${t.stars} · ${limitText}</div>
          </div>
          <div class="manage-btns">
            <button class="btn ghost xs" data-edit-task="${escapeHtml(t.id)}">编辑</button>
            <button class="btn danger xs" data-del-task="${escapeHtml(t.id)}">删</button>
          </div>
        </div>
      `;
    }).join('') || '<div class="muted-text">还没有任务，点右上角「新增任务」吧。</div>';

    tasksWrap.querySelectorAll('[data-edit-task]').forEach((btn) => {
      btn.addEventListener('click', () => openTaskModal(kid.tasks.find((t) => t.id === btn.dataset.editTask)));
    });
    tasksWrap.querySelectorAll('[data-del-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        kid.tasks = kid.tasks.filter((t) => t.id !== btn.dataset.delTask);
        saveState();
        renderAll();
        showToast('已删除该任务', 'default', null, 1600);
      });
    });

    // Manage Rewards
    const rewardsWrap = document.getElementById('manage-rewards-list');
    rewardsWrap.innerHTML = kid.rewards.map((r) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(r.emoji)}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(r.title)}</div>
          <div class="manage-meta">需要 ⭐ ${r.cost}${r.desc ? ` · ${escapeHtml(r.desc)}` : ''}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-reward="${escapeHtml(r.id)}">编辑</button>
          <button class="btn danger xs" data-del-reward="${escapeHtml(r.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">还没有奖励，点右上角「新增奖励」吧。</div>';

    rewardsWrap.querySelectorAll('[data-edit-reward]').forEach((btn) => {
      btn.addEventListener('click', () => openRewardModal(kid.rewards.find((r) => r.id === btn.dataset.editReward)));
    });
    rewardsWrap.querySelectorAll('[data-del-reward]').forEach((btn) => {
      btn.addEventListener('click', () => {
        kid.rewards = kid.rewards.filter((r) => r.id !== btn.dataset.delReward);
        saveState();
        renderAll();
        showToast('已删除该奖励', 'default', null, 1600);
      });
    });

    // Settings
    document.getElementById('setting-approval-mode').checked = state.settings.approvalMode;
    document.getElementById('setting-sound').checked = state.settings.soundEnabled;
    document.getElementById('setting-pin-enabled').checked = state.settings.pinEnabled;
    document.getElementById('change-pin-row').hidden = !state.settings.pinEnabled;
  }

  // Add/Edit Modals in Parent Zone
  document.getElementById('add-kid-btn').addEventListener('click', () => openKidModal(null));
  document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal(null));
  document.getElementById('add-reward-btn').addEventListener('click', () => openRewardModal(null));

  function openKidModal(kidObj) {
    const isEdit = Boolean(kidObj);
    let chosenAvatar = kidObj ? kidObj.avatar : '🐰';
    openModal({
      title: isEdit ? '编辑宝贝档案' : '添加新宝贝',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="kid-name-input">宝贝昵称</label>
          <input type="text" id="kid-name-input" class="input" value="${escapeHtml(kidObj?.name || '')}" placeholder="例如：朵朵 / 乐乐" maxlength="16" />
        </div>
        <div class="form-group">
          <label class="form-label" for="kid-motto-input">鼓励小口号</label>
          <input type="text" id="kid-motto-input" class="input" value="${escapeHtml(kidObj?.motto || '每一点小进步，都值得被看见 ✨')}" maxlength="36" />
        </div>
        <div class="form-group">
          <label class="form-label">选择可爱头像</label>
          <div class="emoji-picker">
            ${AVATAR_OPTIONS.map((em) => `
              <button type="button" class="emoji-opt ${em === chosenAvatar ? 'selected' : ''}" data-em="${em}">${em}</button>
            `).join('')}
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: isEdit ? '保存修改' : '创建档案',
          className: 'btn primary',
          onClick: (c) => {
            const name = document.getElementById('kid-name-input').value.trim();
            const motto = document.getElementById('kid-motto-input').value.trim() || '每一点小进步，都值得被看见 ✨';
            if (!name) {
              showToast('请输入宝贝昵称哦～', 'warn', null, 1800);
              return;
            }
            if (isEdit) {
              kidObj.name = name;
              kidObj.motto = motto;
              kidObj.avatar = chosenAvatar;
            } else {
              const newKid = createKidProfile(name, chosenAvatar, motto);
              state.kids.push(newKid);
              state.activeKidId = newKid.id;
            }
            saveState();
            c();
            renderAll();
            showToast(isEdit ? '档案已更新 ✨' : `欢迎 ${chosenAvatar} ${name}！`, 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('.emoji-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenAvatar = btn.dataset.em;
        modalBody.querySelectorAll('.emoji-opt').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  }

  function openTaskModal(taskObj) {
    const isEdit = Boolean(taskObj);
    let chosenEmoji = taskObj ? taskObj.emoji : '⭐';
    const catOptions = CATEGORIES.filter((c) => c.id !== 'all');
    openModal({
      title: isEdit ? '编辑好表现任务' : '新增好表现任务',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="task-title-input">任务名称</label>
          <input type="text" id="task-title-input" class="input" value="${escapeHtml(taskObj?.title || '')}" placeholder="例如：跳绳100个" maxlength="26" />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="task-cat-select">分类</label>
            <select id="task-cat-select" class="select">
              ${catOptions.map((c) => `<option value="${c.id}" ${taskObj?.category === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="task-stars-input">奖励星星数</label>
            <input type="number" id="task-stars-input" class="input" value="${taskObj?.stars ?? 2}" min="1" max="50" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="task-limit-input">每天最多打卡几次？（0 表示不限次）</label>
          <input type="number" id="task-limit-input" class="input" value="${taskObj?.dailyLimit ?? 1}" min="0" max="20" />
        </div>
        <div class="form-group">
          <label class="form-label">选择图标</label>
          <div class="emoji-picker">
            ${TASK_EMOJI_OPTIONS.map((em) => `
              <button type="button" class="emoji-opt ${em === chosenEmoji ? 'selected' : ''}" data-em="${em}">${em}</button>
            `).join('')}
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: isEdit ? '保存修改' : '添加任务',
          className: 'btn primary',
          onClick: (c) => {
            const title = document.getElementById('task-title-input').value.trim();
            const category = document.getElementById('task-cat-select').value;
            const stars = Math.max(1, Math.min(50, Number(document.getElementById('task-stars-input').value) || 1));
            const dailyLimit = Math.max(0, Math.min(20, Number(document.getElementById('task-limit-input').value) || 0));
            if (!title) {
              showToast('请输入任务名称哦～', 'warn', null, 1800);
              return;
            }
            const kid = getActiveKid();
            if (isEdit) {
              Object.assign(taskObj, { title, category, stars, dailyLimit, emoji: chosenEmoji });
            } else {
              kid.tasks.push({ id: uid('t'), title, category, stars, dailyLimit, emoji: chosenEmoji });
            }
            saveState();
            c();
            renderAll();
            showToast(isEdit ? '任务已更新' : '新任务已添加 ⭐', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('.emoji-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenEmoji = btn.dataset.em;
        modalBody.querySelectorAll('.emoji-opt').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  }

  function openRewardModal(rewardObj) {
    const isEdit = Boolean(rewardObj);
    let chosenEmoji = rewardObj ? rewardObj.emoji : '🎁';
    openModal({
      title: isEdit ? '编辑奖励' : '新增奖励',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="reward-title-input">奖励名称</label>
          <input type="text" id="reward-title-input" class="input" value="${escapeHtml(rewardObj?.title || '')}" placeholder="例如：去动物园玩一天" maxlength="26" />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="reward-cost-input">需要多少颗星</label>
            <input type="number" id="reward-cost-input" class="input" value="${rewardObj?.cost ?? 15}" min="1" max="999" />
          </div>
          <div class="form-group">
            <label class="form-label" for="reward-desc-input">小说明（选填）</label>
            <input type="text" id="reward-desc-input" class="input" value="${escapeHtml(rewardObj?.desc || '')}" placeholder="例如：周末兑现" maxlength="32" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">选择图标</label>
          <div class="emoji-picker">
            ${REWARD_EMOJI_OPTIONS.map((em) => `
              <button type="button" class="emoji-opt ${em === chosenEmoji ? 'selected' : ''}" data-em="${em}">${em}</button>
            `).join('')}
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: isEdit ? '保存修改' : '上架奖励',
          className: 'btn coral',
          onClick: (c) => {
            const title = document.getElementById('reward-title-input').value.trim();
            const cost = Math.max(1, Math.min(999, Number(document.getElementById('reward-cost-input').value) || 10));
            const desc = document.getElementById('reward-desc-input').value.trim();
            if (!title) {
              showToast('请输入奖励名称哦～', 'warn', null, 1800);
              return;
            }
            const kid = getActiveKid();
            if (isEdit) {
              Object.assign(rewardObj, { title, cost, desc, emoji: chosenEmoji });
            } else {
              kid.rewards.push({ id: uid('r'), title, cost, desc, emoji: chosenEmoji });
            }
            saveState();
            c();
            renderAll();
            showToast(isEdit ? '奖励已更新' : '新奖励已上架 🎁', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('.emoji-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenEmoji = btn.dataset.em;
        modalBody.querySelectorAll('.emoji-opt').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  }

  // Manual Star Adjust
  function handleManualAdjust(sign) {
    const kid = getActiveKid();
    const amount = Math.max(1, Math.min(500, Number(document.getElementById('adjust-amount').value) || 0));
    const reason = document.getElementById('adjust-reason').value.trim() || (sign > 0 ? '家长特别表扬' : '星星调整扣除');
    if (amount <= 0) return;

    if (sign > 0) {
      const prevBadges = getUnlockedBadgeIds(kid);
      kid.stars += amount;
      kid.records.unshift({
        id: uid('rec'),
        type: 'earn',
        title: reason,
        emoji: '🌟',
        category: 'kindness',
        stars: amount,
        dateKey: formatDateKey(),
        timestamp: Date.now()
      });
      playTone('star');
      launchConfetti(28);
      checkNewBadges(kid, prevBadges);
      showToast(`已奖励 ${kid.name} +${amount} ⭐`, 'success');
    } else {
      const actual = Math.min(kid.stars, amount);
      kid.stars = Math.max(0, kid.stars - amount);
      kid.records.unshift({
        id: uid('rec'),
        type: 'spend',
        title: reason,
        emoji: '📝',
        category: 'adjust',
        stars: actual,
        dateKey: formatDateKey(),
        timestamp: Date.now()
      });
      playTone('soft');
      showToast(`已扣除 ${kid.name} -${actual} ⭐`, 'warn');
    }
    document.getElementById('adjust-reason').value = '';
    saveState();
    renderAll();
  }

  document.getElementById('adjust-add-btn').addEventListener('click', () => handleManualAdjust(1));
  document.getElementById('adjust-sub-btn').addEventListener('click', () => handleManualAdjust(-1));

  // Settings Toggles
  document.getElementById('setting-approval-mode').addEventListener('change', (e) => {
    state.settings.approvalMode = e.target.checked;
    saveState();
    renderHomeTab();
    showToast(e.target.checked ? '已开启确认模式：自写表现需家长审核' : '已切换为自主模式：宝贝可直接记录', 'success');
  });

  document.getElementById('setting-sound').addEventListener('change', (e) => {
    state.settings.soundEnabled = e.target.checked;
    saveState();
    renderHeader();
  });

  document.getElementById('setting-pin-enabled').addEventListener('change', (e) => {
    state.settings.pinEnabled = e.target.checked;
    saveState();
    renderParentTab();
    showToast(e.target.checked ? '已开启家长区密码锁' : '已关闭家长区密码锁', 'default', null, 1800);
  });

  document.getElementById('change-pin-btn').addEventListener('click', () => {
    openModal({
      title: '修改家长密码',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="new-pin-input">请输入新的 4 位数字密码</label>
          <input type="text" id="new-pin-input" class="input" inputmode="numeric" maxlength="4" placeholder="例如：2026" />
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存密码',
          className: 'btn primary',
          onClick: (c) => {
            const val = document.getElementById('new-pin-input').value.trim();
            if (!/^\d{4}$/.test(val)) {
              showToast('密码必须是 4 位纯数字哦', 'warn', null, 2000);
              return;
            }
            state.settings.pinCode = val;
            saveState();
            c();
            showToast('家长密码修改成功 🔐', 'success');
          }
        }
      ]
    });
  });

  // Backup Export / Import / Sync Code (UTF-8 safe Base64)
  function encodeBackupCode(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return 'STARV1:' + btoa(bin);
  }

  function decodeBackupCode(code) {
    const cleaned = String(code || '').trim().replace(/^STARV1:/, '');
    const bin = atob(cleaned);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  document.getElementById('export-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `闪闪星星屋备份_${formatDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('已导出备份文件，请妥善保存 📦', 'success');
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        state = normalizeState(parsed);
        saveState();
        parentUnlocked = true;
        renderAll();
        showToast('备份文件导入成功！🎉', 'success');
      } catch {
        showToast('文件格式不对，导入失败', 'warn');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('copy-code-btn').addEventListener('click', async () => {
    const code = encodeBackupCode(state);
    try {
      await navigator.clipboard.writeText(code);
      showToast('已复制同步口令！可直接发到微信保存 📋', 'success');
    } catch {
      openModal({
        title: '复制同步口令',
        bodyHtml: `
          <p class="muted-text" style="margin-bottom:8px;">长按全选下方口令并复制，发到新设备即可恢复所有数据：</p>
          <textarea class="textarea" rows="5" readonly>${escapeHtml(code)}</textarea>
        `,
        footerButtons: [{ label: '关闭', className: 'btn primary', onClick: (c) => c() }]
      });
    }
  });

  document.getElementById('import-code-btn').addEventListener('click', () => {
    openModal({
      title: '粘贴同步口令恢复',
      bodyHtml: `
        <p class="muted-text" style="margin-bottom:8px;">粘贴之前复制的「STARV1:...」同步口令，恢复后会覆盖当前设备数据：</p>
        <textarea class="textarea" id="sync-code-input" rows="5" placeholder="粘贴 STARV1: 开头的口令..."></textarea>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '立即恢复',
          className: 'btn primary',
          onClick: (c) => {
            try {
              const raw = document.getElementById('sync-code-input').value;
              const parsed = decodeBackupCode(raw);
              state = normalizeState(parsed);
              saveState();
              parentUnlocked = true;
              c();
              renderAll();
              showToast('口令恢复成功！🎉', 'success');
            } catch {
              showToast('口令无效或不完整，请检查后重试', 'warn');
            }
          }
        }
      ]
    });
  });

  // Reset / Clear
  document.getElementById('reset-demo-btn').addEventListener('click', () => {
    openModal({
      title: '恢复示例任务与奖励',
      bodyHtml: '<p>这会把当前宝贝的任务和奖励恢复为默认推荐清单（<strong>不会删除</strong>已获得的星星、记录和兑换券）。</p>',
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '确定恢复',
          className: 'btn primary',
          onClick: (c) => {
            const kid = getActiveKid();
            kid.tasks = defaultTasks();
            kid.rewards = defaultRewards();
            saveState();
            c();
            renderAll();
            showToast('已恢复默认任务与奖励清单', 'success');
          }
        }
      ]
    });
  });

  document.getElementById('clear-all-btn').addEventListener('click', () => {
    openModal({
      title: '⚠️ 清空所有数据',
      bodyHtml: '<p>确定要清空所有宝贝的星星、任务、记录和兑换券吗？建议先点击「导出备份文件」保存一份。</p>',
      footerButtons: [
        { label: '先不了', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '确定清空',
          className: 'btn danger',
          onClick: (c) => {
            state = createDefaultState();
            parentUnlocked = true;
            saveState();
            c();
            renderAll();
            showToast('所有数据已重置', 'default');
          }
        }
      ]
    });
  });

  // PWA Install Prompt & Service Worker
  const pwaInstallBtn = document.getElementById('pwa-install-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    pwaInstallBtn.hidden = false;
  });
  pwaInstallBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    pwaInstallBtn.hidden = true;
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  function renderAll() {
    renderHeader();
    if (currentTab === 'home') renderHomeTab();
    if (currentTab === 'rewards') renderRewardsTab();
    if (currentTab === 'growth') renderGrowthTab();
    if (currentTab === 'parent') renderParentTab();
  }

  // Initial Render
  renderAll();
})();
