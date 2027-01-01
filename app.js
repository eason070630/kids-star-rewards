/* ==========================================================================
   拾光小屋 · GrowHub — Application Logic v2
   Pure Vanilla JS · Zero backend · LocalStorage persistence · PWA Offline
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'growhub_state_v2';
  const SCHEMA_VERSION = 2;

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
  const SUBJECT_EMOJIS = ['📖', '🔢', '🌍', '⚽', '🎨', '💖', '🔬', '🎵', '💻', '🌱'];

  const LEVELS = [
    { level: 1, title: '拾光小萌芽', min: 0 },
    { level: 2, title: '星光小达人', min: 20 },
    { level: 3, title: '成长小能手', min: 50 },
    { level: 4, title: '阳光小队长', min: 100 },
    { level: 5, title: '荣耀小英雄', min: 180 },
    { level: 6, title: '闪耀领航星', min: 300 }
  ];

  const BADGE_DEFS = [
    { id: 'first', icon: '🌱', name: '初次发光', desc: '获得第 1 笔星星奖励', check: (s) => s.records.some((r) => r.type === 'earn') },
    { id: 'streak3', icon: '🔥', name: '坚持 3 天', desc: '连续 3 天有好表现记录', check: (s) => calcStreak(s.records) >= 3 },
    { id: 'total30', icon: '✨', name: '积星小能手', desc: '累计获得 30 颗星星', check: (s) => calcTotalEarned(s) >= 30 },
    { id: 'total100', icon: '👑', name: '百星荣耀', desc: '累计获得 100 颗星星', check: (s) => calcTotalEarned(s) >= 100 },
    { id: 'gift1', icon: '🎁', name: '心愿申请家', desc: '发起第 1 次礼物兑换', check: (s, st) => st.requests.some((r) => r.studentId === s.id && r.kind === 'gift') },
    { id: 'chal1', icon: '🏆', name: '挑战勇者', desc: '提交第 1 次挑战任务', check: (s, st) => st.requests.some((r) => r.studentId === s.id && r.kind === 'challenge') }
  ];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function formatDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateTime(ts) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createDefaultState() {
    const books = [
      { id: 'bk_1', name: '一年级向日葵班', desc: '快乐启航，每天收集小小光芒', theme: 'amber', emoji: '🌻' },
      { id: 'bk_2', name: '二年级星光班', desc: '勇敢探索，点亮属于你的星座', theme: 'sky', emoji: '⭐' },
      { id: 'bk_3', name: '三年级青禾班', desc: '认真坚持，一起茁壮成长吧', theme: 'mint', emoji: '🌱' }
    ];

    const subjects = [
      { id: 'sub_cn', name: '语文', emoji: '📖' },
      { id: 'sub_math', name: '数学', emoji: '🔢' },
      { id: 'sub_en', name: '英语', emoji: '🌍' },
      { id: 'sub_pe', name: '体育', emoji: '⚽' },
      { id: 'sub_art', name: '艺术', emoji: '🎨' },
      { id: 'sub_life', name: '品德习惯', emoji: '💖' }
    ];

    const teachers = [
      { id: 'tc_admin', name: '超级管理员', role: 'admin', avatar: '🎓', pin: '1234', subjectId: 'sub_cn' },
      { id: 'tc_lin', name: '林老师', role: 'teacher', avatar: '👩‍🏫', pin: '1234', subjectId: 'sub_cn' },
      { id: 'tc_chen', name: '陈老师', role: 'teacher', avatar: '👨‍🏫', pin: '1234', subjectId: 'sub_math' },
      { id: 'tc_wang', name: '王老师', role: 'teacher', avatar: '🧑‍🏫', pin: '1234', subjectId: 'sub_en' }
    ];

    const today = formatDateKey();
    const students = [
      {
        id: 'st_1001', code: 'GH-1001', name: '小晨', bookId: 'bk_1', avatar: '🐻', pin: '1111', stars: 18,
        records: [{ id: uid('rec'), type: 'earn', title: '朗读课文声音响亮', emoji: '📖', stars: 3, dateKey: today, timestamp: Date.now() - 3600000 }]
      },
      {
        id: 'st_1002', code: 'GH-1002', name: '朵朵', bookId: 'bk_1', avatar: '🐰', pin: '1111', stars: 26,
        records: [{ id: uid('rec'), type: 'earn', title: '主动帮同学整理书桌', emoji: '🤝', stars: 4, dateKey: today, timestamp: Date.now() - 7200000 }]
      },
      {
        id: 'st_2001', code: 'GH-2001', name: '乐乐', bookId: 'bk_2', avatar: '🐼', pin: '1111', stars: 38,
        records: [{ id: uid('rec'), type: 'earn', title: '口算全对拿到小满分', emoji: '🔢', stars: 5, dateKey: today, timestamp: Date.now() - 5400000 }]
      },
      {
        id: 'st_2002', code: 'GH-2002', name: '糖糖', bookId: 'bk_2', avatar: '🐱', pin: '1111', stars: 19,
        records: [{ id: uid('rec'), type: 'earn', title: '积极举手回答问题', emoji: '🙋', stars: 2, dateKey: today, timestamp: Date.now() - 9000000 }]
      },
      {
        id: 'st_3001', code: 'GH-3001', name: '浩浩', bookId: 'bk_3', avatar: '🦁', pin: '1111', stars: 45,
        records: [{ id: uid('rec'), type: 'earn', title: '英语单词听写满分', emoji: '🌍', stars: 5, dateKey: today, timestamp: Date.now() - 1800000 }]
      },
      {
        id: 'st_3002', code: 'GH-3002', name: '柚子', bookId: 'bk_3', avatar: '🦊', pin: '1111', stars: 31,
        records: [{ id: uid('rec'), type: 'earn', title: '跳绳一分钟达成目标', emoji: '⚽', stars: 3, dateKey: today, timestamp: Date.now() - 4800000 }]
      }
    ];

    const tasks = [
      { id: uid('t'), title: '认真完成书写作业', emoji: '✏️', stars: 3, subjectId: 'sub_cn', teacherId: 'tc_lin' },
      { id: uid('t'), title: '朗读课外书 15 分钟', emoji: '📖', stars: 2, subjectId: 'sub_cn', teacherId: 'tc_lin' },
      { id: uid('t'), title: '口算练习全对', emoji: '🔢', stars: 3, subjectId: 'sub_math', teacherId: 'tc_chen' },
      { id: uid('t'), title: '主动讲解一道难题', emoji: '🙋', stars: 4, subjectId: 'sub_math', teacherId: 'tc_chen' },
      { id: uid('t'), title: '背诵今日英语单词', emoji: '🗣️', stars: 3, subjectId: 'sub_en', teacherId: 'tc_wang' },
      { id: uid('t'), title: '大胆用英语打招呼', emoji: '🌍', stars: 2, subjectId: 'sub_en', teacherId: 'tc_wang' },
      { id: uid('t'), title: '积极参加课间运动', emoji: '⚽', stars: 2, subjectId: 'sub_pe', teacherId: 'tc_admin' },
      { id: uid('t'), title: '完成一幅创意画作', emoji: '🎨', stars: 3, subjectId: 'sub_art', teacherId: 'tc_admin' },
      { id: uid('t'), title: '主动问好、收拾书包', emoji: '💖', stars: 2, subjectId: 'sub_life', teacherId: 'tc_admin' }
    ];

    const gifts = [
      { id: 'gf_1', title: '语文书签礼袋', emoji: '📖', cost: 10, desc: '林老师个人准备的精致书签', photo: '', ownerType: 'teacher', teacherId: 'tc_lin', subjectId: 'sub_cn' },
      { id: 'gf_2', title: '数学趣题盲盒', emoji: '🎁', cost: 12, desc: '陈老师提供的烧脑小礼物', photo: '', ownerType: 'teacher', teacherId: 'tc_chen', subjectId: 'sub_math' },
      { id: 'gf_3', title: '英语贴纸套装', emoji: '⭐', cost: 8, desc: '王老师提供的闪亮奖励贴纸', photo: '', ownerType: 'teacher', teacherId: 'tc_wang', subjectId: 'sub_en' },
      { id: 'gf_4', title: '免作业卡 1 张', emoji: '🎟️', cost: 25, desc: '全体老师共同提供的超值卡', photo: '', ownerType: 'all', teacherId: '', subjectId: '' },
      { id: 'gf_5', title: '精美绘本 / 笔记本', emoji: '📚', cost: 30, desc: '全体老师提供，可自由挑选', photo: '', ownerType: 'all', teacherId: '', subjectId: '' },
      { id: 'gf_6', title: '冰淇淋兑换券', emoji: '🍦', cost: 15, desc: '科目达标专属甜蜜奖励', photo: '', ownerType: 'subject', teacherId: '', subjectId: 'sub_life' }
    ];

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 5);
    const challenges = [
      {
        id: 'ch_1',
        title: '7 天阅读打卡小挑战',
        date: formatDateKey(nextWeek),
        requirement: '每天阅读课外书 15 分钟并写下一句你最喜欢的句子。',
        evidence: '请上传读书照片或写下今天摘抄的好句。',
        stars: 8,
        subjectId: 'sub_cn',
        teacherId: 'tc_lin'
      },
      {
        id: 'ch_2',
        title: '阳光跳绳百次挑战',
        date: formatDateKey(nextWeek),
        requirement: '连续完成 100 次跳绳，中间摔倒可以重新计数加油！',
        evidence: '上传运动照片或填写家长见证文字说明。',
        stars: 6,
        subjectId: 'sub_pe',
        teacherId: 'tc_admin'
      }
    ];

    const requests = [
      {
        id: 'rq_demo_1',
        kind: 'gift',
        studentId: 'st_1001',
        studentName: '小晨',
        studentCode: 'GH-1001',
        title: '语文书签礼袋',
        emoji: '📖',
        photo: '',
        stars: 10,
        targetType: 'teacher',
        targetTeacherId: 'tc_lin',
        targetSubjectId: 'sub_cn',
        status: 'pending',
        studentNote: '老师我最喜欢星星款的书签啦～',
        adminNote: '',
        evidencePhoto: '',
        handledBy: '',
        createdAt: Date.now() - 3200000,
        handledAt: null
      }
    ];

    return {
      version: SCHEMA_VERSION,
      settings: { managementMode: 'subject' }, // 'subject' | 'teacher'
      books,
      subjects,
      teachers,
      students,
      tasks,
      gifts,
      challenges,
      requests
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.books) || !Array.isArray(parsed.students)) {
        return createDefaultState();
      }
      parsed.settings = parsed.settings || { managementMode: 'subject' };
      parsed.subjects = Array.isArray(parsed.subjects) ? parsed.subjects : [];
      parsed.teachers = Array.isArray(parsed.teachers) ? parsed.teachers.map((teacher) => ({
        ...teacher,
        subjectIds: Array.isArray(teacher.subjectIds)
          ? [...new Set(teacher.subjectIds.filter(Boolean))]
          : (teacher.subjectId ? [teacher.subjectId] : [])
      })) : [];
      parsed.tasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      parsed.gifts = Array.isArray(parsed.gifts) ? parsed.gifts : [];
      parsed.challenges = Array.isArray(parsed.challenges) ? parsed.challenges : [];
      parsed.requests = Array.isArray(parsed.requests) ? parsed.requests : [];
      return parsed;
    } catch {
      return createDefaultState();
    }
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('存储空间已满，请先导出备份或减少大图片', 'warn');
    }
  }

  // Session state
  let currentView = 'landing'; // 'landing' | 'book' | 'search' | 'student' | 'admin'
  let prevView = 'landing';
  let activeBookId = null;
  let activeStudentId = null;
  let activeTeacherId = null;
  let studentTab = 'record';
  let adminTab = 'inbox';
  let selectedRecordGroupId = null; // chosen subjectId or teacherId
  let giftFilter = 'all';
  let stHistoryFilter = 'all';
  let adminInboxScope = 'mine';
  let adminTaskFilter = 'all';
  let adminStudentBookFilter = 'all';
  let lbBookFilter = 'all';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedDateKey = formatDateKey();

  // Helpers
  const getBook = (id) => state.books.find((b) => b.id === id);
  const getSubject = (id) => state.subjects.find((s) => s.id === id);
  const getTeacher = (id) => state.teachers.find((t) => t.id === id);
  const getStudent = (id) => state.students.find((s) => s.id === id);

  function calcTotalEarned(st) {
    return (st.records || []).filter((r) => r.type === 'earn').reduce((a, r) => a + (Number(r.stars) || 0), 0);
  }
  function calcTodayEarned(st) {
    const today = formatDateKey();
    return (st.records || []).filter((r) => r.type === 'earn' && r.dateKey === today).reduce((a, r) => a + (Number(r.stars) || 0), 0);
  }
  function calcStreak(records = []) {
    const days = new Set(records.filter((r) => r.type === 'earn').map((r) => r.dateKey));
    if (!days.size) return 0;
    const d = new Date();
    if (!days.has(formatDateKey(d))) {
      d.setDate(d.getDate() - 1);
      if (!days.has(formatDateKey(d))) return 0;
    }
    let n = 0;
    while (days.has(formatDateKey(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function getLevelInfo(total) {
    let cur = LEVELS[0], next = null;
    for (let i = 0; i < LEVELS.length; i++) {
      if (total >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
    }
    if (!next) return { cur, next: null, pct: 100, needed: 0 };
    const pct = Math.min(100, Math.round(((total - cur.min) / (next.min - cur.min)) * 100));
    return { cur, next, pct, needed: Math.max(0, next.min - total) };
  }

  function formatTargetLabel(targetType, targetTeacherId, targetSubjectId) {
    if (targetType === 'all') return '发给：全体老师';
    if (targetType === 'teacher') {
      const t = getTeacher(targetTeacherId);
      return t ? `仅发给：${t.name}` : '仅发给：指定老师';
    }
    if (targetType === 'subject') {
      const s = getSubject(targetSubjectId);
      return s ? `科目：${s.name}老师` : '科目老师';
    }
    return '全体老师';
  }

  function requestMatchesTeacher(req, teacher) {
    if (!teacher) return false;
    if (req.targetType === 'all') return true;
    if (req.targetType === 'teacher') return req.targetTeacherId === teacher.id;
    if (req.targetType === 'subject') {
      const subjectIds = Array.isArray(teacher.subjectIds) ? teacher.subjectIds : (teacher.subjectId ? [teacher.subjectId] : []);
      return subjectIds.includes(req.targetSubjectId);
    }
    return true;
  }

  // Image Compression Helper (keeps LocalStorage tiny & fast)
  function compressImageFile(file, maxDim = 420, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('invalid'));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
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

  // Toast & Confetti
  const toastBox = document.getElementById('toast-container');
  function showToast(msg, type = 'default', ms = 2800) {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    toastBox.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      setTimeout(() => el.remove(), 220);
    }, ms);
  }

  const cCanvas = document.getElementById('confetti-canvas');
  const cCtx = cCanvas.getContext('2d');
  let pieces = [], cRaf = null;
  function resizeConfetti() { cCanvas.width = window.innerWidth; cCanvas.height = window.innerHeight; }
  window.addEventListener('resize', resizeConfetti); resizeConfetti();
  function burstConfetti(count = 40) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cols = ['#f6b33c', '#ee6c82', '#2ba57e', '#4a95e8', '#8a6ee8'];
    for (let i = 0; i < count; i++) {
      pieces.push({
        x: window.innerWidth / 2, y: window.innerHeight * 0.35,
        vx: (Math.random() - 0.5) * 12, vy: -4 - Math.random() * 7,
        size: 6 + Math.random() * 5, col: cols[i % cols.length],
        rot: Math.random() * 360, vrot: (Math.random() - 0.5) * 12, a: 1
      });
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

  // Modal & Lightbox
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
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  const lightbox = document.getElementById('lightbox-backdrop');
  const lightboxImg = document.getElementById('lightbox-img');
  function showLightbox(src) {
    if (!src) return;
    lightboxImg.src = src;
    lightbox.hidden = false;
  }
  document.getElementById('lightbox-close-btn').addEventListener('click', () => { lightbox.hidden = true; });
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!lightbox.hidden) lightbox.hidden = true;
      else if (!lockModal.hidden) lockModal.hidden = true;
      else if (!modalBackdrop.hidden) closeModal();
    }
  });

  // View Switcher
  function navigateTo(view) {
    if (view !== 'search' && currentView !== view) prevView = currentView;
    currentView = view;
    document.querySelectorAll('.page-view').forEach((el) => {
      el.classList.toggle('active', el.id === `view-${view}`);
    });
    const loggedIn = Boolean(activeStudentId || activeTeacherId);
    document.getElementById('header-search-btn').hidden = !loggedIn;
    document.getElementById('header-logout-btn').hidden = !loggedIn;
    document.body.classList.toggle('has-bottom-nav', view === 'student' || view === 'admin');

    if (view === 'landing') {
      document.getElementById('header-subtitle').textContent = '每一份努力，都在发光';
      renderLanding();
    } else if (view === 'book') {
      renderBookView();
    } else if (view === 'search') {
      document.getElementById('header-subtitle').textContent = '搜索学生名字或 ID';
      renderSearchView();
      setTimeout(() => {
        const inp = document.getElementById('global-search-input');
        inp.focus();
      }, 60);
    } else if (view === 'student') {
      const st = getStudent(activeStudentId);
      document.getElementById('header-subtitle').textContent = st ? `欢迎你，${st.name}！` : '学生中心';
      renderStudentView();
    } else if (view === 'admin') {
      const tc = getTeacher(activeTeacherId);
      document.getElementById('header-subtitle').textContent = tc ? `${tc.name} · 管理工作台` : '管理工作台';
      renderAdminView();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Header Actions
  document.getElementById('brand-logo-btn').addEventListener('click', () => {
    if (activeStudentId) navigateTo('student');
    else if (activeTeacherId) navigateTo('admin');
    else navigateTo('landing');
  });

  document.getElementById('header-search-btn').addEventListener('click', () => {
    document.getElementById('global-search-input').value = '';
    document.getElementById('global-search-clear').hidden = true;
    navigateTo('search');
  });

  document.getElementById('header-logout-btn').addEventListener('click', () => {
    activeStudentId = null;
    activeTeacherId = null;
    selectedRecordGroupId = null;
    navigateTo('landing');
    showToast('已安全退出登录', 'default', 1800);
  });

  // ==================== VIEW 1: LANDING (Books -> Admin -> Leaderboard) ====================
  function renderLanding() {
    // 1. Bookshelf
    const shelf = document.getElementById('bookshelf-grid');
    if (state.books.length === 0) {
      shelf.innerHTML = '<div class="empty-state"><div class="empty-icon">📚</div><div>暂时没有书本，请老师登录后添加</div></div>';
    } else {
      shelf.innerHTML = state.books.map((b) => {
        const count = state.students.filter((s) => s.bookId === b.id).length;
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

    // 3. Leaderboard (strictly LAST)
    const filterSel = document.getElementById('leaderboard-book-filter');
    filterSel.innerHTML = `<option value="all">全部书本</option>` +
      state.books.map((b) => `<option value="${escapeHtml(b.id)}" ${lbBookFilter === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('');

    const list = state.students
      .filter((s) => lbBookFilter === 'all' || s.bookId === lbBookFilter)
      .slice()
      .sort((a, b) => (b.stars - a.stars) || (calcTotalEarned(b) - calcTotalEarned(a)))
      .slice(0, 12);

    const lbWrap = document.getElementById('leaderboard-list');
    if (list.length === 0) {
      lbWrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><div>暂无学生排行</div></div>';
      return;
    }

    lbWrap.innerHTML = list.map((s, idx) => {
      const rank = idx + 1;
      const rankLabel = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;
      const bk = getBook(s.bookId);
      return `
        <div class="lb-row ${rank <= 3 ? `rank-${rank}` : ''}">
          <div class="lb-rank">${rankLabel}</div>
          <div class="lb-avatar">${escapeHtml(s.avatar)}</div>
          <div class="lb-info">
            <div class="lb-name">${escapeHtml(s.name)} <span class="mini-id-code" style="margin-left:4px;">${escapeHtml(s.code)}</span></div>
            <div class="lb-meta">${escapeHtml(bk?.name || '未分书本')} · 累计 ${calcTotalEarned(s)} ⭐</div>
          </div>
          <div class="lb-score">⭐ ${s.stars}</div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('leaderboard-book-filter').addEventListener('change', (e) => {
    lbBookFilter = e.target.value;
    renderLanding();
  });

  // 3D Book Opening Animation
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
    requestAnimationFrame(() => {
      requestAnimationFrame(() => book3d.classList.add('opening'));
    });

    setTimeout(() => {
      document.getElementById('book-search-input').value = '';
      document.getElementById('book-search-clear').hidden = true;
      navigateTo('book');
      setTimeout(() => {
        overlay.hidden = true;
        book3d.classList.remove('opening');
      }, 140);
    }, 640);
  }

  // ==================== VIEW 2: INSIDE A BOOK ====================
  document.getElementById('back-to-shelf-btn').addEventListener('click', () => navigateTo('landing'));

  function renderStudentCardTile(s, actionText = '🔐 点击登录') {
    const bk = getBook(s.bookId);
    const lv = getLevelInfo(calcTotalEarned(s));
    const stripeColor = BOOK_THEME_COLORS[bk?.theme] || BOOK_THEME_COLORS.amber;
    return `
      <button class="mini-id-card" data-pick-student="${escapeHtml(s.id)}">
        <div class="mini-id-stripe" style="background:${stripeColor};"></div>
        <div class="mini-id-body">
          <div class="mini-id-top">
            <span>拾光小屋学生卡</span>
            <span>${escapeHtml(bk?.name || '成长组')}</span>
          </div>
          <div class="mini-id-row">
            <div class="mini-id-avatar">${escapeHtml(s.avatar)}</div>
            <div class="mini-id-info">
              <div class="mini-id-name">${escapeHtml(s.name)}</div>
              <div class="mini-id-code">ID: ${escapeHtml(s.code)}</div>
              <div class="muted-text" style="font-size:11.5px;">Lv.${lv.cur.level} ${escapeHtml(lv.cur.title)}</div>
            </div>
          </div>
          <div class="mini-id-stats">
            <span class="mini-id-stars">⭐ ${s.stars} 颗星</span>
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
    document.getElementById('book-open-desc').textContent = book.desc || '点击你的学生卡，输入密码即可登录';
    document.getElementById('book-open-banner').style.background = BOOK_THEME_COLORS[book.theme] || BOOK_THEME_COLORS.sky;

    const q = document.getElementById('book-search-input').value.trim().toLowerCase();
    document.getElementById('book-search-clear').hidden = !q;

    const list = state.students.filter((s) => {
      if (s.bookId !== book.id) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
    });

    const grid = document.getElementById('book-students-grid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><div>${q ? '没有找到匹配的学生名字或 ID' : '这本书里还没有学生，请老师在后台添加'}</div></div>`;
      return;
    }

    grid.innerHTML = list.map((s) => renderStudentCardTile(s, '🔐 登录学生卡')).join('');
    grid.querySelectorAll('[data-pick-student]').forEach((btn) => {
      btn.addEventListener('click', () => openStudentLockModal(btn.dataset.pickStudent));
    });
  }

  document.getElementById('book-search-input').addEventListener('input', renderBookView);
  document.getElementById('book-search-clear').addEventListener('click', () => {
    document.getElementById('book-search-input').value = '';
    renderBookView();
  });

  // ==================== VIEW 3: DEDICATED SEARCH PAGE ====================
  document.getElementById('search-back-btn').addEventListener('click', () => {
    navigateTo(prevView && prevView !== 'search' ? prevView : 'landing');
  });

  function renderSearchView() {
    const input = document.getElementById('global-search-input');
    const q = input.value.trim().toLowerCase();
    document.getElementById('global-search-clear').hidden = !q;
    const hintEl = document.getElementById('search-default-hint');
    hintEl.textContent = q ? `正在搜索：「${input.value.trim()}」` : '请搜索学生名字/ID';

    const list = q
      ? state.students.filter((s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
      : state.students;

    const wrap = document.getElementById('global-search-results');
    if (list.length === 0) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🙈</div><div>没有找到「${escapeHtml(input.value.trim())}」，请检查名字或学号 ID</div></div>`;
      return;
    }

    wrap.innerHTML = list.map((s) => renderStudentCardTile(s, activeTeacherId ? '👁️ 查看/加星' : '🔐 切换登录')).join('');
    wrap.querySelectorAll('[data-pick-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.pickStudent;
        if (activeTeacherId) {
          openQuickStudentProfileModal(sid);
        } else {
          openStudentLockModal(sid);
        }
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

  function openQuickStudentProfileModal(studentId) {
    const st = getStudent(studentId);
    if (!st) return;
    const bk = getBook(st.bookId);
    openModal({
      title: '🪪 学生资料与快捷操作',
      bodyHtml: `
        <div style="text-align:center;margin-bottom:12px;">
          <div style="font-size:48px;">${escapeHtml(st.avatar)}</div>
          <div style="font-size:19px;font-weight:900;">${escapeHtml(st.name)}</div>
          <div class="muted-text">ID: ${escapeHtml(st.code)} · ${escapeHtml(bk?.name || '')} · 可用 ⭐ <strong>${st.stars}</strong></div>
        </div>
        <div class="form-group">
          <label class="form-label" for="qs-reason">快捷奖惩原因</label>
          <input id="qs-reason" class="input" placeholder="例如：课堂表现非常棒" />
        </div>
        <div class="form-group">
          <label class="form-label" for="qs-stars">星星数量</label>
          <input id="qs-stars" type="number" class="input" value="3" min="1" max="100" />
        </div>
      `,
      footerButtons: [
        { label: '关闭', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '－ 扣除',
          className: 'btn coral',
          onClick: (c) => {
            const amt = Math.max(1, Number(document.getElementById('qs-stars').value) || 1);
            const reason = document.getElementById('qs-reason').value.trim() || '老师调整扣除';
            const actual = Math.min(st.stars, amt);
            st.stars = Math.max(0, st.stars - amt);
            st.records.unshift({ id: uid('rec'), type: 'spend', title: reason, emoji: '📝', stars: actual, dateKey: formatDateKey(), timestamp: Date.now() });
            saveState(); c(); renderSearchView(); showToast(`已扣除 ${st.name} ${actual} ⭐`, 'warn');
          }
        },
        {
          label: '＋ 奖励星星',
          className: 'btn mint',
          onClick: (c) => {
            const amt = Math.max(1, Number(document.getElementById('qs-stars').value) || 1);
            const reason = document.getElementById('qs-reason').value.trim() || '老师特别表扬';
            st.stars += amt;
            st.records.unshift({ id: uid('rec'), type: 'earn', title: reason, emoji: '🌟', stars: amt, dateKey: formatDateKey(), timestamp: Date.now() });
            saveState(); burstConfetti(28); c(); renderSearchView(); showToast(`已奖励 ${st.name} +${amt} ⭐`, 'success');
          }
        }
      ]
    });
  }

  // ==================== PADLOCK PASSWORD MODAL (Keypad + Keyboard Enter!) ====================
  const lockModal = document.getElementById('lock-modal');
  const lockVisual = document.getElementById('padlock-visual');
  const lockInput = document.getElementById('padlock-input');
  const lockDots = document.getElementById('padlock-dots');
  const lockError = document.getElementById('lock-error');
  const lockTeacherPicker = document.getElementById('lock-teacher-picker');
  const lockTeacherSelect = document.getElementById('lock-teacher-select');
  const lockAdminEmailWrap = document.getElementById('lock-admin-email-wrap');
  const lockAdminEmail = document.getElementById('lock-admin-email');
  let lockContext = null; // { mode: 'student'|'admin', studentId? }

  function openStudentLockModal(studentId) {
    const st = getStudent(studentId);
    if (!st) return;
    lockContext = { mode: 'student', studentId };
    document.getElementById('lock-who-avatar').textContent = st.avatar;
    document.getElementById('lock-modal-title').textContent = `${st.name} · 学生卡解锁`;
    document.getElementById('lock-who-sub').textContent = `ID: ${st.code} · 输入密码后按 Enter 登录`;
    document.getElementById('lock-hint').textContent = '请输入你的 4 位数字 PIN';
    lockAdminEmailWrap.hidden = true;
    lockTeacherPicker.hidden = true;
    resetLockModal();
  }

  document.getElementById('open-admin-login-btn').addEventListener('click', openAdminLockModal);
  function openAdminLockModal() {
  lockContext = { mode: 'admin' };

  const teacherOptions = state.teachers.map((t) =>
    `<option value="${escapeHtml(t.id)}">
      ${escapeHtml(t.avatar || '👩‍🏫')} ${escapeHtml(t.name)}
      （老师）
    </option>`
  ).join('');

  lockTeacherSelect.innerHTML = `
    ${teacherOptions}
    <option value="__admin__">🔐 机构管理员（邮箱登录）</option>
  `;

  document.getElementById('lock-who-avatar').textContent = '🔐';
  document.getElementById('lock-modal-title').textContent = '管理员 / 老师密码锁';
  document.getElementById('lock-who-sub').textContent = '选择账号并输入密码，按 Enter 即可进入';
  document.getElementById('lock-hint').textContent = '老师使用 4 位 PIN；管理员使用邮箱和 4 位 PIN';

  lockTeacherPicker.hidden = false;
  lockAdminEmailWrap.hidden = true;
  lockAdminEmail.value = '';

  updateAdminEmailVisibility();
  resetLockModal();
}

  function updateAdminEmailVisibility() {
  const selected = getTeacher(lockTeacherSelect.value);

  const isAdmin =
    lockTeacherSelect.value === '__admin__' ||
    (selected && (
      selected.role === 'admin' ||
      selected.role === 'super_admin'
    ));

  lockAdminEmailWrap.hidden = !isAdmin;

  if (isAdmin) {
    lockAdminEmail.focus();
  }
}

  function resetLockModal() {
    lockInput.value = '';
    lockError.textContent = '';
    lockVisual.classList.remove('unlocked', 'shake');
    updateLockDots();
    lockModal.hidden = false;
    setTimeout(() => lockInput.focus(), 80);
  }

  function updateLockDots() {
    const len = lockInput.value.length;
    const total = Math.max(4, len);
    lockDots.innerHTML = Array.from({ length: total }, (_, i) =>
      `<span class="${i < len ? 'filled' : ''}"></span>`
    ).join('');
  }

  async function submitPadlock() {
    if (!lockContext) return;
    const entered = lockInput.value.trim();
    if (!entered) { lockError.textContent = '请先输入密码哦'; return; }
    if (!window.GrowHubCloud) { triggerLockError('云端登录模块未加载，请刷新页面'); return; }
    lockError.textContent = '正在安全登录…';
    const submitBtn = document.getElementById('lock-submit-btn');
    submitBtn.disabled = true;
    try {
      let account, role, selected;
      if (lockContext.mode === 'student') {
        selected = getStudent(lockContext.studentId);
        if (!selected) throw new Error('找不到学生资料');
        account = selected.code; role = 'student';
      } else {
  const selectedId = lockTeacherSelect.value;
  selected = getTeacher(selectedId);

  const isAdmin =
    selectedId === '__admin__' ||
    (selected && (
      selected.role === 'admin' ||
      selected.role === 'super_admin'
    ));

  if (isAdmin) {
    role = 'admin';
    account = lockAdminEmail.value.trim().toLowerCase();

    selected = selected || {
      id: null,
      name: '机构管理员',
      avatar: '🔐',
      role: 'admin'
    };

    if (!account) throw new Error('请输入管理员邮箱');
  } else {
    if (!selected) throw new Error('请先选择账号');

    role = 'teupdateTeacheracher';
    account = selected.email;

    if (!account) {
      throw new Error('该老师账号缺少登录邮箱，请联系管理员');
    }
  }
}
      if (!/^\d{4}$/.test(entered)) throw new Error('请输入 4 位数字 PIN');
      await window.GrowHubCloud.init();
      try {
        await window.GrowHubCloud.signIn(account, entered, role);
      } catch (loginError) {
        if (role !== 'admin' || loginError.code !== 'ADMIN_PIN_NOT_SET') throw loginError;
        const oldPassword = window.prompt('这是管理员首次设置 PIN。请输入原 Supabase 登录密码进行身份验证（不会保存）。');
        if (!oldPassword) throw new Error('已取消首次 PIN 设置');
        await window.GrowHubCloud.initializeAdminPin(account, oldPassword, entered);
      }
      state = await window.GrowHubCloud.loadOrganizationState();
      if (role === 'admin') {
        const adminUser = window.GrowHubCloud.user;
        if (!state.teachers.some(x => x.id === adminUser.id)) {
          state.teachers.unshift({ id: adminUser.id, name: selected.name || '机构管理员', role: 'admin',
            avatar: selected.avatar || '🔐', email: adminUser.email, subjectId: null });
        }
      }
      saveState();
      lockVisual.classList.add('unlocked');
      setTimeout(() => {
        lockModal.hidden = true;
        if (role === 'student') {
          const st = state.students.find(x => x.id === selected.id || x.code === selected.code);
          if (!st) throw new Error('云端找不到该学生资料');
          activeTeacherId = null; activeStudentId = st.id; studentTab = 'record';
          selectedRecordGroupId = null; navigateTo('student');
          showToast(`欢迎回来，${st.avatar} ${st.name}！`, 'success');
        } else {
          const tc = state.teachers.find(x => x.email && x.email.toLowerCase() === String(account).toLowerCase())
            || state.teachers.find(x => x.id === window.GrowHubCloud.user.id) || selected;
          activeStudentId = null; activeTeacherId = tc.id; adminTab = 'inbox';
          navigateTo('admin'); showToast(`欢迎您，${tc.name}！`, 'success');
        }
      }, 250);
    } catch (error) {
      triggerLockError(error?.message || '登录失败，请检查账号和密码');
    } finally { submitBtn.disabled = false; }
  }

  function triggerLockError(msg) {
    lockError.textContent = msg;
    lockInput.value = '';
    updateLockDots();
    lockVisual.classList.remove('shake');
    void lockVisual.offsetWidth;
    lockVisual.classList.add('shake');
    lockInput.focus();
  }

  lockInput.addEventListener('input', () => {
    lockInput.value = lockInput.value.replace(/\D/g, '').slice(0, 4);
    lockError.textContent = '';
    updateLockDots();
  });
  lockInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitPadlock();
    }
  });
  document.getElementById('lock-submit-btn').addEventListener('click', submitPadlock);
  document.getElementById('lock-modal-close').addEventListener('click', () => { lockModal.hidden = true; });
  lockModal.addEventListener('click', (e) => { if (e.target === lockModal) lockModal.hidden = true; });

  document.getElementById('lock-keypad').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-k]');
    if (!btn) return;
    const k = btn.dataset.k;
    lockError.textContent = '';
    if (k === 'clear') lockInput.value = '';
    else if (k === 'back') lockInput.value = lockInput.value.slice(0, -1);
    else if (lockInput.value.length < 4) lockInput.value += k;
    updateLockDots();
    lockInput.focus();
  });

  // ==================== VIEW 4: STUDENT PORTAL ====================
  document.querySelectorAll('[data-st-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studentTab = btn.dataset.stTab;
      renderStudentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  function renderStudentCardFull(st) {
    const bk = getBook(st.bookId);
    const total = calcTotalEarned(st);
    const lv = getLevelInfo(total);
    document.getElementById('id-card-stripe').style.background = BOOK_THEME_COLORS[bk?.theme] || BOOK_THEME_COLORS.amber;
    document.getElementById('sc-book-name').textContent = bk?.name || '成长组';
    document.getElementById('sc-avatar').textContent = st.avatar;
    document.getElementById('sc-name').textContent = st.name;
    document.getElementById('sc-level').textContent = `Lv.${lv.cur.level} ${lv.cur.title}`;
    document.getElementById('sc-id').textContent = `ID: ${st.code}`;
    document.getElementById('sc-streak').textContent = `🔥 ${calcStreak(st.records)} 天`;
    document.getElementById('sc-stars').textContent = st.stars;
    document.getElementById('sc-progress-bar').style.width = `${lv.pct}%`;
    document.getElementById('sc-today').textContent = `今日获得 +${calcTodayEarned(st)} ⭐`;
    document.getElementById('sc-level-next').textContent = lv.next ? `距下一级还差 ${lv.needed} ⭐` : '已达最高荣誉 🎉';
  }

  function renderStudentView() {
    const st = getStudent(activeStudentId);
    if (!st) { navigateTo('landing'); return; }
    renderStudentCardFull(st);

    const pendingCount = state.requests.filter((r) => r.studentId === st.id && r.status === 'pending').length;
    const hDot = document.getElementById('st-history-dot');
    hDot.hidden = pendingCount === 0;

    document.querySelectorAll('[data-st-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.stTab === studentTab);
    });
    document.querySelectorAll('.st-panel').forEach((p) => {
      p.hidden = p.id !== `st-tab-${studentTab}`;
      p.classList.toggle('active', p.id === `st-tab-${studentTab}`);
    });

    if (studentTab === 'record') renderStudentRecordTab(st);
    if (studentTab === 'gifts') renderStudentGiftsTab(st);
    if (studentTab === 'challenges') renderStudentChallengesTab(st);
    if (studentTab === 'history') renderStudentHistoryTab(st);
    if (studentTab === 'growth') renderStudentGrowthTab(st);
  }

  // Student Tab 1: Two-step 记一笔
  function renderStudentRecordTab(st) {
    const mode = state.settings.managementMode; // 'subject' | 'teacher'
    document.getElementById('step-1-title').textContent = mode === 'teacher' ? '先选择老师' : '先选择科目';
    document.getElementById('step-1-hint').textContent = mode === 'teacher'
      ? '选好对应的老师后，才会出现该老师的记一笔选项'
      : '选好对应的科目后，才会出现该科目的记一笔选项';

    const groups = mode === 'teacher'
      ? state.teachers.filter((t) => t.role !== 'admin' || state.tasks.some((tk) => tk.teacherId === t.id))
      : state.subjects;

    const selWrap = document.getElementById('record-group-selector');
    selWrap.innerHTML = groups.map((g) => {
      const icon = mode === 'teacher' ? g.avatar : g.emoji;
      const groupSubjectIds = Array.isArray(g.subjectIds) ? g.subjectIds : (g.subjectId ? [g.subjectId] : []);
      const sub = mode === 'teacher'
        ? (groupSubjectIds.map(id => getSubject(id)?.name).filter(Boolean).join('、') || '老师')
        : '点击查看选项';
      const active = selectedRecordGroupId === g.id;
      return `
        <button class="sel-card ${active ? 'selected' : ''}" data-group-id="${escapeHtml(g.id)}">
          <span class="sel-card-icon">${escapeHtml(icon || '⭐')}</span>
          <div>
            <div class="sel-card-name">${escapeHtml(g.name)}</div>
            <div class="sel-card-sub">${escapeHtml(sub)}</div>
          </div>
        </button>
      `;
    }).join('');

    selWrap.querySelectorAll('[data-group-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRecordGroupId = btn.dataset.groupId;
        renderStudentRecordTab(st);
      });
    });

    const step2Card = document.getElementById('record-step-2-card');
    const resetBtn = document.getElementById('reset-record-step-btn');
    if (!selectedRecordGroupId || !groups.some((g) => g.id === selectedRecordGroupId)) {
      step2Card.hidden = true;
      resetBtn.hidden = true;
      return;
    }

    step2Card.hidden = false;
    resetBtn.hidden = false;
    const chosenGroup = groups.find((g) => g.id === selectedRecordGroupId);
    document.getElementById('step-2-title').textContent = `「${chosenGroup.name}」的优异表现选项`;

    const matchingTasks = state.tasks.filter((t) =>
      mode === 'teacher' ? t.teacherId === selectedRecordGroupId : t.subjectId === selectedRecordGroupId
    );

    const grid = document.getElementById('student-task-grid');
    if (matchingTasks.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><div>这个分类下暂无预设选项，可以在下面自己写一笔～</div></div>';
    } else {
      grid.innerHTML = matchingTasks.map((t) => `
        <button class="task-card" data-do-task="${escapeHtml(t.id)}">
          <div class="task-icon-wrap">${escapeHtml(t.emoji || '⭐')}</div>
          <div class="task-title">${escapeHtml(t.title)}</div>
          <div class="task-reward-pill">⏳ 待老师审核</div>
        </button>
      `).join('');

      grid.querySelectorAll('[data-do-task]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const task = state.tasks.find((t) => t.id === btn.dataset.doTask);
          if (!task) return;
          btn.disabled = true;
          try {
            await window.GrowHubCloud.submitBehaviorOption(task.id);
            state = await window.GrowHubCloud.loadOrganizationState();
            saveState();
            renderStudentView();
            showToast(`已提交「${task.title}」，等待老师审核后发放星星`, 'success');
          } catch (error) {
            showToast(error?.message || '提交失败，请稍后再试', 'warn');
            btn.disabled = false;
          }
        });
      });
    }
  }

  document.getElementById('reset-record-step-btn').addEventListener('click', () => {
    selectedRecordGroupId = null;
    renderStudentRecordTab(getStudent(activeStudentId));
  });

  // Custom self-entry deed (sends to chosen teacher/subject!)
  document.getElementById('open-custom-deed-btn').addEventListener('click', () => {
    const st = getStudent(activeStudentId);
    if (!st || !selectedRecordGroupId) return;
    const mode = state.settings.managementMode;
    const chosenGroup = mode === 'teacher' ? getTeacher(selectedRecordGroupId) : getSubject(selectedRecordGroupId);
    let chosenStars = 2;

    openModal({
      title: `🌈 记一笔：${chosenGroup?.name || ''}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="cd-title">我做了什么棒棒的事？</label>
          <input id="cd-title" class="input" placeholder="例如：主动帮同学讲题" maxlength="40" />
        </div>
        <div class="form-group">
          <label class="form-label">想申请几颗星星？</label>
          <div class="star-choice-row" id="cd-stars-row">
            ${[1, 2, 3, 5].map((n) => `<button type="button" class="star-choice ${n === 2 ? 'selected' : ''}" data-n="${n}">⭐ ${n}</button>`).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="cd-note">想对老师说的话（选填）</label>
          <textarea id="cd-note" class="textarea" placeholder="补充细节，老师看了更容易通过哦"></textarea>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '提交给老师确认',
          className: 'btn primary',
          onClick: async (c) => {
            const title = document.getElementById('cd-title').value.trim();
            if (!title) { showToast('先写下你的优异表现吧～', 'warn'); return; }
            const note = document.getElementById('cd-note').value.trim();
            try {
              await window.GrowHubCloud.submitCustomBehavior(
                title, chosenStars, mode === 'teacher' ? 'teacher' : 'subject', selectedRecordGroupId, note
              );
              state = await window.GrowHubCloud.loadOrganizationState();
              c();
              studentTab = 'history';
              renderStudentView();
              showToast('已发给老师确认啦！可以在「兑换记录」查看进度', 'success');
            } catch (err) {
              showToast(err.message || '提交失败，请稍后重试', 'warn');
            }
          }
        }
      ]
    });
    modalBody.querySelectorAll('.star-choice').forEach((b) => {
      b.addEventListener('click', () => {
        chosenStars = Number(b.dataset.n);
        modalBody.querySelectorAll('.star-choice').forEach((x) => x.classList.toggle('selected', x === b));
      });
    });
  });

  // Student Tab 2: Gifts (supports real photos or emoji + routing to single teacher or all!)
  function renderStudentGiftsTab(st) {
    const chipsWrap = document.getElementById('gift-filter-chips');
    const chips = [
      { id: 'all', label: '全部礼物' },
      { id: 'group:all', label: '🌟 全体老师提供' },
      ...state.subjects.map((s) => ({ id: `sub:${s.id}`, label: `${s.emoji} ${s.name}` })),
      ...state.teachers.filter((t) => state.gifts.some((g) => g.ownerType === 'teacher' && g.teacherId === t.id)).map((t) => ({ id: `tc:${t.id}`, label: `${t.avatar} ${t.name}` }))
    ];
    chipsWrap.innerHTML = chips.map((c) =>
      `<button class="cat-chip ${giftFilter === c.id ? 'active' : ''}" data-gf="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
    ).join('');
    chipsWrap.querySelectorAll('[data-gf]').forEach((b) => {
      b.addEventListener('click', () => { giftFilter = b.dataset.gf; renderStudentGiftsTab(st); });
    });

    const filtered = state.gifts.filter((g) => {
      if (giftFilter === 'all') return true;
      if (giftFilter === 'group:all') return g.ownerType === 'all';
      if (giftFilter.startsWith('sub:')) return g.subjectId === giftFilter.slice(4);
      if (giftFilter.startsWith('tc:')) return g.ownerType === 'teacher' && g.teacherId === giftFilter.slice(3);
      return true;
    });

    const affordableCount = filtered.filter((g) => st.stars >= g.cost).length;
    document.getElementById('gift-affordable-hint').textContent = affordableCount > 0 ? `有 ${affordableCount} 份礼物可以申请兑换啦！` : '再攒攒星星哦';

    const grid = document.getElementById('student-gift-grid');
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🎁</div><div>这个分类暂时没有礼物哦</div></div>';
      return;
    }

    grid.innerHTML = filtered.map((g) => {
      const ok = st.stars >= g.cost;
      const pct = Math.min(100, Math.round((st.stars / g.cost) * 100));
      const ownerBadge = g.ownerType === 'all'
        ? '<span class="reward-owner-badge all">全体老师提供</span>'
        : g.ownerType === 'teacher'
          ? `<span class="reward-owner-badge">${escapeHtml(getTeacher(g.teacherId)?.name || '个人老师')}</span>`
          : `<span class="reward-owner-badge">${escapeHtml(getSubject(g.subjectId)?.name || '科目礼物')}</span>`;

      const mediaHtml = g.photo
        ? `<img src="${escapeHtml(g.photo)}" alt="${escapeHtml(g.title)}" />`
        : `<span class="reward-emoji">${escapeHtml(g.emoji || '🎁')}</span>`;

      return `
        <div class="reward-card ${ok ? 'affordable' : ''}">
          <div class="reward-media" data-preview="${escapeHtml(g.photo || '')}">
            ${ownerBadge}
            ${mediaHtml}
          </div>
          <div class="reward-content">
            <div class="reward-title">${escapeHtml(g.title)}</div>
            <div class="reward-desc">${escapeHtml(g.desc || '')}</div>
            <div class="reward-cost">⭐ ${g.cost} 颗星</div>
            <div class="progress-track"><div class="progress-fill ${ok ? 'mint' : 'coral'}" style="width:${pct}%"></div></div>
            <div class="reward-gap ${ok ? 'ready' : ''}">${ok ? '可以申请兑换啦 ✨' : `还差 ${g.cost - st.stars} 颗星`}</div>
            <button class="btn block sm ${ok ? 'coral' : 'ghost'}" data-req-gift="${escapeHtml(g.id)}" ${ok ? '' : 'disabled'}>
              ${ok ? '申请兑换 🎁' : '继续加油'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-preview]').forEach((m) => {
      if (m.dataset.preview) m.addEventListener('click', () => showLightbox(m.dataset.preview));
    });
    grid.querySelectorAll('[data-req-gift]').forEach((btn) => {
      btn.addEventListener('click', () => openGiftRequestModal(st, btn.dataset.reqGift));
    });
  }

  function openGiftRequestModal(st, giftId) {
    const gift = state.gifts.find((g) => g.id === giftId);
    if (!gift || st.stars < gift.cost) return;
    const targetLabel = formatTargetLabel(gift.ownerType, gift.teacherId, gift.subjectId);

    openModal({
      title: '🎁 提交礼物兑换申请',
      bodyHtml: `
        <div style="text-align:center;margin-bottom:10px;">
          ${gift.photo ? `<img src="${escapeHtml(gift.photo)}" style="width:110px;height:86px;object-fit:cover;border-radius:14px;border:2px solid #eadbc6;" />` : `<div style="font-size:48px;">${escapeHtml(gift.emoji || '🎁')}</div>`}
          <div style="font-size:17px;font-weight:900;margin-top:6px;">${escapeHtml(gift.title)}</div>
          <div style="margin-top:6px;"><span class="target-tag ${gift.ownerType === 'all' ? 'all' : ''}">${escapeHtml(targetLabel)}</span></div>
          <p class="muted-text" style="margin-top:6px;">需要 <strong>⭐ ${gift.cost}</strong> 颗星（提交时暂扣，若老师退回会自动退还）</p>
        </div>
        <div class="form-group">
          <label class="form-label" for="gf-req-note">给老师的留言 / 备注（选填）</label>
          <textarea id="gf-req-note" class="textarea" placeholder="例如：我想选蓝色款的！"></textarea>
        </div>
      `,
      footerButtons: [
        { label: '先取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '确认提交申请',
          className: 'btn coral',
          onClick: async (c) => {
            const note = document.getElementById('gf-req-note').value.trim();
            try {
              await window.GrowHubCloud.requestRedemption(gift.id, 1, note);
              state = await window.GrowHubCloud.loadOrganizationState();
              const refreshedStudent = state.students.find(x => x.id === st.id);
              c();
              burstConfetti(36);
              studentTab = 'history';
              renderStudentView();
              showToast(`已提交给「${targetLabel.replace('发给：', '').replace('仅发给：', '')}」啦！`, 'success');
            } catch (err) {
              showToast(err.message || '兑换申请失败，请稍后重试', 'warn');
            }
          }
        }
      ]
    });
  }

  // Student Tab 3: Challenges Board
  function renderStudentChallengesTab(st) {
    const wrap = document.getElementById('student-challenge-list');
    if (state.challenges.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><div>老师暂时还没有发布挑战任务哦</div></div>';
      return;
    }

    wrap.innerHTML = state.challenges.map((ch) => {
      const sub = getSubject(ch.subjectId);
      const tc = getTeacher(ch.teacherId);
      const myReq = state.requests.find((r) => r.kind === 'challenge' && r.challengeId === ch.id && r.studentId === st.id);
      const statusHtml = myReq
        ? `<span class="status-tag ${myReq.status}">${myReq.status === 'pending' ? '等待老师审核' : myReq.status === 'approved' ? '已完成 ✓' : '需重交'}</span>`
        : '';

      return `
        <div class="challenge-card">
          <div class="challenge-top">
            <div class="challenge-title">🏆 ${escapeHtml(ch.title)}</div>
            <span class="challenge-date">📅 日期：${escapeHtml(ch.date || '长期有效')}</span>
          </div>
          <div class="challenge-block"><strong>📋 任务要求：</strong>${escapeHtml(ch.requirement)}</div>
          <div class="challenge-block"><strong>📎 提交证据：</strong>${escapeHtml(ch.evidence)}</div>
          <div class="challenge-footer">
            <div class="challenge-meta-tags">
              <span class="task-reward-pill">⭐ +${ch.stars}</span>
              ${sub ? `<span class="target-tag">${escapeHtml(sub.emoji)} ${escapeHtml(sub.name)}</span>` : ''}
              ${tc ? `<span class="target-tag">${escapeHtml(tc.name)}发布</span>` : ''}
              ${statusHtml}
            </div>
            <button class="btn primary sm" data-submit-ch="${escapeHtml(ch.id)}" ${myReq && myReq.status === 'approved' ? 'disabled' : ''}>
              ${myReq && myReq.status === 'approved' ? '已领奖' : '提交证据 📤'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-submit-ch]').forEach((btn) => {
      btn.addEventListener('click', () => openChallengeSubmitModal(st, btn.dataset.submitCh));
    });
  }

  function openChallengeSubmitModal(st, chId) {
    const ch = state.challenges.find((c) => c.id === chId);
    if (!ch) return;
    let evidencePhoto = '';

    openModal({
      title: `🏆 提交挑战：${ch.title}`,
      bodyHtml: `
        <div class="challenge-block" style="margin-top:0;margin-bottom:10px;">
          <strong>需要证据：</strong>${escapeHtml(ch.evidence)}
        </div>
        <div class="form-group">
          <label class="form-label" for="ch-sub-note">完成说明 / 证据文字</label>
          <textarea id="ch-sub-note" class="textarea" placeholder="写下你的完成情况，或附上照片..."></textarea>
        </div>
        <div class="form-group">
          <label class="form-label">上传证据照片（选填）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="ch-photo-preview">📷</div>
            <label class="btn ghost sm file-label">
              选择照片
              <input type="file" id="ch-photo-input" accept="image/*" hidden />
            </label>
            <button type="button" class="btn danger xs" id="ch-photo-clear" hidden>移除</button>
          </div>
        </div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '提交给老师审核',
          className: 'btn primary',
          onClick: async (c) => {
            const note = document.getElementById('ch-sub-note').value.trim();
            if (!note && !evidencePhoto) {
              showToast('请填写完成说明或上传一张证据照片哦', 'warn');
              return;
            }
            try {
              let evidenceUrl = null;
              if (evidencePhoto) {
                const blob = await (await fetch(evidencePhoto)).blob();
                const file = new File([blob], `challenge-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' });
                evidenceUrl = await window.GrowHubCloud.uploadImage(file, 'challenge-evidence');
              }
              await window.GrowHubCloud.submitChallenge(ch.id, evidenceUrl, note);
              state = await window.GrowHubCloud.loadOrganizationState();
              c();
              renderStudentView();
              showToast('挑战证据已提交！等老师确认后就加星星啦', 'success');
            } catch (err) {
              showToast(err.message || '挑战提交失败，请稍后重试', 'warn');
            }
          }
        }
      ]
    });

    document.getElementById('ch-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        evidencePhoto = await compressImageFile(f);
        document.getElementById('ch-photo-preview').innerHTML = `<img src="${evidencePhoto}" alt="证据预览" />`;
        document.getElementById('ch-photo-clear').hidden = false;
      } catch {
        showToast('图片处理失败，请换一张照片', 'warn');
      }
    });
    document.getElementById('ch-photo-clear').addEventListener('click', () => {
      evidencePhoto = '';
      document.getElementById('ch-photo-preview').textContent = '📷';
      document.getElementById('ch-photo-clear').hidden = true;
    });
  }

  // Student Tab 4: Dedicated Redemption & Application History Page!
  document.getElementById('student-history-filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hfilter]');
    if (!b) return;
    stHistoryFilter = b.dataset.hfilter;
    document.querySelectorAll('#student-history-filters .cat-chip').forEach((c) => c.classList.toggle('active', c === b));
    renderStudentHistoryTab(getStudent(activeStudentId));
  });

  function renderRequestCardHtml(r, isAdminView = false) {
    const statusText = r.status === 'pending' ? '待审核' : r.status === 'approved' ? '已通过 ✓' : '已退回';
    const kindText = r.kind === 'gift' ? '礼物兑换' : r.kind === 'challenge' ? '挑战证据' : '记一笔申请';
    const targetText = formatTargetLabel(r.targetType, r.targetTeacherId, r.targetSubjectId);
    const thumb = r.photo
      ? `<img src="${escapeHtml(r.photo)}" alt="" data-preview="${escapeHtml(r.photo)}" />`
      : escapeHtml(r.emoji || '🎁');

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
                <span>• ${r.kind === 'gift' ? `消耗 ⭐${r.stars}` : `奖励 +${r.stars}⭐`}</span>
                <span>• ${formatDateTime(r.createdAt)}</span>
              </div>
              <div style="margin-top:4px;">
                <span class="target-tag ${r.targetType === 'all' ? 'all' : ''}">${escapeHtml(targetText)}</span>
              </div>
            </div>
          </div>
          <span class="status-tag ${escapeHtml(r.status)}">${statusText}</span>
        </div>

        ${r.studentNote ? `<div class="req-note"><strong>学生说明：</strong>${escapeHtml(r.studentNote)}</div>` : ''}
        ${r.evidencePhoto ? `<img class="req-evidence-img" src="${escapeHtml(r.evidencePhoto)}" alt="挑战证据" data-preview="${escapeHtml(r.evidencePhoto)}" />` : ''}
        ${r.adminNote ? `<div class="req-reply"><strong>💬 老师回复${r.handledBy ? `（${escapeHtml(r.handledBy)}）` : ''}：</strong>${escapeHtml(r.adminNote)}</div>` : (r.handledBy ? `<div class="req-reply">处理人：${escapeHtml(r.handledBy)}</div>` : '')}

        ${isAdminView && r.status === 'pending' ? `
          <div class="req-admin-box">
            <label class="form-label" for="reply-${escapeHtml(r.id)}">老师回复 / 批注文本框（发送给学生看）</label>
            <textarea id="reply-${escapeHtml(r.id)}" class="textarea" rows="2" placeholder="输入领取时间、表扬鼓励或退回原因..."></textarea>
            <div class="req-admin-actions">
              <button class="btn danger sm" data-handle-req="${escapeHtml(r.id)}" data-decision="rejected">退回</button>
              <button class="btn mint sm" data-handle-req="${escapeHtml(r.id)}" data-decision="approved">通过并回复 ✓</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderStudentHistoryTab(st) {
    const list = state.requests.filter((r) => {
      if (r.studentId !== st.id) return false;
      if (stHistoryFilter !== 'all' && r.status !== stHistoryFilter) return false;
      return true;
    });
    const wrap = document.getElementById('student-request-history-list');
    if (list.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><div>暂时没有相关申请记录</div></div>';
      return;
    }
    wrap.innerHTML = list.map((r) => renderRequestCardHtml(r, false)).join('');
    wrap.querySelectorAll('[data-preview]').forEach((img) => {
      img.addEventListener('click', () => showLightbox(img.dataset.preview));
    });
  }

  // Student Tab 5: Growth Book (Calendar, Badges, Logs)
  document.getElementById('cal-prev-btn').addEventListener('click', () => {
    calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
    renderStudentGrowthTab(getStudent(activeStudentId));
  });
  document.getElementById('cal-next-btn').addEventListener('click', () => {
    calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
    renderStudentGrowthTab(getStudent(activeStudentId));
  });

  function renderStudentGrowthTab(st) {
    document.getElementById('cal-month-title').textContent = `${calYear}年${calMonth + 1}月`;
    const daily = {};
    (st.records || []).forEach((r) => { if (r.type === 'earn') daily[r.dateKey] = (daily[r.dateKey] || 0) + r.stars; });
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
    grid.querySelectorAll('[data-dk]').forEach((b) => {
      b.addEventListener('click', () => { selectedDateKey = b.dataset.dk; renderStudentGrowthTab(st); });
    });

    const dayRecs = (st.records || []).filter((r) => r.dateKey === selectedDateKey);
    document.getElementById('cal-day-detail').innerHTML = dayRecs.length
      ? `<div class="history-list">${dayRecs.map((r) => `
          <div class="history-item">
            <div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div>
            <div class="history-body"><div class="history-title">${escapeHtml(r.title)}</div><div class="history-meta">${formatDateTime(r.timestamp)}</div></div>
            <div class="history-delta ${r.type === 'earn' ? 'plus' : 'minus'}">${r.type === 'earn' ? '+' : '-'}${r.stars} ⭐</div>
          </div>`).join('')}</div>`
      : `<div class="muted-text" style="text-align:center;">${selectedDateKey} 暂无记录</div>`;

    const unlocked = BADGE_DEFS.filter((b) => b.check(st, state));
    document.getElementById('badges-summary').textContent = `已解锁 ${unlocked.length}/${BADGE_DEFS.length}`;
    document.getElementById('badges-grid').innerHTML = BADGE_DEFS.map((b) => `
      <div class="badge-card ${unlocked.includes(b) ? 'unlocked' : ''}">
        <div class="badge-icon">${b.icon}</div>
        <div class="badge-name">${escapeHtml(b.name)}</div>
        <div class="badge-desc">${escapeHtml(b.desc)}</div>
      </div>
    `).join('');

    document.getElementById('student-star-logs').innerHTML = (st.records || []).slice(0, 40).map((r) => `
      <div class="history-item">
        <div class="history-icon">${escapeHtml(r.emoji || '⭐')}</div>
        <div class="history-body"><div class="history-title">${escapeHtml(r.title)}</div><div class="history-meta">${formatDateTime(r.timestamp)}</div></div>
        <div class="history-delta ${r.type === 'earn' ? 'plus' : 'minus'}">${r.type === 'earn' ? '+' : '-'}${r.stars} ⭐</div>
      </div>`).join('') || '<div class="muted-text" style="text-align:center;">暂无记录</div>';
  }

  // ==================== VIEW 5: ADMIN / TEACHER CONSOLE ====================
  document.querySelectorAll('[data-ad-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminTab = btn.dataset.adTab;
      renderAdminView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  document.getElementById('admin-subject-select').addEventListener('change', (e) => {
    const tc = getTeacher(activeTeacherId);
    if (!tc) return;
    tc.subjectIds = Array.isArray(tc.subjectIds) ? tc.subjectIds : (tc.subjectId ? [tc.subjectId] : []);
    tc.subjectId = e.target.value;
    saveState();
    renderAdminView();
    showToast(`已切换当前科目为：${getSubject(tc.subjectId)?.name || ''}`, 'success');
  });

  document.getElementById('admin-mode-select').addEventListener('change', (e) => {
    state.settings.managementMode = e.target.value;
    saveState();
    showToast(e.target.value === 'teacher' ? '学生记一笔已改为：先选老师' : '学生记一笔已改为：先选科目', 'success');
  });

  document.getElementById('admin-inbox-scope').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scope]');
    if (!b) return;
    adminInboxScope = b.dataset.scope;
    document.querySelectorAll('#admin-inbox-scope .filter-pill').forEach((p) => p.classList.toggle('active', p === b));
    renderAdminInbox(getTeacher(activeTeacherId));
  });

  function renderAdminView() {
    const tc = getTeacher(activeTeacherId);
    if (!tc) { navigateTo('landing'); return; }

    document.getElementById('admin-avatar').textContent = tc.avatar;
    document.getElementById('admin-name').textContent = tc.name;
    document.getElementById('admin-role-pill').textContent = tc.role === 'admin' ? '超级管理员' : '老师';
    const assignedSubjectIds = Array.isArray(tc.subjectIds) ? tc.subjectIds : (tc.subjectId ? [tc.subjectId] : []);
    const assignedSubjects = state.subjects.filter(s => assignedSubjectIds.includes(s.id));
    if (!assignedSubjectIds.includes(tc.subjectId)) tc.subjectId = assignedSubjectIds[0] || '';
    document.getElementById('admin-scope-desc').textContent = `负责科目：${assignedSubjects.map(s => s.name).join('、') || '未选科目'} · 可接收发给我及全体老师的请求`;

    document.getElementById('admin-subject-select').innerHTML = assignedSubjects.map((s) =>
      `<option value="${escapeHtml(s.id)}" ${tc.subjectId === s.id ? 'selected' : ''}>${escapeHtml(s.emoji)} ${escapeHtml(s.name)}</option>`
    ).join('') || '<option value="">尚未分配科目</option>';
    document.getElementById('admin-mode-select').value = state.settings.managementMode || 'subject';

    const myPending = state.requests.filter((r) => r.status === 'pending' && requestMatchesTeacher(r, tc)).length;
    document.getElementById('ad-inbox-dot').hidden = myPending === 0;

    document.querySelectorAll('[data-ad-tab]').forEach((b) => b.classList.toggle('active', b.dataset.adTab === adminTab));
    document.querySelectorAll('.ad-panel').forEach((p) => {
      p.hidden = p.id !== `ad-tab-${adminTab}`;
      p.classList.toggle('active', p.id === `ad-tab-${adminTab}`);
    });

    if (adminTab === 'inbox') renderAdminInbox(tc);
    if (adminTab === 'options') renderAdminOptions();
    if (adminTab === 'gifts') renderAdminGifts();
    if (adminTab === 'challenges') renderAdminChallenges();
    if (adminTab === 'books') renderAdminBooks();
  }

  function renderAdminInbox(tc) {
    const pending = state.requests.filter((r) => {
      if (r.status !== 'pending') return false;
      if (adminInboxScope === 'all' || tc.role === 'admin') return adminInboxScope === 'all' ? true : requestMatchesTeacher(r, tc);
      return requestMatchesTeacher(r, tc);
    });

    const wrap = document.getElementById('admin-inbox-list');
    if (pending.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-icon">🎉</div><div>太好了，暂时没有待处理的申请啦！</div></div>';
    } else {
      wrap.innerHTML = pending.map((r) => renderRequestCardHtml(r, true)).join('');
      wrap.querySelectorAll('[data-preview]').forEach((img) => {
        img.addEventListener('click', () => showLightbox(img.dataset.preview));
      });
      wrap.querySelectorAll('[data-handle-req]').forEach((btn) => {
        btn.addEventListener('click', () => handleAdminRequest(btn.dataset.handleReq, btn.dataset.decision, tc));
      });
    }

    const doneList = state.requests.filter((r) => r.status !== 'pending').slice(0, 6);
    const prevWrap = document.getElementById('admin-history-preview');
    prevWrap.innerHTML = doneList.length
      ? doneList.map((r) => renderRequestCardHtml(r, false)).join('')
      : '<div class="muted-text" style="text-align:center;">暂无已处理的历史记录</div>';
    prevWrap.querySelectorAll('[data-preview]').forEach((img) => {
      img.addEventListener('click', () => showLightbox(img.dataset.preview));
    });
  }

  document.getElementById('admin-open-full-history-btn').addEventListener('click', () => {
    const doneAll = state.requests;
    openModal({
      title: '📋 全部兑换与申请历史记录',
      bodyHtml: doneAll.length
        ? `<div class="request-list">${doneAll.map((r) => renderRequestCardHtml(r, false)).join('')}</div>`
        : '<div class="muted-text" style="text-align:center;">暂无任何记录</div>',
      footerButtons: [{ label: '关闭', className: 'btn primary', onClick: (c) => c() }]
    });
    modalBody.querySelectorAll('[data-preview]').forEach((img) => {
      img.addEventListener('click', () => showLightbox(img.dataset.preview));
    });
  });

  async function handleAdminRequest(reqId, decision, tc) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'pending') return;
    const replyEl = document.getElementById(`reply-${reqId}`);
    const adminNote = replyEl ? replyEl.value.trim() : '';
    try {
      if (req.kind === 'gift') {
        await window.GrowHubCloud.reviewRedemption(req.id, decision === 'approved', adminNote);
      } else if (req.kind === 'challenge') {
        await window.GrowHubCloud.reviewChallenge(req.id, decision === 'approved' ? 'approved' : 'rejected', adminNote,
          decision === 'approved' ? req.stars : null);
      } else if (req.kind === 'deed') {
        await window.GrowHubCloud.reviewCustomBehavior(req.id, decision === 'approved' ? 'approved' : 'rejected',
          decision === 'approved' ? req.stars : null, adminNote);
      } else {
        await window.GrowHubCloud.reviewBehavior(req.id, decision === 'approved' ? 'approved' : 'rejected',
          decision === 'approved' ? req.stars : null);
      }
      state = await window.GrowHubCloud.loadOrganizationState();
      renderAdminView();
      showToast(decision === 'approved' ? '已通过并发送回复给学生 ✓' : '已退回，数据库已处理余额变动', decision === 'approved' ? 'success' : 'warn');
    } catch (err) {
      showToast(err.message || '审核失败，请稍后重试', 'warn');
    }
  }

  // Admin Tab 2: Subjects, Teachers, Options
  function renderAdminOptions() {
    document.getElementById('admin-subjects-list').innerHTML = state.subjects.map((s) => `
      <span class="subject-pill-item">
        <span>${escapeHtml(s.emoji)} ${escapeHtml(s.name)}</span>
        <button class="btn xs ghost" data-edit-sub="${escapeHtml(s.id)}">改</button>
        ${state.subjects.length > 1 ? `<button class="btn xs danger" data-del-sub="${escapeHtml(s.id)}">删</button>` : ''}
      </span>
    `).join('');
    document.querySelectorAll('[data-edit-sub]').forEach((b) => b.addEventListener('click', () => openSubjectModal(getSubject(b.dataset.editSub))));
    document.querySelectorAll('[data-del-sub]').forEach((b) => b.addEventListener('click', () => {
      state.subjects = state.subjects.filter((s) => s.id !== b.dataset.delSub);
      saveState(); renderAdminOptions();
    }));

    document.getElementById('admin-teachers-list').innerHTML = state.teachers.map((t) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(t.avatar)}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(t.name)} <span class="role-pill" style="font-size:10px;">${t.role === 'admin' ? '管理员' : '老师'}</span></div>
          <div class="manage-meta">负责科目：${escapeHtml((Array.isArray(t.subjectIds) ? t.subjectIds : (t.subjectId ? [t.subjectId] : [])).map(id => getSubject(id)?.name).filter(Boolean).join('、') || '未选')}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-tc="${escapeHtml(t.id)}">编辑</button>
          ${state.teachers.length > 1 && t.id !== activeTeacherId ? `<button class="btn danger xs" data-del-tc="${escapeHtml(t.id)}">删</button>` : ''}
        </div>
      </div>
    `).join('');
    document.querySelectorAll('[data-edit-tc]').forEach((b) => b.addEventListener('click', () => openTeacherModal(getTeacher(b.dataset.editTc))));
    document.querySelectorAll('[data-del-tc]').forEach((b) => b.addEventListener('click', () => {
      state.teachers = state.teachers.filter((t) => t.id !== b.dataset.delTc);
      saveState(); renderAdminOptions();
    }));

    // Task filter chips
    const mode = state.settings.managementMode;
    const fWrap = document.getElementById('admin-task-filter-chips');
    const chips = [{ id: 'all', label: '全部选项' }, ...(mode === 'teacher'
      ? state.teachers.map((t) => ({ id: t.id, label: `${t.avatar} ${t.name}` }))
      : state.subjects.map((s) => ({ id: s.id, label: `${s.emoji} ${s.name}` })))];
    fWrap.innerHTML = chips.map((c) => `<button class="cat-chip ${adminTaskFilter === c.id ? 'active' : ''}" data-tf="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`).join('');
    fWrap.querySelectorAll('[data-tf]').forEach((b) => b.addEventListener('click', () => { adminTaskFilter = b.dataset.tf; renderAdminOptions(); }));

    const tasks = state.tasks.filter((t) => {
      if (adminTaskFilter === 'all') return true;
      return mode === 'teacher' ? t.teacherId === adminTaskFilter : t.subjectId === adminTaskFilter;
    });
    document.getElementById('admin-tasks-list').innerHTML = tasks.map((t) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(t.emoji)}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(t.title)}</div>
          <div class="manage-meta">⭐ +${t.stars} · 科目：${escapeHtml(getSubject(t.subjectId)?.name || '无')} · 老师：${escapeHtml(getTeacher(t.teacherId)?.name || '无')}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-tk="${escapeHtml(t.id)}">编辑</button>
          <button class="btn danger xs" data-del-tk="${escapeHtml(t.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">暂无选项，点击右上角添加</div>';
    document.querySelectorAll('[data-edit-tk]').forEach((b) => b.addEventListener('click', () => openTaskModal(state.tasks.find((t) => t.id === b.dataset.editTk))));
    document.querySelectorAll('[data-del-tk]').forEach((b) => b.addEventListener('click', () => {
      state.tasks = state.tasks.filter((t) => t.id !== b.dataset.delTk);
      saveState(); renderAdminOptions();
    }));
  }

  document.getElementById('add-subject-btn').addEventListener('click', () => openSubjectModal(null));
  function openSubjectModal(sub) {
    let em = sub?.emoji || '📖';
    openModal({
      title: sub ? '编辑科目' : '添加科目',
      bodyHtml: `
        <div class="form-group"><label class="form-label">科目名称</label><input id="sub-name" class="input" value="${escapeHtml(sub?.name || '')}" placeholder="例如：科学 / 音乐" /></div>
        <div class="form-group"><label class="form-label">图标</label><div class="emoji-picker">${SUBJECT_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存', className: 'btn primary', onClick: (c) => {
            const name = document.getElementById('sub-name').value.trim();
            if (!name) return showToast('请输入科目名称', 'warn');
            if (sub) { sub.name = name; sub.emoji = em; }
            else state.subjects.push({ id: uid('sub'), name, emoji: em });
            saveState(); c(); renderAdminView();
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e; modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
    }));
  }

  document.getElementById('add-teacher-btn').addEventListener('click', () => openTeacherModal(null));
 
function openTeacherModal(tc) {
  let av = tc?.avatar || '👩‍🏫';

  openModal({
    title: tc ? '编辑老师/管理员' : '添加老师/管理员',
    bodyHtml: `
      <div class="form-row-2">
        <div class="form-group">
          <label class="form-label">姓名</label>
          <input id="tc-name" class="input"
            value="${escapeHtml(tc?.name || '')}"
            placeholder="例如：张老师" />
        </div>
        <div class="form-group">
          <label class="form-label">登录 PIN</label>
          <input id="tc-pin" class="input"
            type="password"
            inputmode="numeric"
            maxlength="4"
            value=""
            placeholder="${tc ? '留空则不修改 PIN' : '设置 4 位数字'}" />
        </div>
      </div>

      <div class="form-row-2">
  <div class="form-group">
    <label class="form-label">角色</label>
    <select id="tc-role" class="select">
      <option value="teacher" ${tc?.role !== 'admin' ? 'selected' : ''}>老师</option>
      <option value="admin" ${tc?.role === 'admin' ? 'selected' : ''}>超级管理员</option>
    </select>
  </div>

  <div class="form-group">
    <label class="form-label">负责科目（可多选）</label>
    <div id="tc-subjects" class="tc-subjects">
      ${state.subjects.map((s) => `
        <label class="tc-subject-option">
          <input
            type="checkbox"
            value="${escapeHtml(s.id)}"
            ${(tc?.subjectIds || (tc?.subjectId ? [tc.subjectId] : [])).includes(s.id) ? 'checked' : ''}
          >
          <span>${escapeHtml(s.name)}</span>
        </label>
      `).join('')}
    </div>
  </div>
</div>
      <div class="form-group">
        <label class="form-label">头像</label>
        <div class="emoji-picker">
          ${TEACHER_AVATARS.map((e) =>
            `<button type="button"
              class="emoji-opt ${e === av ? 'selected' : ''}"
              data-e="${e}">${e}</button>`
          ).join('')}
        </div>
      </div>
    `,
    footerButtons: [
      {
        label: '取消',
        className: 'btn ghost',
        onClick: (c) => c()
      },
      {
        label: '保存',
        className: 'btn primary',
        onClick: async (c) => {
          const name = document.getElementById('tc-name').value.trim();
          const pin = document.getElementById('tc-pin').value.trim();
          const role = document.getElementById('tc-role').value;
          const subjectIds = [
  ...document.querySelectorAll('#tc-subjects input[type="checkbox"]:checked')
].map(input => input.value);
          if (!name) return showToast('请输入姓名', 'warn');

          if (pin && !/^\d{4}$/.test(pin)) {
            return showToast('PIN 必须是 4 位数字', 'warn');
          }

          if (tc) {
            if (!window.GrowHubCloud) {
              return showToast('云端模块尚未加载', 'warn');
            }

            // 第一步：先保存老师基本资料及负责科目。
            let savedTeacher;
            try {
              savedTeacher = await window.GrowHubCloud.updateTeacher(tc.id, {
                name,
                avatar: av,
                subjectIds
              });
            } catch (error) {
              console.error('update teacher failed', error);
              return showToast(
                '老师资料保存失败：' + (error.message || '未知错误'),
                'warn'
              );
            }

            // 云端基本资料已成功保存，先更新当前画面，避免后续刷新失败时误报保存失败。
            const localTeacher = state.teachers.find(t => t.id === tc.id);
            if (localTeacher) {
              localTeacher.name = name;
              localTeacher.avatar = av;
              localTeacher.subjectIds = subjectIds;
              // 注意：目前角色只更新本地状态，尚未写入 Supabase。
              localTeacher.role = role;
            } else if (savedTeacher) {
              state.teachers.push({
                id: tc.id,
                name,
                avatar: av,
                subjectIds,
                role
              });
            }
            saveState();
            c();
            renderAdminView();
            showToast('老师资料已保存到云端', 'success');

            // 第二步：PIN 独立保存，失败时明确说明基本资料仍已保存。
            if (pin) {
              try {
                await window.GrowHubCloud.resetUserPin(tc.id, pin);
                showToast('老师 PIN 已更新', 'success');
              } catch (pinError) {
                console.error('reset teacher PIN failed', pinError);
                showToast(
                  '老师资料已保存，但 PIN 修改失败：' + (pinError.message || '未知错误'),
                  'warn'
                );
              }
            }

            // 第三步：重新读取云端资料。读取失败不再覆盖前面已确认的保存结果。
            try {
              state = await window.GrowHubCloud.loadOrganizationState();
              const refreshed = state.teachers.find(t => t.id === tc.id);
              if (refreshed) {
                // 角色目前仅保留本地显示；云端角色持久化尚未接入。
                refreshed.role = role;
              }
              saveState();
              renderAdminView();
            } catch (refreshError) {
              console.error('reload organization state failed', refreshError);
              showToast(
                '资料已保存，但重新读取云端资料失败。请稍后重新载入页面。',
                'warn'
              );
            }

          } else {
            state.teachers.push({
              id: uid('tc'),
              name,
              pin: pin || '1234',
              role,
              subjectIds,
              avatar: av
            });

            saveState();
            c();
            renderAdminView();
          }
        }
      }
    ]
  });

  modalBody.querySelectorAll('[data-e]').forEach((b) => {
    b.addEventListener('click', () => {
      av = b.dataset.e;
      modalBody.querySelectorAll('[data-e]').forEach((x) =>
        x.classList.toggle('selected', x === b)
      );
    });
  });
}


  document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal(null));
  function openTaskModal(tk) {
    let em = tk?.emoji || '⭐';
    const curTc = getTeacher(activeTeacherId);
    openModal({
      title: tk ? '编辑记一笔选项' : '添加记一笔选项',
      bodyHtml: `
        <div class="form-group"><label class="form-label">表现选项名称</label><input id="tk-title" class="input" value="${escapeHtml(tk?.title || '')}" placeholder="例如：作业字迹工整" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">奖励星星</label><input id="tk-stars" type="number" class="input" value="${tk?.stars || 2}" min="1" max="50" /></div>
          <div class="form-group"><label class="form-label">所属科目</label><select id="tk-sub" class="select">${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(tk?.subjectId || curTc?.subjectId) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        </div>
        <div class="form-group"><label class="form-label">所属老师</label><select id="tk-tc" class="select">${state.teachers.map((t) => `<option value="${escapeHtml(t.id)}" ${(tk?.teacherId || curTc?.id) === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">图标</label><div class="emoji-picker">${TASK_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存选项', className: 'btn primary', onClick: (c) => {
            const title = document.getElementById('tk-title').value.trim();
            if (!title) return showToast('请输入选项名称', 'warn');
            const data = {
              title,
              stars: Math.max(1, Number(document.getElementById('tk-stars').value) || 2),
              subjectId: document.getElementById('tk-sub').value,
              teacherId: document.getElementById('tk-tc').value,
              emoji: em
            };
            if (tk) Object.assign(tk, data);
            else state.tasks.push({ id: uid('t'), ...data });
            saveState(); c(); renderAdminOptions(); showToast('选项已保存', 'success');
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e; modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
    }));
  }

  // Admin Tab 3: Gifts (with Photo Upload or default Emoji + Owner Routing!)
  function renderAdminGifts() {
    document.getElementById('admin-gifts-list').innerHTML = state.gifts.map((g) => `
      <div class="manage-item">
        <div class="manage-emoji">${g.photo ? `<img src="${escapeHtml(g.photo)}" alt="" />` : escapeHtml(g.emoji || '🎁')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(g.title)} <span style="color:#c97300;font-size:12.5px;">⭐${g.cost}</span></div>
          <div class="manage-meta">${escapeHtml(formatTargetLabel(g.ownerType, g.teacherId, g.subjectId))}${g.desc ? ` · ${escapeHtml(g.desc)}` : ''}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-gf="${escapeHtml(g.id)}">编辑</button>
          <button class="btn danger xs" data-del-gf="${escapeHtml(g.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">还没有礼物，点击右上角添加</div>';
    document.querySelectorAll('[data-edit-gf]').forEach((b) => b.addEventListener('click', () => openGiftModal(state.gifts.find((g) => g.id === b.dataset.editGf))));
    document.querySelectorAll('[data-del-gf]').forEach((b) => b.addEventListener('click', () => {
      state.gifts = state.gifts.filter((g) => g.id !== b.dataset.delGf);
      saveState(); renderAdminGifts();
    }));
  }

  document.getElementById('add-gift-btn').addEventListener('click', () => openGiftModal(null));
  function openGiftModal(gf) {
    let em = gf?.emoji || '🎁';
    let photo = gf?.photo || '';
    const curTc = getTeacher(activeTeacherId);
    openModal({
      title: gf ? '编辑礼物' : '添加礼物',
      bodyHtml: `
        <div class="form-group"><label class="form-label">礼物名称</label><input id="gf-title" class="input" value="${escapeHtml(gf?.title || '')}" placeholder="例如：小熊挂件" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">所需星星</label><input id="gf-cost" type="number" class="input" value="${gf?.cost || 10}" min="1" max="999" /></div>
          <div class="form-group"><label class="form-label">提供归属</label><select id="gf-owner-type" class="select">
            <option value="teacher" ${(gf?.ownerType || 'teacher') === 'teacher' ? 'selected' : ''}>单独老师提供（只发给该老师）</option>
            <option value="all" ${gf?.ownerType === 'all' ? 'selected' : ''}>全体老师提供（发给全体）</option>
            <option value="subject" ${gf?.ownerType === 'subject' ? 'selected' : ''}>科目专属礼物</option>
          </select></div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">指定老师</label><select id="gf-tc" class="select">${state.teachers.map((t) => `<option value="${escapeHtml(t.id)}" ${(gf?.teacherId || curTc?.id) === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">关联科目</label><select id="gf-sub" class="select">${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(gf?.subjectId || curTc?.subjectId) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        </div>
        <div class="form-group"><label class="form-label">礼物说明（选填）</label><input id="gf-desc" class="input" value="${escapeHtml(gf?.desc || '')}" placeholder="例如：兑换后找老师领取" /></div>
        <div class="form-group">
          <label class="form-label">礼物照片（不上传则默认显示下方 Emoji）</label>
          <div class="photo-upload-row">
            <div class="photo-preview-box" id="gf-photo-preview">${photo ? `<img src="${escapeHtml(photo)}" />` : escapeHtml(em)}</div>
            <label class="btn ghost sm file-label">
              📷 上传照片
              <input type="file" id="gf-photo-input" accept="image/*" hidden />
            </label>
            <button type="button" class="btn danger xs" id="gf-photo-clear" ${photo ? '' : 'hidden'}>改用Emoji</button>
          </div>
        </div>
        <div class="form-group"><label class="form-label">默认 Emoji</label><div class="emoji-picker">${GIFT_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存礼物', className: 'btn coral', onClick: (c) => {
            const title = document.getElementById('gf-title').value.trim();
            if (!title) return showToast('请输入礼物名称', 'warn');
            const ownerType = document.getElementById('gf-owner-type').value;
            const data = {
              title,
              cost: Math.max(1, Number(document.getElementById('gf-cost').value) || 10),
              desc: document.getElementById('gf-desc').value.trim(),
              ownerType,
              teacherId: ownerType === 'teacher' ? document.getElementById('gf-tc').value : '',
              subjectId: ownerType === 'subject' ? document.getElementById('gf-sub').value : (ownerType === 'teacher' ? (getTeacher(document.getElementById('gf-tc').value)?.subjectId || '') : ''),
              emoji: em,
              photo
            };
            if (gf) Object.assign(gf, data);
            else state.gifts.push({ id: uid('gf'), ...data });
            saveState(); c(); renderAdminGifts(); showToast('礼物已保存 🎁', 'success');
          }
        }
      ]
    });

    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      em = b.dataset.e;
      modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
      if (!photo) document.getElementById('gf-photo-preview').textContent = em;
    }));
    const ownerTypeSel = document.getElementById('gf-owner-type');
    const tcGroup = document.getElementById('gf-tc').closest('.form-group');
    const subGroup = document.getElementById('gf-sub').closest('.form-group');
    const syncOwnerFields = () => {
      const v = ownerTypeSel.value;
      tcGroup.style.opacity = v === 'teacher' ? '1' : '0.45';
      document.getElementById('gf-tc').disabled = v !== 'teacher';
      subGroup.style.opacity = v === 'subject' ? '1' : '0.45';
      document.getElementById('gf-sub').disabled = v !== 'subject';
    };
    ownerTypeSel.addEventListener('change', syncOwnerFields);
    syncOwnerFields();

    document.getElementById('gf-photo-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        photo = await compressImageFile(f);
        document.getElementById('gf-photo-preview').innerHTML = `<img src="${photo}" alt="" />`;
        document.getElementById('gf-photo-clear').hidden = false;
      } catch {
        showToast('照片加载失败', 'warn');
      }
    });
    document.getElementById('gf-photo-clear').addEventListener('click', () => {
      photo = '';
      document.getElementById('gf-photo-preview').textContent = em;
      document.getElementById('gf-photo-clear').hidden = true;
    });
  }

  // Admin Tab 4: Challenges Board (date, requirement, evidence)
  function renderAdminChallenges() {
    document.getElementById('admin-challenges-list').innerHTML = state.challenges.map((ch) => `
      <div class="challenge-card">
        <div class="challenge-top">
          <div class="challenge-title">🏆 ${escapeHtml(ch.title)}</div>
          <span class="challenge-date">📅 ${escapeHtml(ch.date)}</span>
        </div>
        <div class="challenge-block"><strong>要求：</strong>${escapeHtml(ch.requirement)}</div>
        <div class="challenge-block"><strong>证据：</strong>${escapeHtml(ch.evidence)}</div>
        <div class="challenge-footer">
          <div class="challenge-meta-tags">
            <span class="task-reward-pill">⭐ +${ch.stars}</span>
            <span class="target-tag">${escapeHtml(getSubject(ch.subjectId)?.name || '通用')}</span>
          </div>
          <div class="manage-btns">
            <button class="btn ghost xs" data-edit-ch="${escapeHtml(ch.id)}">编辑</button>
            <button class="btn danger xs" data-del-ch="${escapeHtml(ch.id)}">删除</button>
          </div>
        </div>
      </div>
    `).join('') || '<div class="muted-text">还未发布挑战任务，点击右上角发布吧！</div>';
    document.querySelectorAll('[data-edit-ch]').forEach((b) => b.addEventListener('click', () => openChallengeModal(state.challenges.find((c) => c.id === b.dataset.editCh))));
    document.querySelectorAll('[data-del-ch]').forEach((b) => b.addEventListener('click', () => {
      state.challenges = state.challenges.filter((c) => c.id !== b.dataset.delCh);
      saveState(); renderAdminChallenges();
    }));
  }

  document.getElementById('add-challenge-btn').addEventListener('click', () => openChallengeModal(null));
  function openChallengeModal(ch) {
    const curTc = getTeacher(activeTeacherId);
    openModal({
      title: ch ? '编辑挑战任务' : '🏆 发布新挑战任务',
      bodyHtml: `
        <div class="form-group"><label class="form-label">挑战标题</label><input id="cm-title" class="input" value="${escapeHtml(ch?.title || '')}" placeholder="例如：每周朗读打卡" /></div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">日期</label><input id="cm-date" type="date" class="input" value="${escapeHtml(ch?.date || formatDateKey())}" /></div>
          <div class="form-group"><label class="form-label">奖励星星</label><input id="cm-stars" type="number" class="input" value="${ch?.stars || 5}" min="1" max="100" /></div>
        </div>
        <div class="form-group"><label class="form-label">关联科目</label><select id="cm-sub" class="select">${state.subjects.map((s) => `<option value="${escapeHtml(s.id)}" ${(ch?.subjectId || curTc?.subjectId) === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">任务要求</label><textarea id="cm-req" class="textarea" placeholder="具体说明学生需要完成的内容...">${escapeHtml(ch?.requirement || '')}</textarea></div>
        <div class="form-group"><label class="form-label">提交证据说明</label><textarea id="cm-ev" class="textarea" placeholder="例如：上传照片、写下感想或家长签字...">${escapeHtml(ch?.evidence || '')}</textarea></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: ch ? '保存修改' : '立即发布', className: 'btn primary', onClick: (c) => {
            const title = document.getElementById('cm-title').value.trim();
            const requirement = document.getElementById('cm-req').value.trim();
            const evidence = document.getElementById('cm-ev').value.trim();
            if (!title || !requirement || !evidence) return showToast('请完整填写标题、要求与证据说明', 'warn');
            const data = {
              title,
              date: document.getElementById('cm-date').value || formatDateKey(),
              stars: Math.max(1, Number(document.getElementById('cm-stars').value) || 5),
              subjectId: document.getElementById('cm-sub').value,
              teacherId: curTc?.id || '',
              requirement,
              evidence
            };
            if (ch) Object.assign(ch, data);
            else state.challenges.unshift({ id: uid('ch'), ...data });
            saveState(); c(); renderAdminChallenges(); showToast('挑战任务已发布 🏆', 'success');
          }
        }
      ]
    });
  }

  // Admin Tab 5: Editable Book Names & Students & Backup
  function renderAdminBooks() {
    document.getElementById('admin-books-list').innerHTML = state.books.map((b) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(b.emoji || '📘')}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(b.name)}</div>
          <div class="manage-meta">${state.students.filter((s) => s.bookId === b.id).length} 位学生 · ${escapeHtml(b.desc || '')}</div>
        </div>
        <div class="manage-btns">
          <button class="btn ghost xs" data-edit-bk="${escapeHtml(b.id)}">改名/编辑</button>
          ${state.books.length > 1 ? `<button class="btn danger xs" data-del-bk="${escapeHtml(b.id)}">删</button>` : ''}
        </div>
      </div>
    `).join('');
    document.querySelectorAll('[data-edit-bk]').forEach((b) => b.addEventListener('click', () => openBookModal(getBook(b.dataset.editBk))));
    document.querySelectorAll('[data-del-bk]').forEach((b) => b.addEventListener('click', () => {
      state.books = state.books.filter((bk) => bk.id !== b.dataset.delBk);
      saveState(); renderAdminBooks();
    }));

    const bfWrap = document.getElementById('admin-student-book-chips');
    bfWrap.innerHTML = `<button class="cat-chip ${adminStudentBookFilter === 'all' ? 'active' : ''}" data-sbf="all">全部学生</button>` +
      state.books.map((b) => `<button class="cat-chip ${adminStudentBookFilter === b.id ? 'active' : ''}" data-sbf="${escapeHtml(b.id)}">${escapeHtml(b.emoji)} ${escapeHtml(b.name)}</button>`).join('');
    bfWrap.querySelectorAll('[data-sbf]').forEach((b) => b.addEventListener('click', () => { adminStudentBookFilter = b.dataset.sbf; renderAdminBooks(); }));

    const list = state.students.filter((s) => adminStudentBookFilter === 'all' || s.bookId === adminStudentBookFilter);
    document.getElementById('admin-students-list').innerHTML = list.map((s) => `
      <div class="manage-item">
        <div class="manage-emoji">${escapeHtml(s.avatar)}</div>
        <div class="manage-info">
          <div class="manage-title">${escapeHtml(s.name)} <span class="mini-id-code">${escapeHtml(s.code)}</span></div>
          <div class="manage-meta">${escapeHtml(getBook(s.bookId)?.name || '')} · ⭐ ${s.stars}</div>
        </div>
        <div class="manage-btns">
          <button class="btn mint xs" data-adj-st="${escapeHtml(s.id)}">奖惩</button>
          <button class="btn ghost xs" data-edit-st="${escapeHtml(s.id)}">编辑</button>
          <button class="btn danger xs" data-del-st="${escapeHtml(s.id)}">删</button>
        </div>
      </div>
    `).join('') || '<div class="muted-text">这本书还没有学生</div>';
    document.querySelectorAll('[data-adj-st]').forEach((b) => b.addEventListener('click', () => openQuickStudentProfileModal(b.dataset.adjSt)));
    document.querySelectorAll('[data-edit-st]').forEach((b) => b.addEventListener('click', () => openStudentModal(getStudent(b.dataset.editSt))));
    document.querySelectorAll('[data-del-st]').forEach((b) => b.addEventListener('click', () => {
      state.students = state.students.filter((s) => s.id !== b.dataset.delSt);
      saveState(); renderAdminBooks();
    }));
  }

  document.getElementById('add-book-btn').addEventListener('click', () => openBookModal(null));
  function openBookModal(bk) {
    let em = bk?.emoji || '📘';
    let theme = bk?.theme || 'sky';
    openModal({
      title: bk ? '修改书本名称与样式' : '新增一本成长书本',
      bodyHtml: `
        <div class="form-group"><label class="form-label">书本名称（自定义，不限“年级”）</label><input id="bk-name" class="input" value="${escapeHtml(bk?.name || '')}" placeholder="例如：阳光创意班 / 星星组" /></div>
        <div class="form-group"><label class="form-label">一句话简介</label><input id="bk-desc" class="input" value="${escapeHtml(bk?.desc || '')}" placeholder="例如：每天记录一点小进步" /></div>
        <div class="form-group"><label class="form-label">封面颜色</label><select id="bk-theme" class="select">${BOOK_THEMES.map((t) => `<option value="${t}" ${theme === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">封面图标</label><div class="emoji-picker">${BOOK_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${e === em ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存书本', className: 'btn primary', onClick: (c) => {
            const name = document.getElementById('bk-name').value.trim();
            if (!name) return showToast('请输入书本名称', 'warn');
            const data = { name, desc: document.getElementById('bk-desc').value.trim(), theme: document.getElementById('bk-theme').value, emoji: em };
            if (bk) Object.assign(bk, data);
            else state.books.push({ id: uid('bk'), ...data });
            saveState(); c(); renderAdminBooks(); showToast('书本已保存 📚', 'success');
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
    let av = st?.avatar || '🐻';
    const nextCode = `GH-${1000 + state.students.length + 1}`;
    openModal({
      title: st ? '编辑学生卡资料' : '新增学生卡',
      bodyHtml: `
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">学生姓名</label><input id="st-name" class="input" value="${escapeHtml(st?.name || '')}" placeholder="例如：小宇" /></div>
          <div class="form-group"><label class="form-label">学生 ID</label><input id="st-code" class="input" value="${escapeHtml(st?.code || nextCode)}" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label class="form-label">所属书本</label><select id="st-book" class="select">${state.books.map((b) => `<option value="${escapeHtml(b.id)}" ${st?.bookId === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">登录 PIN（留空则不修改）</label><input id="st-pin" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="仅修改时输入新的 4 位 PIN" value="" /></div>
        </div>
        <div class="form-group"><label class="form-label">头像</label><div class="emoji-picker">${STUDENT_AVATARS.map((e) => `<button type="button" class="emoji-opt ${e === av ? 'selected' : ''}" data-e="${e}">${e}</button>`).join('')}</div></div>
      `,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '保存学生', className: 'btn primary', onClick: async (c) => {
            const name = document.getElementById('st-name').value.trim();
            const code = document.getElementById('st-code').value.trim() || nextCode;
            const pin = document.getElementById('st-pin').value.trim();
            if (!name) return showToast('请输入学生姓名', 'warn');
            if (pin && !/^\d{4}$/.test(pin)) return showToast('PIN 必须是 4 位数字', 'warn');
            const data = { name, code, bookId: document.getElementById('st-book').value || null, avatar: av };
            if (st) {
              try {
                if (!window.GrowHubCloud?.updateStudent) throw new Error('云端学生更新功能尚未加载');
                await window.GrowHubCloud.updateStudent(st.id, data);
                if (pin) await window.GrowHubCloud.resetUserPin(st.id, pin);
                Object.assign(st, data);
                saveState(); c(); renderAdminBooks(); showToast('学生资料已保存到云端 🪪', 'success');
              } catch (error) {
                console.error('update student failed', error);
                showToast(error.message || '保存学生资料失败', 'warn');
              }
            } else {
              showToast('新增学生尚未接入云端，请使用现有云端学生账号管理流程', 'warn');
            }
          }
        }
      ]
    });
    modalBody.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => {
      av = b.dataset.e; modalBody.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('selected', x === b));
    }));
  }

  // Backup Export / Import / Sync Code
  function encodeCode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return 'GHV2:' + btoa(bin);
  }
  function decodeCode(code) {
    const bin = atob(String(code || '').trim().replace(/^GHV2:/, ''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  document.getElementById('export-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `拾光小屋备份_${formatDateKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast('已导出备份文件 📦', 'success');
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { state = JSON.parse(String(reader.result)); saveState(); renderAdminView(); showToast('导入备份成功！', 'success'); }
      catch { showToast('文件格式不对', 'warn'); }
      e.target.value = '';
    };
    reader.readAsText(f);
  });

  document.getElementById('copy-code-btn').addEventListener('click', async () => {
    const code = encodeCode(state);
    try { await navigator.clipboard.writeText(code); showToast('已复制同步口令 📋', 'success'); }
    catch {
      openModal({
        title: '复制同步口令',
        bodyHtml: `<textarea class="textarea" rows="5" readonly>${escapeHtml(code)}</textarea>`,
        footerButtons: [{ label: '关闭', className: 'btn primary', onClick: (c) => c() }]
      });
    }
  });

  document.getElementById('import-code-btn').addEventListener('click', () => {
    openModal({
      title: '粘贴同步口令恢复',
      bodyHtml: `<textarea id="sync-in" class="textarea" rows="5" placeholder="粘贴 GHV2: 开头的同步口令..."></textarea>`,
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '立即恢复', className: 'btn primary', onClick: (c) => {
            try { state = decodeCode(document.getElementById('sync-in').value); saveState(); c(); renderAdminView(); showToast('口令恢复成功！', 'success'); }
            catch { showToast('口令无效，请重试', 'warn'); }
          }
        }
      ]
    });
  });

  document.getElementById('reset-all-btn').addEventListener('click', () => {
    openModal({
      title: '⚠️ 重置为示例数据',
      bodyHtml: '<p>将恢复默认书本、科目、老师、学生、礼物与挑战任务（建议先导出备份）。确定继续吗？</p>',
      footerButtons: [
        { label: '取消', className: 'btn ghost', onClick: (c) => c() },
        {
          label: '确定重置', className: 'btn danger', onClick: (c) => {
            state = createDefaultState();
            saveState();
            activeTeacherId = state.teachers[0].id;
            c(); renderAdminView(); showToast('已重置为示例数据', 'default');
          }
        }
      ]
    });
  });

  // Register Service Worker
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot!
  navigateTo('landing');
})();
