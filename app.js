/* ==========================================================================
   拾光小屋 · GrowHub — Multi-Tenant Supabase Cloud Application
   Zero hardcoded demo data · Real-time Supabase DB & Auth · PWA
   ========================================================================== */

(() => {
  'use strict';

  const SUPABASE_URL = 'https://qnflofhhzqhphvkoclzv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_QP5LwdsjnjwerCXi3ID8ag_zf_4SAtk';

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  // Secondary non-persisting client so Super Admin can create Student/Teacher Auth accounts without logging out
  const sbCreator = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  const BOOK_THEMES = ['amber', 'sky', 'mint', 'coral', 'lavender', 'indigo'];
  const BOOK_THEME_COLORS = {
    amber: 'linear-gradient(135deg, #f6ad3c, #d97914)',
    sky: 'linear-gradient(135deg, #4b9ef2, #2b6cb8)',
    mint: 'linear-gradient(135deg, #32b68b, #1d7f60)',
    coral: 'linear-gradient(135deg, #ef7187, #c24259)',
    lavender: 'linear-gradient(135deg, #9579eb, #6649c0)',
    indigo: 'linear-gradient(135deg, #4c6895, #2b4062)'
  };
  const BOOK_EMOJIS = ['🌻', '⭐', '🌱', '📘', '📗', '📙', '📕', '🚀', '🎨', '🦄'];
  const STUDENT_AVATARS = ['🐻', '🐰', '🐼', '🦊', '🐱', '🐶', '🦄', '🦁', '🐨', '🐯', '🐸', '🐧', '🦖', '🦋'];
  const TEACHER_AVATARS = ['👩‍🏫', '👨‍🏫', '🧑‍🏫', '🦉', '🌟', '🎓'];
  const TASK_EMOJIS = ['✏️', '📖', '🙋', '🎨', '🎹', '🔢', '🗣️', '🧹', '🧸', '⚽', '💧', '🤝', '😊', '⭐', '🏆'];
  const GIFT_EMOJIS = ['🎁', '📚', '🍦', '📺', '🎨', '🎟️', '🧸', '🍕', '🧁', '🎡', '🏅', '✏️'];

  const LEVELS = [
    { level: 1, title: '拾光小萌芽', min: 0 },
    { level: 2, title: '星光小达人', min: 20 },
    { level: 3, title: '成长小能手', min: 50 },
    { level: 4, title: '阳光小队长', min: 100 },
    { level: 5, title: '荣耀小英雄', min: 180 },
    { level: 6, title: '闪耀领航星', min: 300 }
  ];

  // Runtime App State (hydrated from Supabase!)
  const state = {
    publicOrgs: [],
    org: null,           // { id, name, slug, management_mode }
    books: [],
    subjects: [],
    teachers: [],        // { id, full_name, avatar_url, teacher_code, role, subject_ids }
    students: [],        // { id, student_code, display_name, avatar_url, book_id, star_balance, total_earned }
    behaviorOptions: [],
    gifts: [],
    challenges: [],
    behaviorRecords: [],
    redemptions: [],
    challengeSubmissions: []
  };

  let sessionUser = null;
  let myMembership = null; // { organization_id, role: 'super_admin'|'teacher'|'student' }
  let currentView = 'org-gate';
  let prevView = 'org-gate';
  let activeBookId = null;
  let studentTab = 'record';
  let adminTab = 'inbox';
  let selectedRecordGroupId = null;
  let giftFilter = 'all';
  let stHistoryFilter = 'all';
  let adminInboxScope = 'mine';
  let adminTaskFilter = 'all';
  let adminStudentBookFilter = 'all';
  let lbBookFilter = 'all';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedDateKey = formatDateKey();

  // Utilities
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isImageVal(val) {
    return typeof val === 'string' && (val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://'));
  }

  function renderAvatarHtml(val, fallback = '🐻') {
    if (isImageVal(val)) return `<img src="${escapeHtml(val)}" alt="" />`;
    return escapeHtml(val || fallback);
  }

  function pinToAuthPassword(pin) {
    const clean = String(pin || '').trim();
    return clean.length >= 6 ? clean : `gh_pin_${clean}`;
  }

  function formatDateKey(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDateTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getBook(id) { return state.books.find((b) => b.id === id); }
  function getSubject(id) { return state.subjects.find((s) => s.id === id); }
  function getTeacher(id) { return state.teachers.find((t) => t.id === id); }
  function getStudent(id) { return state.students.find((s) => s.id === id); }
  function getGift(id) { return state.gifts.find((g) => g.id === id); }
  function getChallenge(id) { return state.challenges.find((c) => c.id === id); }

  function getLevelInfo(total) {
    let cur = LEVELS[0], next = null;
    for (let i = 0; i < LEVELS.length; i++) {
      if ((total || 0) >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
    }
    if (!next) return { cur, next: null, pct: 100, needed: 0 };
    const pct = Math.min(100, Math.round((((total || 0) - cur.min) / (next.min - cur.min)) * 100));
    return { cur, next, pct, needed: Math.max(0, next.min - (total || 0)) };
  }

  function calcStreak(records = []) {
    const days = new Set(records.filter((r) => r.status === 'approved').map((r) => formatDateKey(r.created_at)));
    if (!days.size) return 0;
    const d = new Date();
    if (!days.has(formatDateKey(d))) {
      d.setDate(d.getDate() - 1);
      if (!days.has(formatDateKey(d))) return 0;
    }
    let n = 0;
    while (days.has(formatDateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function formatTargetLabel(ownerType, teacherId, subjectId) {
    if (ownerType === 'all') return '发给：全体老师';
    if (ownerType === 'teacher') {
      const t = getTeacher(teacherId);
      return t ? `仅发给：${t.full_name}` : '仅发给：指定老师';
    }
    if (ownerType === 'subject') {
      const s = getSubject(subjectId);
      return s ? `科目：${s.name}老师` : '科目老师';
    }
    return '全体老师';
  }

  function compressImageFile(file, maxDim = 360, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('invalid'));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) { height = Math.round((height * maxDim) / width); width = maxDim; }
            else { width = Math.round((width * maxDim) / height); height = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('img'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('read'));
      reader.readAsDataURL(file);
    });
  }

  // Toast, Confetti, Modal, Lightbox
  const toastBox = document.getElementById('toast-container');
  function showToast(msg, type = 'default', ms = 3000) {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    toastBox.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.2s'; setTimeout(() => el.remove(), 220); }, ms);
  }

  const cCanvas = document.getElementById('confetti-canvas');
  const cCtx = cCanvas.getContext('2d');
  let pieces = [], cRaf = null;
  function resizeConfetti() { cCanvas.width = window.innerWidth; cCanvas.height = window.innerHeight; }
  window.addEventListener('resize', resizeConfetti); resizeConfetti();
  function burstConfetti(count = 36) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cols = ['#f6b33c', '#ee6c82', '#2ba57e', '#4a95e8', '#8a6ee8'];
    for (let i = 0; i < count; i++) {
      pieces.push({ x: window.innerWidth / 2, y: window.innerHeight * 0.35, vx: (Math.random() - 0.5) * 12, vy: -4 - Math.random() * 7, size: 6 + Math.random() * 5, col: cols[i % cols.length], rot: Math.random() * 360, vrot: (Math.random() - 0.5) * 12, a: 1 });
    }
    if (!cRaf) tickConfetti();
  }
  function tickConfetti() {
    cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    pieces = pieces.filter((p) => p.a > 0.05 && p.y < cCanvas.height + 20);
    pieces.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.26; p.rot += p.vrot; p.a -= 0.015;
      cCtx.save(); cCtx.globalAlpha = p.a; cCtx.translate(p.x, p.y); cCtx.rotate((p.rot * Math.PI) / 180);
      cCtx.fillStyle = p.col; cCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65); cCtx.restore();
    });
    cRaf = pieces.length ? requestAnimationFrame(tickConfetti) : null;
  }

  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalFooter = document.getElementById('modal-footer');
  function openModal({ title, bodyHtml, footerButtons = [] }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalFooter.innerHTML = '';
    footerButtons.forEach(({ label, className = 'btn ghost', onClick }) => {
      const b = document.createElement('button');
      b.className = className; b.textContent = label;
      b.addEventListener('click', () => onClick && onClick(closeModal));
      modalFooter.appendChild(b);
    });
    modalBackdrop.hidden = false;
  }
  function closeModal() { modalBackdrop.hidden = true; modalBody.innerHTML = ''; modalFooter.innerHTML = ''; }
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  const lightbox = document.getElementById('lightbox-backdrop');
  const lightboxImg = document.getElementById('lightbox-img');
  function showLightbox(src) { if (src) { lightboxImg.src = src; lightbox.hidden = false; } }
  document.getElementById('lightbox-close-btn').addEventListener('click', () => { lightbox.hidden = true; });
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.hidden = true; });

  // ==================== SUPABASE DATA LOADERS ====================
  async function loadPublicOrgs() {
    const { data, error } = await sb.rpc('list_public_orgs');
    if (!error && Array.isArray(data)) state.publicOrgs = data;
  }

  async function loadOrgPortalBySlug(slug) {
    const { data, error } = await sb.rpc('get_org_public_portal', { p_slug: slug });
    if (error || !data) {
      showToast('找不到该机构代号，请检查或重新选择', 'warn');
      return false;
    }
    state.org = data.organization;
    state.books = data.books || [];
    state.subjects = data.subjects || [];
    state.teachers = data.teachers || [];
    state.students = data.students || [];
    localStorage.setItem('growhub_last_org_slug', state.org.slug);
    const url = new URL(location.href);
    url.searchParams.set('org', state.org.slug);
    history.replaceState({}, '', url);
    return true;
  }

  async function loadAuthenticatedOrgData() {
    if (!state.org || !sessionUser) return;
    const orgId = state.org.id;

    // Refresh public portal summaries + authenticated tables in parallel
    await loadOrgPortalBySlug(state.org.slug);

    const [optsRes, giftsRes, chalRes, behRes, redRes, subRes] = await Promise.all([
      sb.from('behavior_options').select('*').eq('organization_id', orgId).eq('is_active', true).order('created_at'),
      sb.from('reward_items').select('*').eq('organization_id', orgId).eq('is_active', true).order('created_at'),
      sb.from('challenge_tasks').select('*').eq('organization_id', orgId).eq('is_active', true).order('created_at', { ascending: false }),
      sb.from('behavior_records').select('*').eq('organization_id', orgId).order('created_at', { ascending: false }).limit(120),
      sb.from('redemptions').select('*').eq('organization_id', orgId).order('created_at', { ascending: false }).limit(120),
      sb.from('challenge_submissions').select('*').eq('organization_id', orgId).order('created_at', { ascending: false }).limit(120)
    ]);

    state.behaviorOptions = optsRes.data || [];
    state.gifts = giftsRes.data || [];
    state.challenges = chalRes.data || [];
    state.behaviorRecords = behRes.data || [];
    state.redemptions = redRes.data || [];
    state.challengeSubmissions = subRes.data || [];
  }

  async function refreshCurrentSession() {
    const { data: { session } } = await sb.auth.getSession();
    sessionUser = session?.user || null;
    if (!sessionUser) { myMembership = null; return; }

    const { data: memRows } = await sb.rpc('get_my_membership');
    const row = Array.isArray(memRows) ? memRows[0] : memRows;
    myMembership = row || null;
  }

  // ==================== NAVIGATION ====================
  function navigateTo(view) {
    if (view !== 'search' && currentView !== view) prevView = currentView;
    currentView = view;
    document.querySelectorAll('.page-view').forEach((el) => el.classList.toggle('active', el.id === `view-${view}`));

    const loggedIn = Boolean(sessionUser && myMembership && (view === 'student' || view === 'admin' || (view === 'search' && myMembership)));
    document.getElementById('header-search-btn').hidden = !loggedIn;
    document.getElementById('header-logout-btn').hidden = !loggedIn;
    document.getElementById('header-switch-org-btn').hidden = view === 'org-gate' || loggedIn;
    document.body.classList.toggle('has-bottom-nav', view === 'student' || view === 'admin');

    if (view === 'org-gate') {
      document.getElementById('header-subtitle').textContent = '多机构云端成长平台';
      renderOrgGate();
    } else if (view === 'landing') {
      document.getElementById('header-subtitle').textContent = state.org?.name || '机构主页';
      renderLanding();
    } else if (view === 'book') {
      renderBookView();
    } else if (view === 'search') {
      document.getElementById('header-subtitle').textContent = '搜索学生名字或 ID';
      renderSearchView();
      setTimeout(() => document.getElementById('global-search-input').focus(), 60);
    } else if (view === 'student') {
      const me = getStudent(sessionUser?.id);
      document.getElementById('header-subtitle').textContent = me ? `${state.org?.name} · ${me.display_name}` : '学生中心';
      renderStudentView();
    } else if (view === 'admin') {
      const tc = getTeacher(sessionUser?.id);
      document.getElementById('header-subtitle').textContent = tc ? `${state.org?.name} · ${tc.full_name}` : '管理工作台';
      renderAdminView();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.getElementById('brand-logo-btn').addEventListener('click', () => {
    if (sessionUser && myMembership?.role === 'student') navigateTo('student');
    else if (sessionUser && (myMembership?.role === 'teacher' || myMembership?.role === 'super_admin')) navigateTo('admin');
    else if (state.org) navigateTo('landing');
    else navigateTo('org-gate');
  });

  document.getElementById('header-switch-org-btn').addEventListener('click', () => {
    state.org = null;
    const url = new URL(location.href);
    url.searchParams.delete('org');
    history.replaceState({}, '', url);
    navigateTo('org-gate');
  });

  document.getElementById('header-search-btn').addEventListener('click', () => {
    document.getElementById('global-search-input').value = '';
    document.getElementById('global-search-clear').hidden = true;
    navigateTo('search');
  });

  document.getElementById('header-logout-btn').addEventListener('click', async () => {
    await sb.auth.signOut();
    sessionUser = null;
    myMembership = null;
    selectedRecordGroupId = null;
    navigateTo(state.org ? 'landing' : 'org-gate');
    showToast('已安全退出登录', 'default', 1800);
  });

  // ==================== VIEW 0: INSTITUTION GATE & ADMIN REGISTRATION ====================
  document.getElementById('org-auth-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-orgauth]');
    if (!btn) return;
    const mode = btn.dataset.orgauth;
    document.querySelectorAll('#org-auth-switch .filter-pill').forEach((p) => p.classList.toggle('active', p === btn));
    document.getElementById('org-register-form').hidden = mode !== 'register';
    document.getElementById('org-login-form').hidden = mode !== 'login';
  });

  document.getElementById('reg-org-submit-btn').addEventListener('click', async () => {
    const orgName = document.getElementById('reg-org-name').value.trim();
    const adminName = document.getElementById('reg-admin-name').value.trim();
    const email = document.getElementById('reg-admin-email').value.trim();
    const password = document.getElementById('reg-admin-pass').value;

    if (!orgName || !adminName || !email || password.length < 6) {
      showToast('请完整填写机构名称、管理员姓名、邮箱和至少 6 位密码', 'warn');
      return;
    }

    const btn = document.getElementById('reg-org-submit-btn');
    btn.disabled = true; btn.textContent = '正在创建机构...';
    try {
      let { data: signUpData, error: signErr } = await sb.auth.signUp({ email, password });
      if (signErr) throw signErr;

      if (!signUpData.session) {
        // Check if auto-confirm is off
        showToast('注册邮件已发送，请去邮箱点击确认后，使用「已有管理员登录」即可自动建校！', 'success', 5000);
        localStorage.setItem('growhub_pending_org', JSON.stringify({ orgName, adminName, email }));
        return;
      }

      sessionUser = signUpData.user;
      const { data: orgRes, error: orgErr } = await sb.rpc('register_organization', {
        p_org_name: orgName,
        p_admin_name: adminName,
        p_email: email
      });
      if (orgErr) throw orgErr;

      await refreshCurrentSession();
      await loadOrgPortalBySlug(orgRes.slug);
      await loadAuthenticatedOrgData();
      adminTab = 'books';
      navigateTo('admin');
      burstConfetti(42);
      showToast(`🎉 机构「${orgName}」创建成功！现在可以自由添加书本、科目、老师和学生啦`, 'success', 4200);
    } catch (err) {
      showToast(`注册失败：${err.message || '请检查邮箱格式或密码'}`, 'warn', 4000);
    } finally {
      btn.disabled = false; btn.textContent = '🚀 立即注册机构并进入后台';
    }
  });

  async function handleAdminEmailLogin() {
    const email = document.getElementById('login-admin-email').value.trim();
    const password = document.getElementById('login-admin-pass').value;
    if (!email || !password) { showToast('请输入邮箱和密码', 'warn'); return; }

    const btn = document.getElementById('login-admin-submit-btn');
    btn.disabled = true; btn.textContent = '正在登录...';
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      sessionUser = data.user;

      // Finish pending org if email confirmation just completed
      const pendingRaw = localStorage.getItem('growhub_pending_org');
      await refreshCurrentSession();
      if (!myMembership && pendingRaw) {
        const pending = JSON.parse(pendingRaw);
        const { data: orgRes, error: orgErr } = await sb.rpc('register_organization', {
          p_org_name: pending.orgName, p_admin_name: pending.adminName, p_email: pending.email
        });
        if (!orgErr && orgRes) {
          localStorage.removeItem('growhub_pending_org');
          await refreshCurrentSession();
        }
      }

      if (!myMembership) {
        showToast('此账号尚未关联任何机构，请先注册机构', 'warn');
        return;
      }

      await loadPublicOrgs();
      const myOrg = state.publicOrgs.find((o) => o.id === myMembership.organization_id);
      if (myOrg) await loadOrgPortalBySlug(myOrg.slug);
      await loadAuthenticatedOrgData();

      if (myMembership.role === 'student') navigateTo('student');
      else { adminTab = 'inbox'; navigateTo('admin'); }
      showToast('登录成功！欢迎回来 ✨', 'success');
    } catch (err) {
      showToast(`登录失败：${err.message || '邮箱或密码错误'}`, 'warn');
    } finally {
      btn.disabled = false; btn.textContent = '🔓 登录并进入我的机构后台';
    }
  }

  document.getElementById('login-admin-submit-btn').addEventListener('click', handleAdminEmailLogin);
  document.getElementById('login-admin-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleAdminEmailLogin(); }
  });

  async function renderOrgGate() {
    await loadPublicOrgs();
    const wrap = document.getElementById('public-orgs-list');
    if (state.publicOrgs.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🏫</div><div>暂无已入驻机构，快来注册第一个吧！</div></div>';
      return;
    }
    wrap.innerHTML = state.publicOrgs.map((o) => `
      <button class="org-card" data-enter-org="${escapeHtml(o.slug)}">
        <div>
          <div class="org-card-title">🏫 ${escapeHtml(o.name)}</div>
          <div class="org-card-slug">代号：${escapeHtml(o.slug)}</div>
        </div>
        <span class="btn ghost xs">进入 ›</span>
      </button>
    `).join('');
    wrap.querySelectorAll('[data-enter-org]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (await loadOrgPortalBySlug(b.dataset.enterOrg)) navigateTo('landing');
      });
    });
  }

  document.getElementById('org-slug-go-btn').addEventListener('click', async () => {
    const slug = document.getElementById('org-slug-input').value.trim();
    if (!slug) { showToast('请输入机构代号', 'warn'); return; }
    if (await loadOrgPortalBySlug(slug)) navigateTo('landing');
  });

  // ==================== VIEW 1: LANDING (Books -> Admin -> Leaderboard) ====================
  function renderLanding() {
    document.getElementById('landing-org-badge').textContent = `🏫 ${state.org?.name || '机构主页'}`;
    document.getElementById('landing-org-title').textContent = state.org?.name || '拾光小屋';

    const shelf = document.getElementById('bookshelf-grid');
    if (state.books.length === 0) {
      shelf.innerHTML = '<div class="empty-state"><div class="empty-icon">📚</div><div>机构尚未创建书本，请管理员登录后在「书本学生」里新增</div></div>';
    } else {
      shelf.innerHTML = state.books.map((b) => {
        const count = state.students.filter((s) => s.book_id === b.id).length;
        return `
          <button class="book-tile theme-${escapeHtml(b.theme || 'sky')}" data-open-book="${escapeHtml(b.id)}">
            <div class="book-tile-emoji">${escapeHtml(b.emoji || '📘')}</div>
            <div>
              <div class="book-tile-name">${escapeHtml(b.name)}</div>
              <div class="book-tile-meta">🪪 ${count} 位学生 · 点击翻开</div>
            </div>
          </button>
        `;
      }).join('');
      shelf.querySelectorAll('[data-open-book]').forEach((btn) => {
        btn.addEventListener('click', () => openBookWithAnimation(btn.dataset.openBook));
      });
    }

    // Leaderboard (strictly LAST)
    const filterSel = document.getElementById('leaderboard-book-filter');
    filterSel.innerHTML = '<option value="all">全部书本</option>' +
      state.books.map((b) => `<option value="${escapeHtml(b.id)}" ${lbBookFilter === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('');

    const list = state.students
      .filter((s) => lbBookFilter === 'all' || s.book_id === lbBookFilter)
      .slice()
      .sort((a, b) => (b.star_balance - a.star_balance) || (b.total_earned - a.total_earned))
      .slice(0, 12);

    const lbWrap = document.getElementById('leaderboard-list');
    if (list.length === 0) {
      lbWrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><div>暂无学生排行</div></div>';
      return;
    }

    lbWrap.innerHTML = list.map((s, idx) => {
      const rank = idx + 1;
      const rankLabel = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;
      const bk = getBook(s.book_id);
      return `
        <div class="lb-row ${rank <= 3 ? `rank-${rank}` : ''}">
          <div class="lb-rank">${rankLabel}</div>
          <div class="lb-avatar">${renderAvatarHtml(s.avatar_url, '🐻')}</div>
          <div class="lb-info">
            <div class="lb-name">${escapeHtml(s.display_name)} <span class="mini-id-code" style="margin-left:4px;">${escapeHtml(s.student_code)}</span></div>
            <div class="lb-meta">${escapeHtml(bk?.name || '未分书本')} · 累计 ${s.total_earned || 0} ⭐</div>
          </div>
          <div class="lb-score">⭐ ${s.star_balance || 0}</div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('copy-org-link-btn').addEventListener('click', async () => {
    const shareUrl = `${location.origin}${location.pathname}?org=${encodeURIComponent(state.org?.slug || '')}`;
    try { await navigator.clipboard.writeText(shareUrl); showToast('已复制机构专属链接！发给老师和学生即可直接进入 📋', 'success'); }
    catch { showToast(shareUrl, 'default', 4500); }
  });

  document.getElementById('leaderboard-book-filter').addEventListener('change', (e) => {
    lbBookFilter = e.target.value; renderLanding();
  });

  function openBookWithAnimation(bookId) {
    const book = getBook(bookId);
    if (!book) return;
    activeBookId = bookId;
    const overlay = document.getElementById('book-anim-overlay');
    const book3d = document.getElementById('book-3d');
    const cover = document.getElementById('book-anim-cover');
    document.getElementById('book-anim-icon').textContent = book.emoji || '📘';
    document.getElementById('book-anim-name').textContent = book.name;
    document.getElementById('book-anim-inner-title').textContent = book.name;
    cover.style.background = BOOK_THEME_COLORS[book.theme] || BOOK_THEME_COLORS.sky;

    book3d.classList.remove('opening');
    overlay.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => book3d.classList.add('opening')));

    setTimeout(() => {
      document.getElementById('book-search-input').value = '';
      document.getElementById('book-search-clear').hidden = true;
      navigateTo('book');
      setTimeout(() => { overlay.hidden = true; book3d.classList.remove('opening'); }, 140);
    }, 640);
  }

  // ==================== VIEW 2: INSIDE A BOOK & SEARCH ====================
  document.getElementById('back-to-shelf-btn').addEventListener('click', () => navigateTo('landing'));

  function renderStudentCardTile(s, actionText = '🔐 点击登录') {
    const bk = getBook(s.book_id);
    const lv = getLevelInfo(s.total_earned);
    const stripeColor = BOOK_THEME_COLORS[bk?.theme] || BOOK_THEME_COLORS.amber;
    return `
      <button class="mini-id-card" data-pick-student="${escapeHtml(s.id)}">
        <div class="mini-id-stripe" style="background:${stripeColor};"></div>
        <div class="mini-id-body">
          <div class="mini-id-top">
            <span>拾光小屋学生卡</span>
            <span>${escapeHtml(bk?.name || '未分组')}</span>
          </div>
          <div class="mini-id-row">
            <div class="mini-id-avatar">${renderAvatarHtml(s.avatar_url, '🐻')}</div>
            <div class="mini-id-info">
              <div class="mini-id-name">${escapeHtml(s.display_name)}</div>
              <div class="mini-id-code">ID: ${escapeHtml(s.student_code)}</div>
              <div class="muted-text" style="font-size:11.5px;">Lv.${lv.cur.level} ${escapeHtml(lv.cur.title)}</div>
            </div>
          </div>
          <div class="mini-id-stats">
            <span class="mini-id-stars">⭐ ${s.star_balance || 0} 颗星</span>
            <span class="mini-id-action">${actionText}</span>
          </div>
        </div>
      </button>
    `;
  }

  function renderBookView() {
    const book = getBook(activeBookId) || state.books[0];
    if (!book) { navigateTo('landing'); return; }
    document.getElementById('header-subtitle').textContent = book.name;
    document.getElementById('book-open-tag').textContent = book.name;
    document.getElementById('book-open-icon').textContent = book.emoji || '📘';
    document.getElementById('book-open-title').textContent = book.name;
    document.getElementById('book-open-desc').textContent = book.description || '点击你的学生卡，输入密码即可登录';
    document.getElementById('book-open-banner').style.background = BOOK_THEME_COLORS[book.theme] || BOOK_THEME_COLORS.sky;

    const q = document.getElementById('book-search-input').value.trim().toLowerCase();
    document.getElementById('book-search-clear').hidden = !q;

    const list = state.students.filter((s) => {
      if (s.book_id !== book.id) return false;
      if (!q) return true;
      return s.display_name.toLowerCase().includes(q) || s.student_code.toLowerCase().includes(q);
    });

    const grid = document.getElementById('book-students-grid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><div>${q ? '没有找到匹配的学生名字或 ID' : '这本书里还没有学生，请超级管理员在后台添加'}</div></div>`;
      return;
    }
    grid.innerHTML = list.map((s) => renderStudentCardTile(s, '🔐 登录学生卡')).join('');
    grid.querySelectorAll('[data-pick-student]').forEach((b) => b.addEventListener('click', () => openStudentLockModal(b.dataset.pickStudent)));
  }

  document.getElementById('book-search-input').addEventListener('input', renderBookView);
  document.getElementById('book-search-clear').addEventListener('click', () => {
    document.getElementById('book-search-input').value = ''; renderBookView();
  });

  // ==================== VIEW 3: DEDICATED SEARCH PAGE ====================
  document.getElementById('search-back-btn').addEventListener('click', () => {
    navigateTo(prevView && prevView !== 'search' ? prevView : 'landing');
  });

  function renderSearchView() {
    const input = document.getElementById('global-search-input');
    const q = input.value.trim().toLowerCase();
    document.getElementById('global-search-clear').hidden = !q;
    document.getElementById('search-default-hint').textContent = q ? `正在搜索：「${input.value.trim()}」` : '请搜索学生名字/ID';

    const list = q
      ? state.students.filter((s) => s.display_name.toLowerCase().includes(q) || s.student_code.toLowerCase().includes(q))
      : state.students;

    const wrap = document.getElementById('global-search-results');
    if (list.length === 0) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🙈</div><div>没有找到「${escapeHtml(input.value.trim())}」</div></div>`;
      return;
    }
    const isSuper = myMembership?.role === 'super_admin';
    wrap.innerHTML = list.map((s) => renderStudentCardTile(s, isSuper ? '👁️ 查看/奖惩' : '🔐 切换登录')).join('');
    wrap.querySelectorAll('[data-pick-student]').forEach((b) => {
      b.addEventListener('click', () => {
        if (isSuper) openQuickAdjustModal(b.dataset.pickStudent);
        else openStudentLockModal(b.dataset.pickStudent);
      });
    });
  }

  document.getElementById('global-search-input').addEventListener('input', renderSearchView);
  document.getElementById('global-search-input').addEventListener('focus', () => {
    if (!document.getElementById('global-search-input').value.trim()) {
      document.getElementById('search-default-hint').textContent = '请搜索学生名字/ID';
    }
  });
  document.getElementById('global-search-clear').addEventListener('click', () => {
    document.getElementById('global-search-input').value = '';
    renderSearchView();
    document.getElementById('global-search-input').focus();
  });

  function openQuickAdjustModal(studentId) {
    const st = getStudent(studentId);
    if (!st) return;
    openModal({
      title: `🪪 ${st.display_name}（${st.student_code}）`,
      bodyHtml: `
        <div style="text-align:center;margin-bottom:10px;">
          <div class="mini-id-avatar" style="margin:0 auto 6px;">${renderAvatarHtml(st.avatar_url, '🐻')}</div>
          <div>当前可用星星：<strong>⭐ ${st.star_balance}</strong></div>
        </div>
        <div class="form-group"><label class="form-label">原因</label><input id="qa-reason" class="input" placeholder="例如：超级管理员特别表扬" /></div>
        <div class="form-group"><label class="form-label">星星数</label><input id="qa-stars" type="number" class="input" value="3" min="1" max="100" /></div>
      `,
      footerButtons: [
        { label: '关闭', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '－ 扣除', className: 'btn coral', onClick: async (c) => {
            const amt = Math.max(1, Number(document.getElementById('qa-stars').value) || 1);
            const reason = document.getElementById('qa-reason').value.trim();
            const { error } = await sb.rpc('admin_adjust_stars', { p_student_id: st.id, p_delta: -amt, p_reason: reason || null });
            if (error) return showToast(error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderSearchView(); renderAdminBooks(); showToast('已调整星星', 'warn');
          }
        },
        {
          label: '＋ 奖励', className: 'btn mint', onClick: async (c) => {
            const amt = Math.max(1, Number(document.getElementById('qa-stars').value) || 1);
            const reason = document.getElementById('qa-reason').value.trim();
            const { error } = await sb.rpc('admin_adjust_stars', { p_student_id: st.id, p_delta: amt, p_reason: reason || null });
            if (error) return showToast(error.message, 'warn');
            await loadAuthenticatedOrgData(); burstConfetti(28); c(); renderSearchView(); renderAdminBooks(); showToast(`已奖励 +${amt} ⭐`, 'success');
          }
        }
      ]
    });
  }

  // ==================== PADLOCK PASSWORD MODAL (Supabase Auth + Enter Key!) ====================
  const lockModal = document.getElementById('lock-modal');
  const lockVisual = document.getElementById('padlock-visual');
  const lockInput = document.getElementById('padlock-input');
  const lockDots = document.getElementById('padlock-dots');
  const lockError = document.getElementById('lock-error');
  const lockTeacherPicker = document.getElementById('lock-teacher-picker');
  const lockTeacherSelect = document.getElementById('lock-teacher-select');
  let lockContext = null;

  function openStudentLockModal(studentId) {
    const st = getStudent(studentId);
    if (!st) return;
    lockContext = { mode: 'student', userId: st.id };
    document.getElementById('lock-who-avatar').innerHTML = renderAvatarHtml(st.avatar_url, '🐻');
    document.getElementById('lock-modal-title').textContent = `${st.display_name} · 学生卡解锁`;
    document.getElementById('lock-who-sub').textContent = `ID: ${st.student_code} · 输入密码后按 Enter 登录`;
    document.getElementById('lock-hint').textContent = '请输入老师为你设置的登录密码';
    lockTeacherPicker.hidden = true;
    resetLockModal();
  }

  document.getElementById('open-admin-login-btn').addEventListener('click', () => {
    if (state.teachers.length === 0) {
      showToast('此机构暂无老师账号，请从机构入口页用注册邮箱登录', 'warn');
      return;
    }
    lockContext = { mode: 'admin' };
    lockTeacherSelect.innerHTML = state.teachers.map((t) =>
      `<option value="${escapeHtml(t.id)}">${escapeHtml(t.full_name)}（${t.role === 'super_admin' ? '超级管理员' : '老师'}）</option>`
    ).join('');
    document.getElementById('lock-who-avatar').textContent = '🔐';
    document.getElementById('lock-modal-title').textContent = '管理员 / 老师密码锁';
    document.getElementById('lock-who-sub').textContent = '选择账号并输入密码，按 Enter 即可登录';
    document.getElementById('lock-hint').textContent = '请输入你的登录密码';
    lockTeacherPicker.hidden = false;
    resetLockModal();
  });

  function resetLockModal() {
    lockInput.value = ''; lockError.textContent = '';
    lockVisual.classList.remove('unlocked', 'shake');
    updateLockDots();
    lockModal.hidden = false;
    setTimeout(() => lockInput.focus(), 80);
  }

  function updateLockDots() {
    const len = lockInput.value.length;
    lockDots.innerHTML = Array.from({ length: Math.max(4, len) }, (_, i) => `<span class="${i < len ? 'filled' : ''}"></span>`).join('');
  }

  async function submitPadlock() {
    if (!lockContext) return;
    const rawPass = lockInput.value.trim();
    if (!rawPass) { lockError.textContent = '请先输入密码'; return; }

    const targetId = lockContext.mode === 'student' ? lockContext.userId : lockTeacherSelect.value;
    const submitBtn = document.getElementById('lock-submit-btn');
    submitBtn.disabled = true; submitBtn.textContent = '正在验证...';

    try {
      const { data: email, error: idErr } = await sb.rpc('get_login_identifier', { p_user_id: targetId });
      if (idErr || !email) throw new Error('未找到登录账号');

      // Try raw password first (for Super Admin who registered with >=6 char password), then pin-padded password
      let authRes = await sb.auth.signInWithPassword({ email, password: rawPass });
      if (authRes.error && rawPass.length < 6) {
        authRes = await sb.auth.signInWithPassword({ email, password: pinToAuthPassword(rawPass) });
      }
      if (authRes.error) throw new Error('密码不正确，请再试一次');

      lockVisual.classList.add('unlocked');
      sessionUser = authRes.data.user;
      await refreshCurrentSession();
      await loadAuthenticatedOrgData();

      setTimeout(() => {
        lockModal.hidden = true;
        if (myMembership?.role === 'student') {
          studentTab = 'record'; selectedRecordGroupId = null;
          navigateTo('student');
        } else {
          adminTab = 'inbox';
          navigateTo('admin');
        }
        showToast('解锁成功，欢迎进入 ✨', 'success');
      }, 360);
    } catch (err) {
      lockError.textContent = err.message || '密码错误';
      lockInput.value = ''; updateLockDots();
      lockVisual.classList.remove('shake'); void lockVisual.offsetWidth; lockVisual.classList.add('shake');
      lockInput.focus();
    } finally {
      submitBtn.disabled = false; submitBtn.textContent = '🔓 解锁登录（Enter）';
    }
  }

  lockInput.addEventListener('input', () => { lockError.textContent = ''; updateLockDots(); });
  lockInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitPadlock(); } });
  document.getElementById('lock-submit-btn').addEventListener('click', submitPadlock);
  document.getElementById('lock-modal-close').addEventListener('click', () => { lockModal.hidden = true; });
  lockModal.addEventListener('click', (e) => { if (e.target === lockModal) lockModal.hidden = true; });
  document.getElementById('lock-keypad').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-k]'); if (!btn) return;
    const k = btn.dataset.k; lockError.textContent = '';
    if (k === 'clear') lockInput.value = '';
    else if (k === 'back') lockInput.value = lockInput.value.slice(0, -1);
    else if (lockInput.value.length < 16) lockInput.value += k;
    updateLockDots(); lockInput.focus();
  });

  // ==================== VIEW 4: STUDENT PORTAL ====================
  document.querySelectorAll('[data-st-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { studentTab = btn.dataset.stTab; renderStudentView(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  function renderStudentView() {
    const st = getStudent(sessionUser?.id);
    if (!st) { navigateTo('landing'); return; }

    const bk = getBook(st.book_id);
    const lv = getLevelInfo(st.total_earned);
    const myBehaviors = state.behaviorRecords.filter((r) => r.student_id === st.id);

    document.getElementById('id-card-stripe').style.background = BOOK_THEME_COLORS[bk?.theme] || BOOK_THEME_COLORS.amber;
    document.getElementById('sc-book-name').textContent = bk?.name || '未分书本';
    document.getElementById('sc-avatar').innerHTML = renderAvatarHtml(st.avatar_url, '🐻');
    document.getElementById('sc-name').textContent = st.display_name;
    document.getElementById('sc-level').textContent = `Lv.${lv.cur.level} ${lv.cur.title}`;
    document.getElementById('sc-id').textContent = `ID: ${st.student_code}`;
    document.getElementById('sc-streak').textContent = `🔥 ${calcStreak(myBehaviors)} 天`;
    document.getElementById('sc-stars').textContent = st.star_balance || 0;
    document.getElementById('sc-progress-bar').style.width = `${lv.pct}%`;
    document.getElementById('sc-today').textContent = `累计获得 ${st.total_earned || 0} ⭐`;
    document.getElementById('sc-level-next').textContent = lv.next ? `距下一级还差 ${lv.needed} ⭐` : '已达最高荣誉 🎉';

    const myPendingCount =
      state.behaviorRecords.filter((r) => r.student_id === st.id && r.status === 'pending').length +
      state.redemptions.filter((r) => r.student_id === st.id && r.status === 'pending').length +
      state.challengeSubmissions.filter((r) => r.student_id === st.id && r.status === 'pending').length;
    document.getElementById('st-history-dot').hidden = myPendingCount === 0;

    document.querySelectorAll('[data-st-tab]').forEach((b) => b.classList.toggle('active', b.dataset.stTab === studentTab));
    document.querySelectorAll('.st-panel').forEach((p) => { p.hidden = p.id !== `st-tab-${studentTab}`; p.classList.toggle('active', p.id === `st-tab-${studentTab}`); });

    if (studentTab === 'record') renderStudentRecordTab(st);
    if (studentTab === 'gifts') renderStudentGiftsTab(st);
    if (studentTab === 'challenges') renderStudentChallengesTab(st);
    if (studentTab === 'history') renderStudentHistoryTab(st);
    if (studentTab === 'growth') renderStudentGrowthTab(st, myBehaviors);
  }

  // Student Tab 1: 记一笔 (Choose Subject/Teacher FIRST -> Options -> Submit to Teacher for Approval!)
  function renderStudentRecordTab(st) {
    const mode = state.org?.management_mode || 'subject';
    document.getElementById('step-1-title').textContent = mode === 'teacher' ? '先选择老师' : '先选择科目';
    document.getElementById('step-1-hint').textContent = mode === 'teacher'
      ? '选好老师后才会显示选项，提交后需老师审核通过才加星星 ✨'
      : '选好科目后才会显示选项，提交后需老师审核通过才加星星 ✨';

    const groups = mode === 'teacher' ? state.teachers : state.subjects;
    const selWrap = document.getElementById('record-group-selector');
    if (groups.length === 0) {
      selWrap.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><div>机构暂未添加${mode === 'teacher' ? '老师' : '科目'}，请管理员在后台添加</div></div>`;
      document.getElementById('record-step-2-card').hidden = true;
      return;
    }

    selWrap.innerHTML = groups.map((g) => {
      const iconHtml = mode === 'teacher' ? renderAvatarHtml(g.avatar_url, '👩‍🏫') : '📖';
      const name = mode === 'teacher' ? g.full_name : g.name;
      const sub = mode === 'teacher'
        ? ((g.subject_ids || []).map((sid) => getSubject(sid)?.name).filter(Boolean).join('、') || '老师')
        : '点击查看选项';
      return `
        <button class="sel-card ${selectedRecordGroupId === g.id ? 'selected' : ''}" data-group-id="${escapeHtml(g.id)}">
          <span class="sel-card-icon manage-emoji" style="width:36px;height:36px;font-size:20px;">${iconHtml}</span>
          <div>
            <div class="sel-card-name">${escapeHtml(name)}</div>
            <div class="sel-card-sub">${escapeHtml(sub)}</div>
          </div>
        </button>
      `;
    }).join('');
    selWrap.querySelectorAll('[data-group-id]').forEach((b) => b.addEventListener('click', () => {
      selectedRecordGroupId = b.dataset.groupId; renderStudentRecordTab(st);
    }));

    const step2 = document.getElementById('record-step-2-card');
    const resetBtn = document.getElementById('reset-record-step-btn');
    if (!selectedRecordGroupId || !groups.some((g) => g.id === selectedRecordGroupId)) {
      step2.hidden = true; resetBtn.hidden = true; return;
    }
    step2.hidden = false; resetBtn.hidden = false;

    const chosen = groups.find((g) => g.id === selectedRecordGroupId);
    document.getElementById('step-2-title').textContent = `「${mode === 'teacher' ? chosen.full_name : chosen.name}」的表现选项`;

    const opts = state.behaviorOptions.filter((o) =>
      mode === 'teacher' ? o.teacher_id === selectedRecordGroupId : o.subject_id === selectedRecordGroupId
    );
    const grid = document.getElementById('student-task-grid');
    if (opts.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🌟</div><div>此分类暂未预设选项，可在下方自己写一笔提交审核</div></div>';
    } else {
      grid.innerHTML = opts.map((o) => `
        <button class="task-card" data-opt-id="${escapeHtml(o.id)}">
          <div class="task-icon-wrap">${escapeHtml(o.emoji || '⭐')}</div>
          <div class="task-title">${escapeHtml(o.title)}</div>
          <div class="task-reward-pill">参考 +${o.default_stars || 1} ⭐</div>
        </button>
      `).join('');
      grid.querySelectorAll('[data-opt-id]').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        const { error } = await sb.rpc('submit_behavior_option', { p_behavior_option_id: b.dataset.optId, p_note: null, p_evidence_url: null });
        b.disabled = false;
        if (error) { showToast(`提交失败：${error.message}`, 'warn'); return; }
        await loadAuthenticatedOrgData();
        renderStudentView();
        showToast('已提交给老师审核！通过后立即加星星 ✨', 'success');
      }));
    }
  }

  document.getElementById('reset-record-step-btn').addEventListener('click', () => {
    selectedRecordGroupId = null; renderStudentRecordTab(getStudent(sessionUser?.id));
  });

  document.getElementById('open-custom-deed-btn').addEventListener('click', () => {
    if (!selectedRecordGroupId) return;
    const mode = state.org?.management_mode || 'subject';
    const chosen = mode === 'teacher' ? getTeacher(selectedRecordGroupId) : getSubject(selectedRecordGroupId);
    openModal({
      title: `🌈 提交表现给 ${mode === 'teacher' ? chosen?.full_name : chosen?.name}`,
      bodyHtml: `
        <div class="form-group"><label class="form-label">我做了什么棒棒的事？</label><input id="cd-title" class="input" placeholder="例如：今天主动帮同学讲题" maxlength="60" /></div>
        <div class="form-group"><label class="form-label">补充说明（选填）</label><textarea id="cd-note" class="textarea" placeholder="给老师看的小说明..."></textarea></div>
        <p class="muted-text">提示：提交后由老师审核决定加星数量 ✨</p>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '提交老师审核', className: 'btn primary', onClick: async (c) => {
            const title = document.getElementById('cd-title').value.trim();
            if (!title) return showToast('请填写你的表现内容', 'warn');
            const note = document.getElementById('cd-note').value.trim() || null;
            const { error } = await sb.from('behavior_records').insert({
              student_id: sessionUser.id,
              organization_id: state.org.id,
              title,
              category: 'kindness',
              emoji: '🌈',
              stars: null,
              status: 'pending',
              note,
              subject_id: mode === 'subject' ? selectedRecordGroupId : null,
              teacher_id: mode === 'teacher' ? selectedRecordGroupId : null
            });
            if (error) return showToast(`提交失败：${error.message}`, 'warn');
            await loadAuthenticatedOrgData(); c(); renderStudentView();
            showToast('已发给老师审核啦！', 'success');
          }
        }
      ]
    });
  });

  // Student Tab 2: Gifts
  function renderStudentGiftsTab(st) {
    const chipsWrap = document.getElementById('gift-filter-chips');
    const chips = [
      { id: 'all', label: '全部礼物' },
      { id: 'group:all', label: '🌟 全体老师提供' },
      ...state.subjects.map((s) => ({ id: `sub:${s.id}`, label: `📖 ${s.name}` })),
      ...state.teachers.filter((t) => state.gifts.some((g) => g.owner_type === 'teacher' && g.owner_teacher_id === t.id)).map((t) => ({ id: `tc:${t.id}`, label: t.full_name }))
    ];
    chipsWrap.innerHTML = chips.map((c) => `<button class="cat-chip ${giftFilter === c.id ? 'active' : ''}" data-gf="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`).join('');
    chipsWrap.querySelectorAll('[data-gf]').forEach((b) => b.addEventListener('click', () => { giftFilter = b.dataset.gf; renderStudentGiftsTab(st); }));

    const list = state.gifts.filter((g) => {
      if (giftFilter === 'all') return true;
      if (giftFilter === 'group:all') return g.owner_type === 'all';
      if (giftFilter.startsWith('sub:')) return g.owner_subject_id === giftFilter.slice(4);
      if (giftFilter.startsWith('tc:')) return g.owner_type === 'teacher' && g.owner_teacher_id === giftFilter.slice(3);
      return true;
    });

    const okCount = list.filter((g) => (st.star_balance || 0) >= g.points_cost).length;
    document.getElementById('gift-affordable-hint').textContent = okCount > 0 ? `有 ${okCount} 份礼物可兑换！` : '再攒攒星星哦';

    const grid = document.getElementById('student-gift-grid');
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🎁</div><div>暂无礼物，请老师在后台上架</div></div>';
      return;
    }

    grid.innerHTML = list.map((g) => {
      const ok = (st.star_balance || 0) >= g.points_cost;
      const pct = Math.min(100, Math.round(((st.star_balance || 0) / g.points_cost) * 100));
      const badge = g.owner_type === 'all'
        ? '<span class="reward-owner-badge all">全体老师提供</span>'
        : g.owner_type === 'teacher'
          ? `<span class="reward-owner-badge">${escapeHtml(getTeacher(g.owner_teacher_id)?.full_name || '个人老师')}</span>`
          : `<span class="reward-owner-badge">${escapeHtml(getSubject(g.owner_subject_id)?.name || '科目礼物')}</span>`;
      const media = g.image_url ? `<img src="${escapeHtml(g.image_url)}" alt="" />` : `<span class="reward-emoji">${escapeHtml(g.emoji || '🎁')}</span>`;

      return `
        <div class="reward-card ${ok ? 'affordable' : ''}">
          <div class="reward-media" data-preview="${escapeHtml(g.image_url || '')}">${badge}${media}</div>
          <div class="reward-content">
            <div class="reward-title">${escapeHtml(g.name)}</div>
            <div class="reward-desc">${escapeHtml(g.description || '')}</div>
            <div class="reward-cost">⭐ ${g.points_cost} 颗星</div>
            <div class="progress-track"><div class="progress-fill ${ok ? 'mint' : 'coral'}" style="width:${pct}%"></div></div>
            <div class="reward-gap ${ok ? 'ready' : ''}">${ok ? '可以申请兑换啦 ✨' : `还差 ${g.points_cost - (st.star_balance || 0)} 颗星`}</div>
            <button class="btn block sm ${ok ? 'coral' : 'ghost'}" data-req-gift="${escapeHtml(g.id)}" ${ok ? '' : 'disabled'}>${ok ? '申请兑换 🎁' : '继续加油'}</button>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-preview]').forEach((m) => { if (m.dataset.preview) m.addEventListener('click', () => showLightbox(m.dataset.preview)); });
    grid.querySelectorAll('[data-req-gift]').forEach((b) => b.addEventListener('click', () => openGiftRequestModal(st, b.dataset.reqGift)));
  }

  function openGiftRequestModal(st, giftId) {
    const gift = getGift(giftId);
    if (!gift || (st.star_balance || 0) < gift.points_cost) return;
    const targetLabel = formatTargetLabel(gift.owner_type, gift.owner_teacher_id, gift.owner_subject_id);

    openModal({
      title: '🎁 提交礼物兑换申请',
      bodyHtml: `
        <div style="text-align:center;margin-bottom:10px;">
          ${gift.image_url ? `<img src="${escapeHtml(gift.image_url)}" style="width:110px;height:86px;object-fit:cover;border-radius:14px;border:2px solid #eadbc6;" />` : `<div style="font-size:46px;">${escapeHtml(gift.emoji || '🎁')}</div>`}
          <div style="font-size:17px;font-weight:900;margin-top:6px;">${escapeHtml(gift.name)}</div>
          <div style="margin-top:5px;"><span class="target-tag ${gift.owner_type === 'all' ? 'all' : ''}">${escapeHtml(targetLabel)}</span></div>
          <p class="muted-text" style="margin-top:6px;">需要 <strong>⭐ ${gift.points_cost}</strong> 颗星（提交时暂扣，退回自动返还）</p>
        </div>
        <div class="form-group"><label class="form-label">给老师的备注（选填）</label><textarea id="gf-req-note" class="textarea" placeholder="写下你的愿望或颜色偏好..."></textarea></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '确认申请', className: 'btn coral', onClick: async (c) => {
            const note = document.getElementById('gf-req-note').value.trim() || null;
            const { error } = await sb.rpc('request_redemption', { p_reward_id: gift.id, p_quantity: 1, p_student_note: note });
            if (error) return showToast(`申请失败：${error.message}`, 'warn');
            await loadAuthenticatedOrgData();
            burstConfetti(32); c(); studentTab = 'history'; renderStudentView();
            showToast(`已发送给「${targetLabel.replace('发给：', '').replace('仅发给：', '')}」啦！`, 'success');
          }
        }
      ]
    });
  }

  // Student Tab 3: Challenges
  function renderStudentChallengesTab(st) {
    const wrap = document.getElementById('student-challenge-list');
    if (state.challenges.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><div>老师暂时还没有发布挑战任务</div></div>';
      return;
    }

    wrap.innerHTML = state.challenges.map((ch) => {
      const sub = getSubject(ch.subject_id);
      const tc = getTeacher(ch.teacher_id);
      const mySub = state.challengeSubmissions.find((s) => s.challenge_id === ch.id && s.student_id === st.id);
      const statusHtml = mySub
        ? `<span class="status-tag ${mySub.status}">${mySub.status === 'pending' ? '等待老师审核' : mySub.status === 'approved' ? '已领奖 ✓' : '已退回'}</span>`
        : '';

      return `
        <div class="challenge-card">
          <div class="challenge-top">
            <div class="challenge-title">🏆 ${escapeHtml(ch.title)}</div>
            <span class="challenge-date">📅 日期：${escapeHtml(ch.due_on || '长期有效')}</span>
          </div>
          ${ch.requirement ? `<div class="challenge-block"><strong>📋 任务要求：</strong>${escapeHtml(ch.requirement)}</div>` : ''}
          ${ch.evidence_instruction ? `<div class="challenge-block"><strong>📎 提交证据：</strong>${escapeHtml(ch.evidence_instruction)}</div>` : ''}
          ${ch.image_url ? `<img src="${escapeHtml(ch.image_url)}" class="challenge-photo" data-preview="${escapeHtml(ch.image_url)}" alt="挑战配图" />` : ''}
          <div class="challenge-footer">
            <div class="challenge-meta-tags">
              <span class="task-reward-pill">⭐ +${ch.reward_stars}</span>
              ${sub ? `<span class="target-tag">${escapeHtml(sub.name)}</span>` : ''}
              ${tc ? `<span class="target-tag">${escapeHtml(tc.full_name)}发布</span>` : ''}
              ${statusHtml}
            </div>
            <button class="btn primary sm" data-submit-ch="${escapeHtml(ch.id)}" ${mySub && mySub.status === 'approved' ? 'disabled' : ''}>
              ${mySub && mySub.status === 'approved' ? '已完成' : '提交挑战 📤'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
    wrap.querySelectorAll('[data-submit-ch]').forEach((b) => b.addEventListener('click', () => openChallengeSubmitModal(b.dataset.submitCh)));
  }

  function openChallengeSubmitModal(chId) {
    const ch = getChallenge(chId);
    if (!ch) return;
    let evidencePhoto = '';
    openModal({
      title: `🏆 提交挑战：${ch.title}`,
      bodyHtml: `
        ${ch.evidence_instruction ? `<div class="challenge-block" style="margin-top:0;margin-bottom:10px;"><strong>证据说明：</strong>${escapeHtml(ch.evidence_instruction)}</div>` : ''}
        <div class="form-group"><label class="form-label">完成文字说明（选填）</label><textarea id="ch-sub-note" class="textarea" placeholder="写下你的完成情况..."></textarea></div>
        <div class="form-group">
          <label class="form-label">上传证据照片（选填）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="ch-photo-preview">📷</div>
            <label class="btn ghost sm file-label">选择照片<input type="file" id="ch-photo-input" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="ch-photo-clear" hidden>移除</button>
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '提交给老师审核', className: 'btn primary', onClick: async (c) => {
            const note = document.getElementById('ch-sub-note').value.trim() || null;
            const { error } = await sb.rpc('submit_challenge_submission', {
              p_challenge_id: ch.id, p_evidence_url: evidencePhoto || null, p_student_note: note
            });
            if (error) return showToast(`提交失败：${error.message}`, 'warn');
            await loadAuthenticatedOrgData(); c(); renderStudentView();
            showToast('挑战已提交给老师审核！', 'success');
          }
        }
      ]
    });
    document.getElementById('ch-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try { evidencePhoto = await compressImageFile(f); document.getElementById('ch-photo-preview').innerHTML = `<img src="${evidencePhoto}" />`; document.getElementById('ch-photo-clear').hidden = false; }
      catch { showToast('照片处理失败', 'warn'); }
    });
    document.getElementById('ch-photo-clear').addEventListener('click', () => {
      evidencePhoto = ''; document.getElementById('ch-photo-preview').textContent = '📷'; document.getElementById('ch-photo-clear').hidden = true;
    });
  }

  // Student Tab 4: Unified Redemption & Request History Page
  function buildUnifiedRequests() {
    const list = [];
    state.redemptions.forEach((r) => {
      const g = getGift(r.reward_id);
      const st = getStudent(r.student_id);
      list.push({
        uidKey: `red_${r.id}`, rawId: r.id, kind: 'gift',
        studentId: r.student_id, studentName: st?.display_name || '学生', studentCode: st?.student_code || '',
        title: g?.name || '礼物兑换', emoji: g?.emoji || '🎁', photo: g?.image_url || '',
        stars: r.total_cost,
        targetType: g?.owner_type || 'all', targetTeacherId: g?.owner_teacher_id || '', targetSubjectId: g?.owner_subject_id || '',
        status: r.status, studentNote: r.student_note || '', adminNote: r.admin_note || '',
        evidencePhoto: '', handledBy: getTeacher(r.handled_by)?.full_name || '', createdAt: r.created_at
      });
    });
    state.behaviorRecords.forEach((b) => {
      const st = getStudent(b.student_id);
      list.push({
        uidKey: `beh_${b.id}`, rawId: b.id, kind: 'deed',
        studentId: b.student_id, studentName: st?.display_name || '学生', studentCode: st?.student_code || '',
        title: b.title, emoji: b.emoji || '⭐', photo: '',
        stars: b.stars || getBehaviorDefaultStars(b.behavior_option_id) || 2,
        targetType: b.teacher_id ? 'teacher' : (b.subject_id ? 'subject' : 'all'),
        targetTeacherId: b.teacher_id || '', targetSubjectId: b.subject_id || '',
        status: b.status, studentNote: b.note || '', adminNote: b.admin_note || '',
        evidencePhoto: b.evidence_url || '', handledBy: getTeacher(b.reviewed_by)?.full_name || '', createdAt: b.created_at
      });
    });
    state.challengeSubmissions.forEach((s) => {
      const ch = getChallenge(s.challenge_id);
      const st = getStudent(s.student_id);
      list.push({
        uidKey: `ch_${s.id}`, rawId: s.id, kind: 'challenge',
        studentId: s.student_id, studentName: st?.display_name || '学生', studentCode: st?.student_code || '',
        title: `挑战：${ch?.title || '任务'}`, emoji: ch?.emoji || '🏆', photo: ch?.image_url || '',
        stars: s.awarded_stars || ch?.reward_stars || 5,
        targetType: ch?.teacher_id ? 'teacher' : (ch?.subject_id ? 'subject' : 'all'),
        targetTeacherId: ch?.teacher_id || '', targetSubjectId: ch?.subject_id || '',
        status: s.status, studentNote: s.student_note || '', adminNote: s.admin_note || '',
        evidencePhoto: s.evidence_url || '', handledBy: getTeacher(s.reviewed_by)?.full_name || '', createdAt: s.created_at
      });
    });
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getBehaviorDefaultStars(optId) {
    return state.behaviorOptions.find((o) => o.id === optId)?.default_stars || 2;
  }

  function renderRequestCardHtml(r, isAdminView = false) {
    const statusText = r.status === 'pending' ? '待审核' : r.status === 'approved' ? '已通过 ✓' : '已退回';
    const kindText = r.kind === 'gift' ? '礼物兑换' : r.kind === 'challenge' ? '挑战提交' : '记一笔加星';
    const targetText = formatTargetLabel(r.targetType, r.targetTeacherId, r.targetSubjectId);
    const thumb = r.photo ? `<img src="${escapeHtml(r.photo)}" alt="" data-preview="${escapeHtml(r.photo)}" />` : escapeHtml(r.emoji || '🎁');

    return `
      <div class="req-card status-${escapeHtml(r.status)}">
        <div class="req-top">
          <div class="req-left">
            <div class="req-thumb">${thumb}</div>
            <div>
              <div class="req-title">${escapeHtml(r.title)}</div>
              <div class="req-meta">
                <span>${kindText}</span>
                <span>• ${escapeHtml(r.studentName)}（${escapeHtml(r.studentCode)}）</span>
                <span>• ${r.kind === 'gift' ? `消耗 ⭐${r.stars}` : `${r.status === 'approved' ? '+' : '申请 +'}${r.stars}⭐`}</span>
                <span>• ${formatDateTime(r.createdAt)}</span>
              </div>
              <div style="margin-top:4px;"><span class="target-tag ${r.targetType === 'all' ? 'all' : ''}">${escapeHtml(targetText)}</span></div>
            </div>
          </div>
          <span class="status-tag ${escapeHtml(r.status)}">${statusText}</span>
        </div>

        ${r.studentNote ? `<div class="req-note"><strong>学生说明：</strong>${escapeHtml(r.studentNote)}</div>` : ''}
        ${r.evidencePhoto ? `<img class="req-evidence-img" src="${escapeHtml(r.evidencePhoto)}" alt="证据" data-preview="${escapeHtml(r.evidencePhoto)}" />` : ''}
        ${r.adminNote ? `<div class="req-reply"><strong>💬 老师回复${r.handledBy ? `（${escapeHtml(r.handledBy)}）` : ''}：</strong>${escapeHtml(r.adminNote)}</div>` : (r.handledBy ? `<div class="req-reply">处理人：${escapeHtml(r.handledBy)}</div>` : '')}

        ${isAdminView && r.status === 'pending' ? `
          <div class="req-admin-box">
            ${r.kind !== 'gift' ? `<div class="form-row-2" style="margin-bottom:8px;"><div><label class="form-label">通过奖励星星数</label><input type="number" id="stars-${escapeHtml(r.uidKey)}" class="input" value="${r.stars}" min="1" max="100" /></div></div>` : ''}
            <label class="form-label" for="reply-${escapeHtml(r.uidKey)}">老师回复 / 批注文本框</label>
            <textarea id="reply-${escapeHtml(r.uidKey)}" class="textarea" rows="2" placeholder="写下表扬、领取时间或退回原因..."></textarea>
            <div class="req-admin-actions">
              <button class="btn danger sm" data-rev-key="${escapeHtml(r.uidKey)}" data-rev-kind="${r.kind}" data-rev-id="${escapeHtml(r.rawId)}" data-dec="rejected">退回</button>
              <button class="btn mint sm" data-rev-key="${escapeHtml(r.uidKey)}" data-rev-kind="${r.kind}" data-rev-id="${escapeHtml(r.rawId)}" data-dec="approved">通过并回复 ✓</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  document.getElementById('student-history-filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hfilter]'); if (!b) return;
    stHistoryFilter = b.dataset.hfilter;
    document.querySelectorAll('#student-history-filters .cat-chip').forEach((c) => c.classList.toggle('active', c === b));
    renderStudentHistoryTab(getStudent(sessionUser?.id));
  });

  function renderStudentHistoryTab(st) {
    const list = buildUnifiedRequests().filter((r) => r.studentId === st.id && (stHistoryFilter === 'all' || r.status === stHistoryFilter));
    const wrap = document.getElementById('student-request-history-list');
    wrap.innerHTML = list.length ? list.map((r) => renderRequestCardHtml(r, false)).join('') : '<div class="empty-state"><div class="empty-icon">📋</div><div>暂无相关记录</div></div>';
    wrap.querySelectorAll('[data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
  }

  // Student Tab 5: Growth Book
  document.getElementById('cal-prev-btn').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderStudentView(); });
  document.getElementById('cal-next-btn').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderStudentView(); });

  function renderStudentGrowthTab(st, myBehaviors) {
    document.getElementById('cal-month-title').textContent = `${calYear}年${calMonth + 1}月`;
    const approved = myBehaviors.filter((r) => r.status === 'approved');
    const daily = {};
    approved.forEach((r) => { const dk = formatDateKey(r.created_at); daily[dk] = (daily[dk] || 0) + (r.stars || 0); });

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const days = new Date(calYear, calMonth + 1, 0).getDate();
    const todayKey = formatDateKey();
    let html = '';
    for (let i = 0; i < firstDay; i++) html += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= days; d++) {
      const dk = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const s = daily[dk] || 0;
      html += `<button class="cal-cell ${s ? 'has-stars' : ''} ${dk === todayKey ? 'today' : ''} ${dk === selectedDateKey ? 'selected' : ''}" data-dk="${dk}"><span>${d}</span>${s ? `<span class="cal-cell-stars">⭐${s}</span>` : ''}</button>`;
    }
    const grid = document.getElementById('cal-grid');
    grid.innerHTML = html;
    grid.querySelectorAll('[data-dk]').forEach((b) => b.addEventListener('click', () => { selectedDateKey = b.dataset.dk; renderStudentGrowthTab(st, myBehaviors); }));

    const dayRecs = approved.filter((r) => formatDateKey(r.created_at) === selectedDateKey);
    document.getElementById('cal-day-detail').innerHTML = dayRecs.length
      ? `<div class="history-list">${dayRecs.map((r) => `<div class="history-item"><div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div><div class="history-body"><div class="history-title">${escapeHtml(r.title)}</div><div class="history-meta">${formatDateTime(r.created_at)}</div></div><div class="history-delta plus">+${r.stars} ⭐</div></div>`).join('')}</div>`
      : `<div class="muted-text" style="text-align:center;">${selectedDateKey} 暂无已通过记录</div>`;

    const badges = [
      { id: 'b1', icon: '🌱', name: '初次发光', desc: '获得第 1 笔审核通过的星星', ok: approved.length >= 1 },
      { id: 'b2', icon: '🔥', name: '坚持 3 天', desc: '连续 3 天获得表扬', ok: calcStreak(myBehaviors) >= 3 },
      { id: 'b3', icon: '✨', name: '积星小能手', desc: '累计获得 30 颗星星', ok: (st.total_earned || 0) >= 30 },
      { id: 'b4', icon: '👑', name: '百星荣耀', desc: '累计获得 100 颗星星', ok: (st.total_earned || 0) >= 100 },
      { id: 'b5', icon: '🎁', name: '心愿申请家', desc: '发起第 1 次礼物兑换', ok: state.redemptions.some((r) => r.student_id === st.id) },
      { id: 'b6', icon: '🏆', name: '挑战勇者', desc: '提交第 1 次挑战任务', ok: state.challengeSubmissions.some((s) => s.student_id === st.id) }
    ];
    document.getElementById('badges-summary').textContent = `已解锁 ${badges.filter((b) => b.ok).length}/6`;
    document.getElementById('badges-grid').innerHTML = badges.map((b) => `
      <div class="badge-card ${b.ok ? 'unlocked' : ''}">
        <div class="badge-icon">${b.icon}</div>
        <div class="badge-name">${b.name}</div>
        <div class="badge-desc">${b.desc}</div>
      </div>
    `).join('');

    document.getElementById('student-star-logs').innerHTML = approved.slice(0, 40).map((r) => `
      <div class="history-item">
        <div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div>
        <div class="history-body"><div class="history-title">${escapeHtml(r.title)}</div><div class="history-meta">${formatDateTime(r.created_at)}</div></div>
        <div class="history-delta plus">+${r.stars} ⭐</div>
      </div>
    `).join('') || '<div class="muted-text" style="text-align:center;">暂无已通过加星记录</div>';
  }

  // ==================== VIEW 5: ADMIN / TEACHER CONSOLE ====================
  document.querySelectorAll('[data-ad-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { adminTab = btn.dataset.adTab; renderAdminView(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  document.getElementById('admin-mode-select').addEventListener('change', async (e) => {
    if (myMembership?.role !== 'super_admin') return;
    const mode = e.target.value;
    const { error } = await sb.from('organizations').update({ management_mode: mode }).eq('id', state.org.id);
    if (error) return showToast(error.message, 'warn');
    state.org.management_mode = mode;
    showToast(mode === 'teacher' ? '学生记一笔已切换为：先选老师' : '学生记一笔已切换为：先选科目', 'success');
  });

  document.getElementById('admin-inbox-scope').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scope]'); if (!b) return;
    adminInboxScope = b.dataset.scope;
    document.querySelectorAll('#admin-inbox-scope .filter-pill').forEach((p) => p.classList.toggle('active', p === b));
    renderAdminInbox(getTeacher(sessionUser?.id));
  });

  function requestMatchesTeacher(r, tc) {
    if (!tc) return false;
    if (r.targetType === 'all') return true;
    if (r.targetType === 'teacher') return r.targetTeacherId === tc.id;
    if (r.targetType === 'subject') return (tc.subject_ids || []).includes(r.targetSubjectId);
    return true;
  }

  function renderAdminView() {
    const tc = getTeacher(sessionUser?.id);
    const isSuper = myMembership?.role === 'super_admin';
    if (!tc || !myMembership) { navigateTo('landing'); return; }

    document.getElementById('admin-avatar').innerHTML = renderAvatarHtml(tc.avatar_url, '👩‍🏫');
    document.getElementById('admin-name').textContent = tc.full_name;
    document.getElementById('admin-role-pill').textContent = isSuper ? '超级管理员' : '老师';
    document.getElementById('admin-scope-desc').textContent = `${state.org?.name || ''} · ${isSuper ? '可管理所有人与机构设置' : '可管理自己的账号、负责科目与学生申请'}`;

    // Role-based visibility (Super Admin vs Teacher!)
    document.getElementById('admin-super-mode-row').hidden = !isSuper;
    document.getElementById('admin-mode-select').value = state.org?.management_mode || 'subject';
    document.getElementById('admin-subjects-card').hidden = !isSuper;
    document.getElementById('admin-teachers-card').hidden = !isSuper;
    document.getElementById('ad-nav-books').hidden = !isSuper;
    const adNav = document.getElementById('admin-bottom-nav');
    adNav.classList.toggle('cols-4', !isSuper);
    adNav.classList.toggle('cols-5', isSuper);
    if (!isSuper && adminTab === 'books') adminTab = 'inbox';

    // Multi-select subjects for current teacher/admin
    const mySubsWrap = document.getElementById('admin-my-subjects-wrap');
    if (state.subjects.length === 0) {
      mySubsWrap.innerHTML = `<span class="muted-text">${isSuper ? '请到「选项设置」添加科目' : '管理员暂未添加科目'}</span>`;
    } else {
      const mySubIds = new Set(tc.subject_ids || []);
      mySubsWrap.innerHTML = state.subjects.map((s) => {
        const checked = mySubIds.has(s.id);
        return `
          <label class="multi-check-pill ${checked ? 'checked' : ''}">
            <input type="checkbox" value="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} />
            <span>${checked ? '✓ ' : ''}${escapeHtml(s.name)}</span>
          </label>
        `;
      }).join('');
      mySubsWrap.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
        cb.addEventListener('change', async () => {
          const selected = Array.from(mySubsWrap.querySelectorAll('input:checked')).map((i) => i.value);
          await saveTeacherSubjects(tc.id, selected);
          tc.subject_ids = selected;
          renderAdminView();
          showToast('已更新负责科目 ✓', 'success', 1600);
        });
      });
    }

    const allUnified = buildUnifiedRequests();
    const myPendingCount = allUnified.filter((r) => r.status === 'pending' && (isSuper || requestMatchesTeacher(r, tc))).length;
    document.getElementById('ad-inbox-dot').hidden = myPendingCount === 0;

    document.querySelectorAll('[data-ad-tab]').forEach((b) => b.classList.toggle('active', b.dataset.adTab === adminTab));
    document.querySelectorAll('.ad-panel').forEach((p) => { p.hidden = p.id !== `ad-tab-${adminTab}`; p.classList.toggle('active', p.id === `ad-tab-${adminTab}`); });

    if (adminTab === 'inbox') renderAdminInbox(tc);
    if (adminTab === 'options') renderAdminOptions(tc);
    if (adminTab === 'gifts') renderAdminGifts(tc);
    if (adminTab === 'challenges') renderAdminChallenges(tc);
    if (adminTab === 'books' && isSuper) renderAdminBooks();
  }

  async function saveTeacherSubjects(teacherId, subjectIds) {
    await sb.from('teacher_subjects').delete().eq('teacher_id', teacherId).eq('organization_id', state.org.id);
    if (subjectIds.length > 0) {
      await sb.from('teacher_subjects').insert(
        subjectIds.map((sid) => ({ organization_id: state.org.id, teacher_id: teacherId, subject_id: sid }))
      );
    }
  }

  // Own Account Management (Every teacher can manage their own acc!)
  document.getElementById('open-my-account-btn').addEventListener('click', () => {
    const tc = getTeacher(sessionUser?.id);
    if (!tc) return;
    let photoOrEmoji = tc.avatar_url || '👩‍🏫';
    openModal({
      title: '👤 管理我的个人账号',
      bodyHtml: `
        <div class="form-group"><label class="form-label">我的姓名</label><input id="me-name" class="input" value="${escapeHtml(tc.full_name)}" /></div>
        <div class="form-group">
          <label class="form-label">我的头像照片（不上传则用默认 Emoji）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="me-av-preview">${renderAvatarHtml(photoOrEmoji, '👩‍🏫')}</div>
            <label class="btn ghost sm file-label">📷 上传照片<input type="file" id="me-photo-input" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="me-photo-clear" ${isImageVal(photoOrEmoji) ? '' : 'hidden'}>改用Emoji</button>
          </div>
          <div class="emoji-picker" style="margin-top:8px;">
            ${TEACHER_AVATARS.map((e) => `<button type="button" class="emoji-opt ${e === photoOrEmoji ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}
          </div>
        </div>
        <div class="form-group"><label class="form-label">修改登录密码（留空则不修改，至少6位）</label><input id="me-pass" type="password" class="input" placeholder="输入新密码..." /></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存我的资料', className: 'btn primary', onClick: async (c) => {
            const full_name = document.getElementById('me-name').value.trim();
            if (!full_name) return showToast('姓名不能为空', 'warn');
            const newPass = document.getElementById('me-pass').value.trim();
            const { error } = await sb.from('teacher_profiles').update({ full_name, avatar_url: photoOrEmoji }).eq('id', tc.id);
            if (error) return showToast(error.message, 'warn');
            if (newPass) {
              if (newPass.length < 6) return showToast('新密码至少需要 6 位', 'warn');
              const { error: pErr } = await sb.auth.updateUser({ password: newPass });
              if (pErr) return showToast(`密码修改失败：${pErr.message}`, 'warn');
            }
            await loadAuthenticatedOrgData(); c(); renderAdminView(); showToast('个人资料已保存 ✓', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      photoOrEmoji = b.dataset.e;
      document.getElementById('me-av-preview').textContent = photoOrEmoji;
      document.getElementById('me-photo-clear').hidden = true;
    }));
    document.getElementById('me-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      photoOrEmoji = await compressImageFile(f);
      document.getElementById('me-av-preview').innerHTML = `<img src="${photoOrEmoji}" />`;
      document.getElementById('me-photo-clear').hidden = false;
    });
    document.getElementById('me-photo-clear').addEventListener('click', () => {
      photoOrEmoji = '👩‍🏫'; document.getElementById('me-av-preview').textContent = '👩‍🏫'; document.getElementById('me-photo-clear').hidden = true;
    });
  });

  function renderAdminInbox(tc) {
    const isSuper = myMembership?.role === 'super_admin';
    const all = buildUnifiedRequests();
    const pending = all.filter((r) => {
      if (r.status !== 'pending') return false;
      if (adminInboxScope === 'all' && isSuper) return true;
      return isSuper && adminInboxScope === 'all' ? true : (adminInboxScope === 'all' ? true : requestMatchesTeacher(r, tc));
    });

    const wrap = document.getElementById('admin-inbox-list');
    wrap.innerHTML = pending.length
      ? pending.map((r) => renderRequestCardHtml(r, true)).join('')
      : '<div class="empty-state"><div class="empty-icon">🎉</div><div>暂时没有待审核申请！</div></div>';

    wrap.querySelectorAll('[data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
    wrap.querySelectorAll('[data-rev-id]').forEach((btn) => btn.addEventListener('click', () => handleAdminReview(btn)));

    const done = all.filter((r) => r.status !== 'pending').slice(0, 6);
    const prevWrap = document.getElementById('admin-history-preview');
    prevWrap.innerHTML = done.length ? done.map((r) => renderRequestCardHtml(r, false)).join('') : '<div class="muted-text" style="text-align:center;">暂无已处理历史</div>';
    prevWrap.querySelectorAll('[data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
  }

  document.getElementById('admin-open-full-history-btn').addEventListener('click', () => {
    const all = buildUnifiedRequests();
    openModal({
      title: '📋 全部兑换与申请历史总览',
      bodyHtml: all.length ? `<div class="request-list">${all.map((r) => renderRequestCardHtml(r, false)).join('')}</div>` : '<div class="muted-text">暂无记录</div>',
      footerButtons: [{ label: '关闭', className: 'btn primary', onClick: (c) => c() }]
    });
    modalBody.querySelectorAll('[data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
  });

  async function handleAdminReview(btn) {
    const { revKey, revKind, revId, dec } = btn.dataset;
    const reply = document.getElementById(`reply-${revKey}`)?.value.trim() || null;
    const starsVal = Number(document.getElementById(`stars-${revKey}`)?.value) || 2;
    btn.disabled = true;

    let err = null;
    if (revKind === 'gift') {
      ({ error: err } = await sb.rpc('review_redemption_with_note', { p_redemption_id: revId, p_approved: dec === 'approved', p_admin_note: reply }));
    } else if (revKind === 'deed') {
      ({ error: err } = await sb.rpc('review_behavior', { p_behavior_id: revId, p_decision: dec, p_stars: dec === 'approved' ? starsVal : null, p_admin_note: reply }));
    } else if (revKind === 'challenge') {
      ({ error: err } = await sb.rpc('review_challenge_submission', { p_submission_id: revId, p_decision: dec, p_admin_note: reply, p_stars: dec === 'approved' ? starsVal : null }));
    }

    btn.disabled = false;
    if (err) { showToast(`处理失败：${err.message}`, 'warn'); return; }
    await loadAuthenticatedOrgData();
    renderAdminView();
    showToast(dec === 'approved' ? '已通过并发送回复 ✓' : '已退回申请', dec === 'approved' ? 'success' : 'warn');
  }

  // Admin Tab 2: Options, Subjects, Teachers
  function renderAdminOptions(tc) {
    const isSuper = myMembership?.role === 'super_admin';
    if (isSuper) {
      document.getElementById('admin-subjects-list').innerHTML = state.subjects.map((s) => `
        <span class="subject-pill-item">
          <span>📖 ${escapeHtml(s.name)}</span>
          <button class="btn xs ghost" data-edit-sub="${escapeHtml(s.id)}">改</button>
          <button class="btn xs danger" data-del-sub="${escapeHtml(s.id)}">删</button>
        </span>
      `).join('') || '<div class="muted-text">暂无科目，请点击右上角添加</div>';
      document.querySelectorAll('[data-edit-sub]').forEach((b) => b.addEventListener('click', () => openSubjectModal(getSubject(b.dataset.editSub))));
      document.querySelectorAll('[data-del-sub]').forEach((b) => b.addEventListener('click', async () => {
        await sb.from('subjects').update({ is_active: false }).eq('id', b.dataset.delSub);
        await loadAuthenticatedOrgData(); renderAdminView();
      }));

      document.getElementById('admin-teachers-list').innerHTML = state.teachers.map((t) => {
        const subNames = (t.subject_ids || []).map((sid) => getSubject(sid)?.name).filter(Boolean).join('、') || '未选科目';
        return `
          <div class="manage-item">
            <div class="manage-emoji">${renderAvatarHtml(t.avatar_url, '👩‍🏫')}</div>
            <div class="manage-info">
              <div class="manage-title">${escapeHtml(t.full_name)} <span class="role-pill" style="font-size:10px;">${t.role === 'super_admin' ? '超级管理员' : '老师'}</span></div>
              <div class="manage-meta">负责科目：${escapeHtml(subNames)}</div>
            </div>
            <div class="manage-btns">
              <button class="btn ghost xs" data-edit-tc="${escapeHtml(t.id)}">编辑</button>
            </div>
          </div>
        `;
      }).join('');
      document.querySelectorAll('[data-edit-tc]').forEach((b) => b.addEventListener('click', () => openTeacherModal(getTeacher(b.dataset.editTc))));
    }

    const mode = state.org?.management_mode || 'subject';
    const fWrap = document.getElementById('admin-task-filter-chips');
    const chips = [{ id: 'all', label: '全部选项' }, ...(mode === 'teacher'
      ? state.teachers.map((t) => ({ id: t.id, label: t.full_name }))
      : state.subjects.map((s) => ({ id: s.id, label: s.name })))];
    fWrap.innerHTML = chips.map((c) => `<button class="cat-chip ${adminTaskFilter === c.id ? 'active' : ''}" data-tf="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`).join('');
    fWrap.querySelectorAll('[data-tf]').forEach((b) => b.addEventListener('click', () => { adminTaskFilter = b.dataset.tf; renderAdminOptions(tc); }));

    const opts = state.behaviorOptions.filter((o) => {
      if (!isSuper && o.teacher_id && o.teacher_id !== tc.id) return false;
      if (adminTaskFilter === 'all') return true;
      return mode === 'teacher' ? o.teacher_id === adminTaskFilter : o.subject_id === adminTaskFilter;
    });

    document.getElementById('admin-tasks-list').innerHTML = opts.map((o) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(o.emoji || '⭐')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(o.title)}</div>
          <div class="manage-meta">参考 ⭐+${o.default_stars || 1} · 科目：${escapeHtml(getSubject(o.subject_id)?.name || '无')} · 老师：${escapeHtml(getTeacher(o.teacher_id)?.full_name || '无')}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-opt="${escapeHtml(o.id)}">编辑</button>
          <button class="btn danger xs" data-del-opt="${escapeHtml(o.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">暂无记一笔选项</div>';
    document.querySelectorAll('[data-edit-opt]').forEach((b) => b.addEventListener('click', () => openOptionModal(state.behaviorOptions.find((o) => o.id === b.dataset.editOpt))));
    document.querySelectorAll('[data-del-opt]').forEach((b) => b.addEventListener('click', async () => {
      await sb.from('behavior_options').update({ is_active: false }).eq('id', b.dataset.delOpt);
      await loadAuthenticatedOrgData(); renderAdminOptions(tc);
    }));
  }

  document.getElementById('add-subject-btn').addEventListener('click', () => openSubjectModal(null));
  function openSubjectModal(sub) {
    openModal({
      title: sub ? '编辑科目' : '添加科目',
      bodyHtml: `<div class="form-group"><label class="form-label">科目名称</label><input id="sub-name" class="input" value="${escapeHtml(sub?.name || '')}" placeholder="例如：数学 / 英文 / 科学" /></div>`,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存科目', className: 'btn primary', onClick: async (c) => {
            const name = document.getElementById('sub-name').value.trim();
            if (!name) return showToast('请输入科目名称', 'warn');
            const res = sub
              ? await sb.from('subjects').update({ name }).eq('id', sub.id)
              : await sb.from('subjects').insert({ organization_id: state.org.id, name, is_active: true });
            if (res.error) return showToast(res.error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderAdminView(); showToast('科目已保存 ✓', 'success');
          }
        }
      ]
    });
  }

  document.getElementById('add-teacher-btn').addEventListener('click', () => openTeacherModal(null));
  function openTeacherModal(tc) {
    const isEdit = Boolean(tc);
    let av = tc?.avatar_url || '👩‍🏫';
    const selectedSubs = new Set(tc?.subject_ids || []);
    openModal({
      title: isEdit ? '编辑老师账号' : '添加新老师（支持多选科目与照片）',
      bodyHtml: `
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">老师姓名 *</label><input id="tc-name" class="input" value="${escapeHtml(tc?.full_name || '')}" placeholder="例如：林老师" /></div>
          ${!isEdit ? `<div class="form-group"><label class="form-label">登录密码（数字或字母）*</label><input id="tc-pin" class="input" value="1234" placeholder="密码锁密码" /></div>` : ''}
        </div>
        <div class="form-group">
          <label class="form-label">负责科目（可多选）</label>
          <div class="multi-check-wrap" id="tc-sub-checks">
            ${state.subjects.map((s) => `
              <label class="multi-check-pill ${selectedSubs.has(s.id) ? 'checked' : ''}">
                <input type="checkbox" value="${escapeHtml(s.id)}" ${selectedSubs.has(s.id) ? 'checked' : ''} />
                <span>${escapeHtml(s.name)}</span>
              </label>
            `).join('') || '<span class="muted-text">请先添加科目</span>'}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">老师照片（不传则用默认 Emoji）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="tc-av-preview">${renderAvatarHtml(av, '👩‍🏫')}</div>
            <label class="btn ghost sm file-label">📷 上传照片<input type="file" id="tc-photo-in" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="tc-photo-clr" ${isImageVal(av) ? '' : 'hidden'}>改用Emoji</button>
          </div>
          <div class="emoji-picker" style="margin-top:7px;">${TEACHER_AVATARS.map((e) => `<button type="button" class="emoji-opt" data-e="${e}">${e}</button>`).join('')}</div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: isEdit ? '保存修改' : '创建老师账号', className: 'btn primary', onClick: async (c) => {
            const name = document.getElementById('tc-name').value.trim();
            if (!name) return showToast('请输入老师姓名', 'warn');
            const subIds = Array.from(document.querySelectorAll('#tc-sub-checks input:checked')).map((i) => i.value);

            if (isEdit) {
              const { error } = await sb.from('teacher_profiles').update({ full_name: name, avatar_url: av }).eq('id', tc.id);
              if (error) return showToast(error.message, 'warn');
              await saveTeacherSubjects(tc.id, subIds);
            } else {
              const pin = document.getElementById('tc-pin').value.trim() || '1234';
              const email = `tc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}@growhub.app`;
              const { data: suData, error: suErr } = await sbCreator.auth.signUp({ email, password: pinToAuthPassword(pin) });
              if (suErr || !suData.user) return showToast(`创建失败：${suErr?.message || '请确保 Supabase 已关闭邮箱验证'}`, 'warn', 4500);
              const { error: profErr } = await sb.rpc('admin_create_member_profile', {
                p_organization_id: state.org.id, p_user_id: suData.user.id, p_role: 'teacher',
                p_name: name, p_code: `TC-${Math.floor(100 + Math.random() * 900)}`,
                p_book_id: null, p_avatar_url: av, p_subject_ids: subIds, p_email: email
              });
              if (profErr) return showToast(profErr.message, 'warn');
            }
            await loadAuthenticatedOrgData(); c(); renderAdminView(); showToast('老师账号已保存 ✓', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('#tc-sub-checks input').forEach((cb) => cb.addEventListener('change', () => cb.parentElement.classList.toggle('checked', cb.checked)));
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      av = b.dataset.e; document.getElementById('tc-av-preview').textContent = av; document.getElementById('tc-photo-clr').hidden = true;
    }));
    document.getElementById('tc-photo-in').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      av = await compressImageFile(f); document.getElementById('tc-av-preview').innerHTML = `<img src="${av}" />`; document.getElementById('tc-photo-clr').hidden = false;
    });
    document.getElementById('tc-photo-clr').addEventListener('click', () => {
      av = '👩‍🏫'; document.getElementById('tc-av-preview').textContent = '👩‍🏫'; document.getElementById('tc-photo-clr').hidden = true;
    });
  }

  document.getElementById('add-task-btn').addEventListener('click', () => openOptionModal(null));
  function openOptionModal(opt) {
    let em = opt?.emoji || '⭐';
    const curTc = getTeacher(sessionUser?.id);
    const isSuper = myMembership?.role === 'super_admin';
    openModal({
      title: opt ? '编辑记一笔选项' : '新增记一笔选项',
      bodyHtml: `
        <div class="form-group"><label class="form-label">表现选项名称 *</label><input id="op-title" class="input" value="${escapeHtml(opt?.title || '')}" placeholder="例如：听写满分 / 课堂积极发言" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">参考奖励星星</label><input id="op-stars" type="number" class="input" value="${opt?.default_stars || 2}" min="1" max="50" /></div>
          <div class="form-group"><label class="form-label">所属科目</label><select id="op-sub" class="select">${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(opt?.subject_id || curTc?.subject_ids?.[0]) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        </div>
        ${isSuper ? `<div class="form-group"><label class="form-label">所属老师</label><select id="op-tc" class="select">${state.teachers.map((t) => `<option value="${escapeHtml(t.id)}" ${(opt?.teacher_id || curTc?.id) === t.id ? 'selected' : ''}>${escapeHtml(t.full_name)}</option>`).join('')}</select></div>` : ''}
        <div class="form-group"><label class="form-label">图标</label><div class="emoji-picker">${TASK_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存选项', className: 'btn primary', onClick: async (c) => {
            const title = document.getElementById('op-title').value.trim();
            if (!title) return showToast('请输入选项名称', 'warn');
            const payload = {
              organization_id: state.org.id,
              title,
              default_stars: Math.max(1, Number(document.getElementById('op-stars').value) || 2),
              subject_id: document.getElementById('op-sub').value || null,
              teacher_id: isSuper ? (document.getElementById('op-tc').value || null) : curTc.id,
              emoji: em,
              is_active: true
            };
            const res = opt
              ? await sb.from('behavior_options').update(payload).eq('id', opt.id)
              : await sb.from('behavior_options').insert(payload);
            if (res.error) return showToast(res.error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderAdminView(); showToast('选项已保存 ✓', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e; modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
    }));
  }

  // Admin Tab 3: Gifts
  function renderAdminGifts(tc) {
    const isSuper = myMembership?.role === 'super_admin';
    const gifts = state.gifts.filter((g) => isSuper || g.owner_teacher_id === tc.id || g.owner_type === 'all');
    document.getElementById('admin-gifts-list').innerHTML = gifts.map((g) => `
      <div class="manage-item">
        <div class="manage-emoji">${g.image_url ? `<img src="${escapeHtml(g.image_url)}" alt="" />` : escapeHtml(g.emoji || '🎁')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(g.name)} <span style="color:#c97300;">⭐${g.points_cost}</span></div>
          <div class="manage-meta">${escapeHtml(formatTargetLabel(g.owner_type, g.owner_teacher_id, g.owner_subject_id))}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-gf="${escapeHtml(g.id)}">编辑</button>
          <button class="btn danger xs" data-del-gf="${escapeHtml(g.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">暂无礼物，点击右上角添加</div>';
    document.querySelectorAll('[data-edit-gf]').forEach((b) => b.addEventListener('click', () => openGiftModal(getGift(b.dataset.editGf))));
    document.querySelectorAll('[data-del-gf]').forEach((b) => b.addEventListener('click', async () => {
      await sb.from('reward_items').update({ is_active: false }).eq('id', b.dataset.delGf);
      await loadAuthenticatedOrgData(); renderAdminGifts(tc);
    }));
  }

  document.getElementById('add-gift-btn').addEventListener('click', () => openGiftModal(null));
  function openGiftModal(gf) {
    let em = gf?.emoji || '🎁';
    let photo = gf?.image_url || '';
    const curTc = getTeacher(sessionUser?.id);
    const isSuper = myMembership?.role === 'super_admin';

    openModal({
      title: gf ? '编辑礼物' : '添加礼物',
      bodyHtml: `
        <div class="form-group"><label class="form-label">礼物名称 *</label><input id="gf-title" class="input" value="${escapeHtml(gf?.name || '')}" placeholder="例如：小熊挂件" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">所需星星</label><input id="gf-cost" type="number" class="input" value="${gf?.points_cost || 10}" min="1" max="999" /></div>
          <div class="form-group"><label class="form-label">提供归属</label><select id="gf-owner-type" class="select">
            <option value="teacher" ${(gf?.owner_type || 'teacher') === 'teacher' ? 'selected' : ''}>单独老师提供（只发给该老师）</option>
            <option value="all" ${gf?.owner_type === 'all' ? 'selected' : ''}>全体老师提供（发给全体）</option>
            <option value="subject" ${gf?.owner_type === 'subject' ? 'selected' : ''}>科目专属礼物</option>
          </select></div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">指定老师</label><select id="gf-tc" class="select" ${!isSuper ? 'disabled' : ''}>${state.teachers.map((t) => `<option value="${escapeHtml(t.id)}" ${(gf?.owner_teacher_id || curTc?.id) === t.id ? 'selected' : ''}>${escapeHtml(t.full_name)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">关联科目</label><select id="gf-sub" class="select">${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(gf?.owner_subject_id || curTc?.subject_ids?.[0]) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        </div>
        <div class="form-group"><label class="form-label">礼物说明（选填）</label><input id="gf-desc" class="input" value="${escapeHtml(gf?.description || '')}" placeholder="例如：兑换后找老师领取" /></div>
        <div class="form-group">
          <label class="form-label">礼物照片（不上传则默认显示 Emoji）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="gf-photo-preview">${photo ? `<img src="${escapeHtml(photo)}" />` : escapeHtml(em)}</div>
            <label class="btn ghost sm file-label">📷 上传照片<input type="file" id="gf-photo-input" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="gf-photo-clear" ${photo ? '' : 'hidden'}>改用Emoji</button>
          </div>
        </div>
        <div class="form-group"><label class="form-label">默认 Emoji</label><div class="emoji-picker">${GIFT_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存礼物', className: 'btn coral', onClick: async (c) => {
            const name = document.getElementById('gf-title').value.trim();
            if (!name) return showToast('请输入礼物名称', 'warn');
            const owner_type = document.getElementById('gf-owner-type').value;
            const payload = {
              organization_id: state.org.id,
              name,
              points_cost: Math.max(1, Number(document.getElementById('gf-cost').value) || 10),
              description: document.getElementById('gf-desc').value.trim() || null,
              stock: 999,
              owner_type,
              owner_teacher_id: owner_type === 'teacher' ? (isSuper ? document.getElementById('gf-tc').value : curTc.id) : null,
              owner_subject_id: owner_type === 'subject' ? (document.getElementById('gf-sub').value || null) : null,
              emoji: em,
              image_url: photo || null,
              is_active: true
            };
            const res = gf
              ? await sb.from('reward_items').update(payload).eq('id', gf.id)
              : await sb.from('reward_items').insert(payload);
            if (res.error) return showToast(res.error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderAdminGifts(curTc); showToast('礼物已保存 🎁', 'success');
          }
        }
      ]
    });

    const ownerSel = document.getElementById('gf-owner-type');
    const syncFields = () => {
      const v = ownerSel.value;
      document.getElementById('gf-tc').disabled = v !== 'teacher' || !isSuper;
      document.getElementById('gf-sub').disabled = v !== 'subject';
    };
    ownerSel.addEventListener('change', syncFields); syncFields();

    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e; if (!photo) document.getElementById('gf-photo-preview').textContent = em;
    }));
    document.getElementById('gf-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      photo = await compressImageFile(f);
      document.getElementById('gf-photo-preview').innerHTML = `<img src="${photo}" />`;
      document.getElementById('gf-photo-clear').hidden = false;
    });
    document.getElementById('gf-photo-clear').addEventListener('click', () => {
      photo = ''; document.getElementById('gf-photo-preview').textContent = em; document.getElementById('gf-photo-clear').hidden = true;
    });
  }

  // Admin Tab 4: Challenges (Optional requirement & evidence + photo upload!)
  function renderAdminChallenges(tc) {
    const isSuper = myMembership?.role === 'super_admin';
    const list = state.challenges.filter((ch) => isSuper || ch.created_by === tc.id || ch.teacher_id === tc.id);
    document.getElementById('admin-challenges-list').innerHTML = list.map((ch) => `
      <div class="challenge-card">
        <div class="challenge-top">
          <div class="challenge-title">🏆 ${escapeHtml(ch.title)}</div>
          <span class="challenge-date">📅 ${escapeHtml(ch.due_on || '长期有效')}</span>
        </div>
        ${ch.requirement ? `<div class="challenge-block"><strong>要求：</strong>${escapeHtml(ch.requirement)}</div>` : ''}
        ${ch.evidence_instruction ? `<div class="challenge-block"><strong>证据：</strong>${escapeHtml(ch.evidence_instruction)}</div>` : ''}
        ${ch.image_url ? `<img src="${escapeHtml(ch.image_url)}" class="challenge-photo" data-preview="${escapeHtml(ch.image_url)}" />` : ''}
        <div class="challenge-footer">
          <div class="challenge-meta-tags"><span class="task-reward-pill">⭐ +${ch.reward_stars}</span></div>
          <div class="manage-btns">
            <button class="btn ghost xs" data-edit-ch="${escapeHtml(ch.id)}">编辑</button>
            <button class="btn danger xs" data-del-ch="${escapeHtml(ch.id)}">删除</button>
          </div>
        </div>
      </div>
    `).join('') || '<div class="muted-text">还未发布挑战任务，点击右上角发布！</div>';
    document.querySelectorAll('#admin-challenges-list [data-preview]').forEach((img) => img.addEventListener('click', () => showLightbox(img.dataset.preview)));
    document.querySelectorAll('[data-edit-ch]').forEach((b) => b.addEventListener('click', () => openChallengeModal(getChallenge(b.dataset.editCh))));
    document.querySelectorAll('[data-del-ch]').forEach((b) => b.addEventListener('click', async () => {
      await sb.from('challenge_tasks').update({ is_active: false }).eq('id', b.dataset.delCh);
      await loadAuthenticatedOrgData(); renderAdminChallenges(tc);
    }));
  }

  document.getElementById('add-challenge-btn').addEventListener('click', () => openChallengeModal(null));
  function openChallengeModal(ch) {
    let chPhoto = ch?.image_url || '';
    const curTc = getTeacher(sessionUser?.id);
    openModal({
      title: ch ? '编辑挑战任务' : '🏆 发布挑战任务',
      bodyHtml: `
        <div class="form-group"><label class="form-label">挑战标题 *</label><input id="cm-title" class="input" value="${escapeHtml(ch?.title || '')}" placeholder="例如：每周朗读打卡" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">日期</label><input id="cm-date" type="date" class="input" value="${escapeHtml(ch?.due_on || formatDateKey())}" /></div>
          <div class="form-group"><label class="form-label">奖励星星</label><input id="cm-stars" type="number" class="input" value="${ch?.reward_stars || 5}" min="1" max="100" /></div>
        </div>
        <div class="form-group"><label class="form-label">关联科目</label><select id="cm-sub" class="select"><option value="">不限科目</option>${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(ch?.subject_id || curTc?.subject_ids?.[0]) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">任务要求（选填）</label><textarea id="cm-req" class="textarea" placeholder="可不填；若填写则展示给学生...">${escapeHtml(ch?.requirement || '')}</textarea></div>
        <div class="form-group"><label class="form-label">提交证据说明（选填）</label><textarea id="cm-ev" class="textarea" placeholder="可不填；例如：上传照片或感想...">${escapeHtml(ch?.evidence_instruction || '')}</textarea></div>
        <div class="form-group">
          <label class="form-label">任务配图照片（选填）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="cm-photo-preview">${chPhoto ? `<img src="${escapeHtml(chPhoto)}" />` : '📷'}</div>
            <label class="btn ghost sm file-label">📷 上传照片<input type="file" id="cm-photo-input" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="cm-photo-clear" ${chPhoto ? '' : 'hidden'}>移除</button>
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: ch ? '保存修改' : '立即发布', className: 'btn primary', onClick: async (c) => {
            const title = document.getElementById('cm-title').value.trim();
            if (!title) return showToast('请填写挑战标题', 'warn');
            const payload = {
              organization_id: state.org.id,
              title,
              due_on: document.getElementById('cm-date').value || null,
              reward_stars: Math.max(1, Number(document.getElementById('cm-stars').value) || 5),
              subject_id: document.getElementById('cm-sub').value || null,
              teacher_id: curTc.id,
              requirement: document.getElementById('cm-req').value.trim() || null,
              evidence_instruction: document.getElementById('cm-ev').value.trim() || null,
              image_url: chPhoto || null,
              created_by: ch?.created_by || sessionUser.id,
              is_active: true
            };
            const res = ch
              ? await sb.from('challenge_tasks').update(payload).eq('id', ch.id)
              : await sb.from('challenge_tasks').insert(payload);
            if (res.error) return showToast(res.error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderAdminChallenges(curTc); showToast('挑战已发布 🏆', 'success');
          }
        }
      ]
    });
    document.getElementById('cm-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      chPhoto = await compressImageFile(f); document.getElementById('cm-photo-preview').innerHTML = `<img src="${chPhoto}" />`; document.getElementById('cm-photo-clear').hidden = false;
    });
    document.getElementById('cm-photo-clear').addEventListener('click', () => {
      chPhoto = ''; document.getElementById('cm-photo-preview').textContent = '📷'; document.getElementById('cm-photo-clear').hidden = true;
    });
  }

  // Admin Tab 5: Books & Students (Super Admin ONLY!)
  function renderAdminBooks() {
    document.getElementById('admin-books-list').innerHTML = state.books.map((b) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(b.emoji || '📘')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(b.name)}</div>
          <div class="manage-meta">${state.students.filter((s) => s.book_id === b.id).length} 位学生</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-bk="${escapeHtml(b.id)}">改名/编辑</button>
          <button class="btn danger xs" data-del-bk="${escapeHtml(b.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">暂无书本，请先新增一本成长书本</div>';
    document.querySelectorAll('[data-edit-bk]').forEach((b) => b.addEventListener('click', () => openBookModal(getBook(b.dataset.editBk))));
    document.querySelectorAll('[data-del-bk]').forEach((b) => b.addEventListener('click', async () => {
      await sb.from('organization_books').update({ is_active: false }).eq('id', b.dataset.delBk);
      await loadAuthenticatedOrgData(); renderAdminBooks();
    }));

    const bfWrap = document.getElementById('admin-student-book-chips');
    bfWrap.innerHTML = `<button class="cat-chip ${adminStudentBookFilter === 'all' ? 'active' : ''}" data-sbf="all">全部学生</button>` +
      state.books.map((b) => `<button class="cat-chip ${adminStudentBookFilter === b.id ? 'active' : ''}" data-sbf="${escapeHtml(b.id)}">${escapeHtml(b.emoji)} ${escapeHtml(b.name)}</button>`).join('');
    bfWrap.querySelectorAll('[data-sbf]').forEach((b) => b.addEventListener('click', () => { adminStudentBookFilter = b.dataset.sbf; renderAdminBooks(); }));

    const list = state.students.filter((s) => adminStudentBookFilter === 'all' || s.book_id === adminStudentBookFilter);
    document.getElementById('admin-students-list').innerHTML = list.map((s) => `
      <div class="manage-item">
        <div class="manage-emoji">${renderAvatarHtml(s.avatar_url, '🐻')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(s.display_name)} <span class="mini-id-code">${escapeHtml(s.student_code)}</span></div>
          <div class="manage-meta">${escapeHtml(getBook(s.book_id)?.name || '未分书本')} · ⭐ ${s.star_balance || 0}</div>
        </div>
        <div class="manage-btns">
          <button class="btn mint xs" data-adj-st="${escapeHtml(s.id)}">奖惩</button>
          <button class="btn ghost xs" data-edit-st="${escapeHtml(s.id)}">编辑</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">暂无学生，点击右上角添加</div>';
    document.querySelectorAll('[data-adj-st]').forEach((b) => b.addEventListener('click', () => openQuickAdjustModal(b.dataset.adjSt)));
    document.querySelectorAll('[data-edit-st]').forEach((b) => b.addEventListener('click', () => openStudentModal(getStudent(b.dataset.editSt))));
  }

  document.getElementById('add-book-btn').addEventListener('click', () => openBookModal(null));
  function openBookModal(bk) {
    let em = bk?.emoji || '📘';
    openModal({
      title: bk ? '修改书本名称与样式' : '新增一本成长书本',
      bodyHtml: `
        <div class="form-group"><label class="form-label">书本名称 *</label><input id="bk-name" class="input" value="${escapeHtml(bk?.name || '')}" placeholder="例如：阳光创意班 / 启蒙A班" /></div>
        <div class="form-group"><label class="form-label">一句话简介（选填）</label><input id="bk-desc" class="input" value="${escapeHtml(bk?.description || '')}" placeholder="例如：每天记录一点小进步" /></div>
        <div class="form-group"><label class="form-label">封面颜色</label><select id="bk-theme" class="select">${BOOK_THEMES.map((t) => `<option value="${t}" ${(bk?.theme || 'sky') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">封面图标</label><div class="emoji-picker">${BOOK_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存书本', className: 'btn primary', onClick: async (c) => {
            const name = document.getElementById('bk-name').value.trim();
            if (!name) return showToast('请输入书本名称', 'warn');
            const payload = { organization_id: state.org.id, name, description: document.getElementById('bk-desc').value.trim() || null, theme: document.getElementById('bk-theme').value, emoji: em, is_active: true };
            const res = bk
              ? await sb.from('organization_books').update(payload).eq('id', bk.id)
              : await sb.from('organization_books').insert(payload);
            if (res.error) return showToast(res.error.message, 'warn');
            await loadAuthenticatedOrgData(); c(); renderAdminBooks(); showToast('书本已保存 📚', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e; modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
    }));
  }

  document.getElementById('add-student-btn').addEventListener('click', () => openStudentModal(null));
  function openStudentModal(st) {
    const isEdit = Boolean(st);
    let av = st?.avatar_url || '🐻';
    const nextCode = `GH-${1000 + state.students.length + 1}`;
    openModal({
      title: isEdit ? '编辑学生卡资料' : '新增学生卡（同步到 Supabase）',
      bodyHtml: `
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">学生姓名 *</label><input id="st-name" class="input" value="${escapeHtml(st?.display_name || '')}" placeholder="例如：小宇" /></div>
          <div class="form-group"><label class="form-label">学生 ID</label><input id="st-code" class="input" value="${escapeHtml(st?.student_code || nextCode)}" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">所属书本</label><select id="st-book" class="select"><option value="">未分书本</option>${state.books.map((b) => `<option value="${escapeHtml(b.id)}" ${st?.book_id === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}</select></div>
          ${!isEdit ? `<div class="form-group"><label class="form-label">学生登录密码 *</label><input id="st-pin" class="input" value="1111" placeholder="密码锁密码" /></div>` : ''}
        </div>
        <div class="form-group">
          <label class="form-label">学生照片（不传则用默认 Emoji）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="st-av-preview">${renderAvatarHtml(av, '🐻')}</div>
            <label class="btn ghost sm file-label">📷 上传照片<input type="file" id="st-photo-in" accept="image/*" hidden /></label>
            <button type="button" class="btn danger xs" id="st-photo-clr" ${isImageVal(av) ? '' : 'hidden'}>改用Emoji</button>
          </div>
          <div class="emoji-picker" style="margin-top:7px;">${STUDENT_AVATARS.map((e) => `<button type="button" class="emoji-opt" data-e="${e}">${e}</button>`).join('')}</div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存学生', className: 'btn primary', onClick: async (c) => {
            const name = document.getElementById('st-name').value.trim();
            const code = document.getElementById('st-code').value.trim() || nextCode;
            const bookId = document.getElementById('st-book').value || null;
            if (!name) return showToast('请输入学生姓名', 'warn');

            if (isEdit) {
              const { error } = await sb.from('student_profiles').update({ display_name: name, student_code: code, book_id: bookId, avatar_url: av }).eq('id', st.id);
              if (error) return showToast(error.message, 'warn');
            } else {
              const pin = document.getElementById('st-pin').value.trim() || '1111';
              const email = `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}@growhub.app`;
              const { data: suData, error: suErr } = await sbCreator.auth.signUp({ email, password: pinToAuthPassword(pin) });
              if (suErr || !suData.user) return showToast(`创建失败：${suErr?.message || '请确保 Supabase 已关闭邮箱验证'}`, 'warn', 4500);
              const { error: profErr } = await sb.rpc('admin_create_member_profile', {
                p_organization_id: state.org.id, p_user_id: suData.user.id, p_role: 'student',
                p_name: name, p_code: code, p_book_id: bookId, p_avatar_url: av, p_subject_ids: null, p_email: email
              });
              if (profErr) return showToast(profErr.message, 'warn');
            }
            await loadAuthenticatedOrgData(); c(); renderAdminBooks(); showToast('学生资料已保存到 Supabase 🪪', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      av = b.dataset.e; document.getElementById('st-av-preview').textContent = av; document.getElementById('st-photo-clr').hidden = true;
    }));
    document.getElementById('st-photo-in').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      av = await compressImageFile(f); document.getElementById('st-av-preview').innerHTML = `<img src="${av}" />`; document.getElementById('st-photo-clr').hidden = false;
    });
    document.getElementById('st-photo-clr').addEventListener('click', () => {
      av = '🐻'; document.getElementById('st-av-preview').textContent = '🐻'; document.getElementById('st-photo-clr').hidden = true;
    });
  }

  // Keyboard Escape closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!lightbox.hidden) lightbox.hidden = true;
      else if (!lockModal.hidden) lockModal.hidden = true;
      else if (!modalBackdrop.hidden) closeModal();
    }
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }

  // ==================== BOOT ====================
  async function boot() {
    await loadPublicOrgs();
    await refreshCurrentSession();

    const urlSlug = new URLSearchParams(location.search).get('org');
    if (urlSlug) {
      const ok = await loadOrgPortalBySlug(urlSlug);
      if (ok) {
        if (sessionUser && myMembership && myMembership.organization_id === state.org.id) {
          await loadAuthenticatedOrgData();
          navigateTo(myMembership.role === 'student' ? 'student' : 'admin');
          return;
        }
        navigateTo('landing');
        return;
      }
    }

    if (sessionUser && myMembership) {
      const myOrg = state.publicOrgs.find((o) => o.id === myMembership.organization_id);
      if (myOrg && await loadOrgPortalBySlug(myOrg.slug)) {
        await loadAuthenticatedOrgData();
        navigateTo(myMembership.role === 'student' ? 'student' : 'admin');
        return;
      }
    }

    navigateTo('org-gate');
  }

  boot();
})();
