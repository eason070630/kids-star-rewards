/* 闪闪星星屋 - School edition (Supabase cloud) */
(() => {
  'use strict';
  const SUPABASE_URL = 'https://qnflofhhzqhphvkoclzv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_QP5LwdsjnjwerCXi3ID8ag_zf_4SAtk';
  const EMAIL_SUFFIX = '@students.example.com';
  const $ = (s) => document.querySelector(s);
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let db, user, profile, membership = null, isAdmin = false, isTeacher = false, records = [], rewards = [], redemptions = [], currentView = 'home';
  let selectedGrade = null, selectedStudentCode = null, leaderboardGrade = 'all';

  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      body.school-mode{background:#fff8e9}.app-shell{display:none!important}.school-wrap{max-width:1000px;margin:0 auto;padding:20px 16px 90px;color:#55432e;font-family:inherit}
      .school-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px}.school-brand{font-size:25px;font-weight:900;color:#9a6412}.school-card{background:#fff;border:1px solid #f1dfbd;border-radius:22px;padding:20px;margin:14px 0;box-shadow:0 8px 25px #8b64200c}
      .school-hero{background:linear-gradient(135deg,#ffe7a6,#fff1d0);border:0}.school-big{font-size:34px;font-weight:900;color:#98610b}.school-muted{color:#947e60}.school-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.school-btn{border:0;border-radius:14px;padding:12px 16px;background:#ffc85b;color:#69430b;font-weight:800;cursor:pointer}.school-btn.alt{background:#f5eddf}.school-btn.danger{background:#ffe1dc;color:#9a3528}.school-input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #e8d7ba;border-radius:12px;margin:6px 0 14px;background:#fff}.school-label{font-weight:700;display:block}.school-nav{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.school-nav button{border:0;border-radius:30px;padding:10px 14px;background:#f5ead4;cursor:pointer}.school-nav button.active{background:#ffc85b}.school-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #f1e8d9}.school-row:last-child{border-bottom:0}.school-error{color:#b52e28;min-height:22px}.school-ok{color:#247c47}.school-book{font-size:48px}.school-hidden{display:none!important}
      .grade-shelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:20px}
      .grade-book{position:relative;min-height:190px;border:0;border-radius:18px 18px 12px 12px;padding:18px 10px 14px;color:#5d3d20;font-weight:900;cursor:pointer;box-shadow:inset 9px 0 0 #00000012,0 7px 0 #00000012,0 12px 22px #8b64201c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;transition:transform .15s ease}
      .grade-book:hover{transform:translateY(-4px)}.grade-book:active{transform:translateY(2px)}
      .grade-book .book-emoji{font-size:48px;filter:drop-shadow(0 3px 2px #0002)}.grade-book .book-grade{font-size:20px}.grade-book .book-hint{font-size:12px;font-weight:700;opacity:.78}
      .grade-book.g1{background:linear-gradient(145deg,#ffe7a8,#ffc85b)}.grade-book.g2{background:linear-gradient(145deg,#d8f3ff,#8ed8f3)}.grade-book.g3{background:linear-gradient(145deg,#fbd9e8,#f6a9c9)}.grade-book.g4{background:linear-gradient(145deg,#ddf5df,#9ed9a6)}.grade-book.g5{background:linear-gradient(145deg,#e9ddff,#bca7f4)}.grade-book.g6{background:linear-gradient(145deg,#ffe0c7,#ffad78)}
      .student-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
      .student-tile{background:#fffaf1;border:1px solid #efdfc5;border-radius:17px;padding:15px 10px;text-align:center;cursor:pointer;min-width:0}
      .student-tile:hover{border-color:#eab94e;background:#fff5df}.student-avatar{width:62px;height:62px;border-radius:50%;object-fit:cover;background:#ffedc8;display:grid;place-items:center;margin:0 auto 8px;font-size:30px}
      .student-tile strong{display:block;overflow-wrap:anywhere}.student-tile small{color:#947e60}
      .leaderboard-filters{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.leaderboard-filters button{border:1px solid #ead9b9;border-radius:999px;padding:9px 13px;background:#fff8e9;color:#72552f;font-weight:800;cursor:pointer}.leaderboard-filters button.active{background:#ffc85b;border-color:#ffc85b;color:#69430b}.leaderboard-list{display:grid;gap:10px}.leaderboard-item{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #f0e4d0;border-radius:16px;background:#fffdf8}.leaderboard-item.me{border:2px solid #e9b63e;background:#fff7dc}.leaderboard-rank{width:38px;flex:0 0 38px;text-align:center;font-size:20px;font-weight:900;color:#9a6412}.leaderboard-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;background:#ffedc8;display:grid;place-items:center;font-size:25px;flex:0 0 48px}.leaderboard-info{min-width:0;flex:1}.leaderboard-info strong{display:block;overflow-wrap:anywhere}.leaderboard-info small{color:#947e60}.leaderboard-score{text-align:right;font-weight:900;color:#98610b;white-space:nowrap}.leaderboard-score small{display:block;font-weight:600;color:#947e60}@media(max-width:600px){.school-head{align-items:flex-start}.school-brand{font-size:21px}.school-card{padding:16px}.grade-shelf{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.grade-book{min-height:160px}.grade-book .book-emoji{font-size:42px}.leaderboard-item{gap:8px;padding:9px}.leaderboard-avatar{width:42px;height:42px;flex-basis:42px}.leaderboard-rank{width:30px;flex-basis:30px;font-size:18px}.leaderboard-score{font-size:14px}}
    `;
    document.head.appendChild(style);
  }
  function mount() {
    document.body.classList.add('school-mode');
    const root = document.createElement('div'); root.id = 'school-app'; root.className = 'school-wrap';
    root.innerHTML = `<header class="school-head"><div class="school-brand">✨ 闪闪星星屋 <small class="school-muted">学校共用版</small></div><button id="logout" class="school-btn alt school-hidden">退出登录</button></header><main id="school-main"></main>`;
    document.body.appendChild(root);
  }
  function showLogin(message='') {
    selectedGrade = null; selectedStudentCode = null;
    $('#logout').classList.add('school-hidden');
    $('#school-main').innerHTML = `
      <section class="school-card school-hero" style="text-align:center;padding:28px 20px">
        <div style="font-size:54px">✨📚⭐</div>
        <h1 style="margin:8px 0">欢迎来到拾光小屋 · GrowHub</h1>
        <p>让每一点努力，都成为闪闪发光的成长。</p>
      </section>
      <section class="school-card">
        <h2>🔐 登录机构</h2>
        <p class="school-muted">学生使用学生编号；老师和超级管理员使用注册邮箱。</p>
        <form id="login-form">
          <label class="school-label">登录身份</label>
          <select class="school-input" name="role"><option value="student">学生</option><option value="teacher">老师</option><option value="super_admin">机构超级管理员</option></select>
          <label class="school-label">学生编号 / 登录邮箱</label>
          <input class="school-input" name="identifier" required autocomplete="username" placeholder="学生编号或邮箱">
          <label class="school-label">密码</label>
          <input class="school-input" name="password" type="password" required autocomplete="current-password">
          <button class="school-btn">登录</button>
        </form>
        <p class="school-error" id="login-error" role="alert">${esc(message)}</p>
      </section>
      <details class="school-card">
        <summary style="font-weight:800;cursor:pointer">🏫 注册新机构</summary>
        <p class="school-muted">注册后会自动建立机构空间及超级管理员账号。</p>
        <form id="organization-register" style="margin-top:14px">
          <label class="school-label">机构名称</label><input class="school-input" name="organizationName" required minlength="2" maxlength="120" placeholder="例如 GrowHub Learning Centre">
          <label class="school-label">超级管理员姓名</label><input class="school-input" name="adminName" required maxlength="80">
          <label class="school-label">管理员邮箱</label><input class="school-input" name="email" type="email" required autocomplete="email">
          <label class="school-label">登录密码（至少 8 位）</label><input class="school-input" name="password" type="password" minlength="8" required autocomplete="new-password">
          <button class="school-btn alt">注册机构</button><p id="register-message" class="school-muted" aria-live="polite"></p>
        </form>
      </details>
      <p class="school-muted" style="font-size:12px;text-align:center">各机构的学生、老师、科目、表现及奖励资料均按机构权限隔离。</p>`;
    $('#login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f=new FormData(e.currentTarget);
      await login(String(f.get('identifier')).trim(),String(f.get('password')),String(f.get('role')));
    });
    $('#organization-register').addEventListener('submit', registerOrganization);
  }

  async function registerOrganization(e) {
    e.preventDefault();
    const form=e.currentTarget, f=new FormData(form), out=$('#register-message');
    const payload={organizationName:String(f.get('organizationName')).trim(),adminName:String(f.get('adminName')).trim(),email:String(f.get('email')).trim().toLowerCase(),password:String(f.get('password'))};
    out.textContent='正在建立机构，请稍候...';
    const {data,error}=await db.functions.invoke('register-organization',{body:payload});
    if(error||!data?.success){out.textContent='注册失败：'+(data?.error||error?.message||'请检查 Edge Function 设置');return;}
    out.textContent='机构注册成功！请使用刚才的管理员邮箱和密码登录。';
    form.reset();
    const loginForm=$('#login-form');
    loginForm.elements.role.value='super_admin';
    loginForm.elements.identifier.value=payload.email;
    loginForm.elements.password.value=payload.password;
  }

  async function loadPublicLeaderboard() {
    const panel=$('#public-leaderboard');
    panel.hidden=false;
    panel.innerHTML='<p class="school-muted">正在读取排行榜...</p>';
    const {data,error}=await db.from('student_profiles')
      .select('display_name,grade,avatar_url,star_balance')
      .order('star_balance',{ascending:false})
      .order('display_name',{ascending:true});
    if(error){panel.innerHTML=`<p class="school-error">读取排行榜失败：${esc(error.message)}</p>`;return;}
    if(!data||!data.length){panel.innerHTML='<p class="school-muted">目前还没有排行榜资料。</p>';return;}
    const medals=['🥇','🥈','🥉'];
    panel.innerHTML=`<div class="leaderboard-list">${data.map((s,i)=>`<div class="leaderboard-item"><div class="leaderboard-rank">${medals[i]||('#'+(i+1))}</div>${s.avatar_url?`<img class="leaderboard-avatar" src="${esc(s.avatar_url)}" alt="">`:'<span class="leaderboard-avatar">🌟</span>'}<div class="leaderboard-info"><strong>${esc(s.display_name)}</strong><small>${Number(s.grade)}年级</small></div><div class="leaderboard-score">⭐ ${Number(s.star_balance)||0}<small>可用星星</small></div></div>`).join('')}</div>`;
  }

  async function openGrade(grade) {
    selectedGrade = grade; selectedStudentCode = null;
    const panel = $('#grade-students');
    const passwordPanel = $('#student-password');
    panel.hidden = false; passwordPanel.hidden = true;
    panel.innerHTML = `<h2>📘 ${grade} 年级学生</h2><p class="school-muted">正在读取学生名单...</p>`;
    panel.scrollIntoView({behavior:'smooth',block:'start'});
    const {data,error} = await db.from('student_profiles')
      .select('student_code,display_name,grade,avatar_url')
      .eq('grade',grade)
      .order('display_name',{ascending:true});
    if(error) {
      panel.innerHTML = `<h2>📘 ${grade} 年级学生</h2><p class="school-error">读取学生名单失败：${esc(error.message)}</p><button class="school-btn alt" id="retry-grade">重新加载</button>`;
      $('#retry-grade').onclick=()=>openGrade(grade);
      return;
    }
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><h2 style="margin:0">📘 ${grade} 年级学生</h2><p class="school-muted">请选择你的名字（${data.length} 位学生）</p></div><button class="school-btn alt" id="back-grades">返回书架</button></div>
      <div class="student-grid" style="margin-top:14px">${data.map(s=>`<button class="student-tile" data-student-code="${esc(s.student_code)}">${s.avatar_url?`<img class="student-avatar" src="${esc(s.avatar_url)}" alt="">`:'<span class="student-avatar">🌟</span>'}<strong>${esc(s.display_name)}</strong><small>${esc(s.student_code)}</small></button>`).join('')||'<p class="school-muted">这个年级暂时还没有学生账号。</p>'}</div>`;
    $('#back-grades').onclick=()=>{panel.hidden=true;passwordPanel.hidden=true;window.scrollTo({top:0,behavior:'smooth'});};
    panel.querySelectorAll('[data-student-code]').forEach(b=>b.onclick=()=>chooseStudent(b.dataset.studentCode,b.querySelector('strong').textContent));
  }

  function chooseStudent(code,name) {
    selectedStudentCode = code;
    const panel=$('#student-password');
    panel.hidden=false;
    panel.innerHTML=`<h2>🌟 ${esc(name)}，欢迎回来！</h2><p class="school-muted">请输入你的登录密码。</p>
      <form id="selected-student-login"><label class="school-label">学生编号</label><input class="school-input" value="${esc(code)}" readonly><label class="school-label">密码</label><input class="school-input" name="password" type="password" required autocomplete="current-password" autofocus><button class="school-btn">进入我的星星屋</button> <button class="school-btn alt" type="button" id="cancel-student-login">返回名单</button></form>`;
    panel.scrollIntoView({behavior:'smooth',block:'start'});
    $('#selected-student-login').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await login(selectedStudentCode,String(f.get('password')),true);});
    $('#cancel-student-login').onclick=()=>{panel.hidden=true;selectedStudentCode=null;};
    panel.querySelector('input[name="password"]').focus();
  }
  async function login(identifier,password,requestedRole) {
    const email = requestedRole === 'student' ? identifier.toLowerCase()+EMAIL_SUFFIX : identifier.toLowerCase();
    const {data,error}=await db.auth.signInWithPassword({email,password});
    if(error){ showLogin('登录失败：请检查登录资料和密码。'); return; }
    user=data.user;
    const membershipResult=await db.rpc('get_my_membership');
    if(membershipResult.error || !membershipResult.data || !membershipResult.data.length){
      await db.auth.signOut();showLogin('找不到有效机构成员资料，请联系机构管理员。');return;
    }
    membership=membershipResult.data[0];
    isAdmin=membership.role==='super_admin';
    isTeacher=membership.role==='teacher';
    if(requestedRole==='student' && membership.role!=='student'){
      await db.auth.signOut();showLogin('这个账号不是学生账号。');return;
    }
    if(requestedRole==='teacher' && !isTeacher){
      await db.auth.signOut();showLogin('这个账号没有老师权限。');return;
    }
    if(requestedRole==='super_admin' && !isAdmin){
      await db.auth.signOut();showLogin('这个账号不是机构超级管理员。');return;
    }
    if(isAdmin){profile=null;await loadAdmin();}
    else if(isTeacher){await loadTeacher();}
    else {await loadStudent();}
  }
  async function loadTeacher(){
    const {data,error}=await db.from('teacher_profiles').select('id,teacher_code,full_name,email,is_active').eq('id',user.id).single();
    if(error||!data||!data.is_active){await db.auth.signOut();showLogin('找不到有效老师资料，请联系机构管理员。');return;}
    profile=data;
    const result=await db.from('behavior_records').select('*,student_profiles(student_code,display_name,grade)').order('created_at',{ascending:false});
    if(result.error){showTeacherError(result.error.message);return;}
    records=result.data||[];
    renderTeacher();
  }
  function showTeacherError(message){
    $('#logout').classList.remove('school-hidden');
    $('#school-main').innerHTML=`<section class="school-card"><h2>老师中心</h2><p class="school-error">${esc(message)}</p></section>`;
  }
  function renderTeacher(){
    $('#logout').classList.remove('school-hidden');
    const pending=records.filter(r=>r.status==='pending');
    $('#school-main').innerHTML=`<section class="school-card school-hero"><h1>👩‍🏫 老师中心</h1><p>${esc(profile.full_name)} · ${esc(membership.organization_name||'机构老师')}</p><p>审核学生的优秀表现，批准后学生才会获得星星。</p></section>
      <section class="school-card"><h2>⏳ 待审核表现（${pending.length}）</h2>
      ${pending.map(r=>`<div class="school-row"><div><b>${esc(r.title)}</b><div class="school-muted">${esc(r.student_profiles?.display_name||'学生')} · ${Number(r.student_profiles?.grade)||''}年级</div><div>${esc(r.note||'')}</div></div><div><input class="school-input" style="width:76px" type="number" min="1" max="100" value="2" id="teacher-stars-${r.id}"><button class="school-btn" data-teacher-approve="${r.id}">通过</button> <button class="school-btn danger" data-teacher-reject="${r.id}">拒绝</button></div></div>`).join('')||'<p class="school-muted">目前没有待审核项目。</p>'}
      </section><section class="school-card"><h2>👤 个人资料</h2><form id="teacher-profile-form"><label class="school-label">姓名</label><input class="school-input" name="full_name" maxlength="80" required value="${esc(profile.full_name)}"><button class="school-btn">保存姓名</button></form><p class="school-muted">老师只能修改自己的姓名和登录密码；其他账号由机构超级管理员管理。</p><form id="teacher-password-form"><label class="school-label">新密码</label><input class="school-input" name="password" type="password" minlength="8" required><button class="school-btn alt">修改密码</button></form></section>`;
    $('#school-main').querySelectorAll('[data-teacher-approve],[data-teacher-reject]').forEach(b=>b.onclick=()=>reviewRecord(b.dataset.teacherApprove||b.dataset.teacherReject,b.hasAttribute('data-teacher-approve'),Number($('#teacher-stars-'+(b.dataset.teacherApprove||b.dataset.teacherReject))?.value||2)));
    $('#teacher-profile-form').onsubmit=async e=>{e.preventDefault();const full_name=String(new FormData(e.currentTarget).get('full_name')).trim();const {error}=await db.from('teacher_profiles').update({full_name}).eq('id',user.id);if(error){alert('保存失败：'+error.message);return;}profile.full_name=full_name;renderTeacher();};
    $('#teacher-password-form').onsubmit=async e=>{e.preventDefault();const password=new FormData(e.currentTarget).get('password');if(String(password).length<8){alert('密码至少 8 位。');return;}const {error}=await db.auth.updateUser({password});alert(error?'修改失败：'+error.message:'密码修改成功。');};
  }
  async function loadStudent(){
    const {data,error}=await db.from('student_profiles').select('id,student_code,display_name,grade,avatar_url,motto,star_balance,total_earned,created_at').eq('id',user.id).single();
    if(error||!data){await db.auth.signOut();showLogin('找不到学生资料，请联系管理员。');return;}
    profile=data; await Promise.all([loadRecords(),loadRewards(),loadRedemptions()]); renderStudent();
  }
  async function loadRecords(){const r=await db.from('behavior_records').select('*').eq('student_id',user.id).order('created_at',{ascending:false});records=r.data||[];}
  async function loadRewards(){const r=await db.from('reward_items').select('*').eq('is_active',true).order('created_at');rewards=r.data||[];}
  async function loadRedemptions(){const r=await db.from('redemptions').select('*,reward_items(name,emoji)').eq('student_id',user.id).order('created_at',{ascending:false});redemptions=r.data||[];}
  function shell(title,body){$('#logout').classList.remove('school-hidden');$('#school-main').innerHTML=`<div class="school-nav"><button data-view="home" class="${currentView==='home'?'active':''}">🏠 我的主页</button><button data-view="record" class="${currentView==='record'?'active':''}">🌈 记一笔</button><button data-view="rewards" class="${currentView==='rewards'?'active':''}">🎁 奖励屋</button><button data-view="history" class="${currentView==='history'?'active':''}">📜 我的记录</button><button data-view="leaderboard" class="${currentView==='leaderboard'?'active':''}">🏆 排行榜</button><button data-view="profile" class="${currentView==='profile'?'active':''}">👤 个人资料</button></div>${body}`;$('#school-main').querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{currentView=b.dataset.view;renderStudent();});}
  function renderStudent(){
    const avatar=profile.avatar_url?`<img src="${esc(profile.avatar_url)}" alt="头像" style="width:64px;height:64px;border-radius:50%;object-fit:cover">`:'🌟';
    let body='';
    if(currentView==='home') body=`<section class="school-card school-hero"><div style="font-size:38px">${avatar}</div><h2>${esc(profile.display_name)}，你好呀！</h2><p>${esc(profile.motto||'每一点小进步，都值得被看见 ✨')}</p><p>年级：${profile.grade} 年级 · 学生编号：${esc(profile.student_code)}</p><div class="school-grid"><div><div class="school-muted">我的可用星星</div><div class="school-big">⭐ ${profile.star_balance}</div></div><div><div class="school-muted">累计获得</div><div class="school-big">✨ ${profile.total_earned}</div></div></div><button class="school-btn alt" data-go-profile style="margin-top:14px">👤 编辑个人资料</button></section><section class="school-card"><h3>✨ 最近的优秀表现</h3>${records.slice(0,4).map(recordRow).join('')||'<p class="school-muted">还没有记录，今天开始发现自己的闪光点吧！</p>'}</section>`;
    if(currentView==='profile') body=`<section class="school-card"><h2>👤 我的个人资料</h2><div style="display:flex;align-items:center;gap:16px;margin:16px 0"><div id="profile-avatar-preview" style="width:88px;height:88px;border-radius:50%;background:#ffedc8;display:grid;place-items:center;overflow:hidden;font-size:42px">${profile.avatar_url?`<img src="${esc(profile.avatar_url)}" alt="头像" style="width:100%;height:100%;object-fit:cover">`:'🌟'}</div><div><b>${esc(profile.display_name)}</b><p class="school-muted">${profile.grade} 年级 · ${esc(profile.student_code)}</p></div></div><form id="avatar-form"><label class="school-label">更换头像</label><input class="school-input" type="file" name="avatar" accept="image/png,image/jpeg,image/webp" required><p class="school-muted">支持 JPG、PNG、WebP，建议 2MB 以内。</p><button class="school-btn">上传头像</button><p id="avatar-message" class="school-muted"></p></form></section><section class="school-card"><h3>✏️ 修改个人资料</h3><form id="profile-form"><label class="school-label">显示名字</label><input class="school-input" name="name" maxlength="80" required value="${esc(profile.display_name)}"><label class="school-label">我的座右铭</label><input class="school-input" name="motto" maxlength="120" value="${esc(profile.motto||'')}"><button class="school-btn">保存资料</button></form></section><section class="school-card"><h3>🔐 修改登录密码</h3><p class="school-muted">请设置 6 位数字密码。修改后下次登录请使用新密码。</p><form id="password-form"><label class="school-label">新密码</label><input class="school-input" type="password" name="password" minlength="6" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" autocomplete="new-password" required><label class="school-label">再次输入新密码</label><input class="school-input" type="password" name="confirm" minlength="6" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" autocomplete="new-password" required><button class="school-btn">更新密码</button><p id="password-message" class="school-muted"></p></form></section>`;
    if(currentView==='record') body=`<section class="school-card"><h2>🌈 我做了一件超棒的事！</h2><p class="school-muted">写下你的优秀表现，提交后由老师审核。审核通过才会获得星星。</p><form id="record-form"><label class="school-label">优秀表现</label><input class="school-input" name="title" required maxlength="120" placeholder="例如：主动帮助同学整理课室"><label class="school-label">分类</label><select class="school-input" name="category"><option value="study">📚 学习阅读</option><option value="habit">🪥 生活习惯</option><option value="chores">🧹 劳动帮忙</option><option value="sport">⚽ 运动健康</option><option value="kindness">💖 品格礼貌</option></select><label class="school-label">补充说明（选填）</label><textarea class="school-input" name="note" rows="3" maxlength="500"></textarea><button class="school-btn">提交给老师审核</button></form><p id="record-message" class="school-ok"></p></section>`;
    if(currentView==='rewards') body=`<section class="school-card"><h2>🎁 用努力换心仪小奖励</h2><p>目前有 ⭐ ${profile.star_balance} 颗可用星星</p><div class="school-grid">${rewards.map(r=>`<article class="school-card"><div style="font-size:34px">${esc(r.emoji||'🎁')}</div><h3>${esc(r.name)}</h3><p>${esc(r.description||'')}</p><b>⭐ ${r.points_cost}</b><p>库存：${r.stock}</p><button class="school-btn" data-redeem="${r.id}" ${r.stock<1||profile.star_balance<r.points_cost?'disabled':''}>申请兑换</button></article>`).join('')||'<p>暂时没有上架的奖励。</p>'}</div><h3>我的兑换申请</h3>${redemptions.map(r=>`<div class="school-row"><span>${esc(r.reward_items?.emoji||'🎁')} ${esc(r.reward_items?.name||'奖励')} × ${r.quantity}</span><b>${statusText(r.status)}</b></div>`).join('')||'<p class="school-muted">还没有兑换申请。</p>'}</section>`;
    if(currentView==='history') body=`<section class="school-card"><h2>📜 我的成长足迹</h2>${records.map(recordRow).join('')||'<p>还没有记录。</p>'}</section>`;
    if(currentView==='leaderboard') body=`<section class="school-card school-hero"><h2>🏆 星星排行榜</h2><p>看看大家努力收集了多少星星！排名按当前可用星星由高到低排列。</p></section><section class="school-card"><div class="leaderboard-filters"><button data-rank-grade="all" class="${leaderboardGrade==='all'?'active':''}">全校</button>${[1,2,3,4,5,6].map(n=>`<button data-rank-grade="${n}" class="${String(leaderboardGrade)===String(n)?'active':''}">${n}年级</button>`).join('')}</div><div id="leaderboard-content"><p class="school-muted">正在读取排行榜...</p></div><p class="school-muted" style="font-size:12px;margin-top:14px">提示：排行榜只显示姓名、年级、头像和可用星星，不显示学生编号。</p></section>`;
    shell('学生主页',body);
    if(currentView==='leaderboard') loadLeaderboard(leaderboardGrade);
    $('#profile-form')?.addEventListener('submit',saveProfile);
    $('#avatar-form')?.addEventListener('submit',uploadAvatar);
    $('#password-form')?.addEventListener('submit',changePassword);
    $('#school-main').querySelector('[data-go-profile]')?.addEventListener('click',()=>{currentView='profile';renderStudent();});
    $('#record-form')?.addEventListener('submit',submitRecord);
    $('#school-main').querySelectorAll('[data-redeem]').forEach(b=>b.onclick=()=>redeem(b.dataset.redeem));
    $('#school-main').querySelectorAll('[data-rank-grade]').forEach(b=>b.onclick=()=>{leaderboardGrade=b.dataset.rankGrade;renderStudent();});
  }
  async function loadLeaderboard(grade='all'){
    const target=$('#leaderboard-content');if(!target)return;
    target.innerHTML='<p class="school-muted">正在读取排行榜...</p>';
    let query=db.from('student_profiles').select('id,display_name,grade,avatar_url,star_balance,total_earned').order('star_balance',{ascending:false}).order('total_earned',{ascending:false}).order('display_name',{ascending:true});
    if(grade!=='all')query=query.eq('grade',Number(grade));
    const {data,error}=await query;
    if(!$('#leaderboard-content'))return;
    if(error){$('#leaderboard-content').innerHTML=`<p class="school-error">读取排行榜失败：${esc(error.message)}</p><button class="school-btn alt" id="retry-leaderboard">重新加载</button>`;$('#retry-leaderboard').onclick=()=>loadLeaderboard(grade);return;}
    if(!data||!data.length){$('#leaderboard-content').innerHTML='<p class="school-muted">目前还没有排行榜资料。</p>';return;}
    const medals=['🥇','🥈','🥉'];
    $('#leaderboard-content').innerHTML=`<div class="leaderboard-list">${data.map((s,i)=>`<div class="leaderboard-item ${s.id===user.id?'me':''}"><div class="leaderboard-rank">${medals[i]||('#'+(i+1))}</div>${s.avatar_url?`<img class="leaderboard-avatar" src="${esc(s.avatar_url)}" alt="">`:'<span class="leaderboard-avatar">🌟</span>'}<div class="leaderboard-info"><strong>${esc(s.display_name)} ${s.id===user.id?'<small>（我）</small>':''}</strong><small>${Number(s.grade)}年级</small></div><div class="leaderboard-score">⭐ ${Number(s.star_balance)||0}<small>可用星星</small></div></div>`).join('')}</div>`;
  }
  function recordRow(r){return `<div class="school-row"><div><b>${esc(r.emoji||'⭐')} ${esc(r.title)}</b><div class="school-muted">${new Date(r.created_at).toLocaleString('zh-MY')} · ${esc(r.category||'')}</div></div><b>${statusText(r.status)}${r.status==='approved'?' · ⭐ '+(r.stars||0):''}</b></div>`;}
  function statusText(s){return ({pending:'⏳ 待审核',approved:'✅ 已通过',rejected:'❌ 未通过'})[s]||s;}
  async function saveProfile(e){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')).trim();if(!name){alert('显示名字不能为空。');return;}const {error}=await db.from('student_profiles').update({display_name:name,motto:String(f.get('motto')).trim()}).eq('id',user.id);if(error){alert('保存失败：'+error.message);return;}await loadStudent();currentView='profile';renderStudent();alert('个人资料已保存！');}
  async function uploadAvatar(e){e.preventDefault();const form=e.currentTarget;const file=form.elements.avatar.files[0];const msg=$('#avatar-message');if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)){msg.textContent='只支持 JPG、PNG 或 WebP 图片。';return;}if(file.size>2*1024*1024){msg.textContent='图片不能超过 2MB。';return;}msg.textContent='正在上传头像...';const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path=`${user.id}/avatar.${ext}`;const {error:uploadError}=await db.storage.from('student-avatars').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(uploadError){msg.textContent='上传失败：'+uploadError.message;return;}const {data}=db.storage.from('student-avatars').getPublicUrl(path);const avatarUrl=data.publicUrl+`?v=${Date.now()}`;const {error:updateError}=await db.from('student_profiles').update({avatar_url:avatarUrl}).eq('id',user.id);if(updateError){msg.textContent='头像已上传，但保存资料失败：'+updateError.message;return;}await loadStudent();currentView='profile';renderStudent();alert('头像更新成功！');}
  async function changePassword(e){e.preventDefault();const form=e.currentTarget;const password=form.elements.password.value;const confirm=form.elements.confirm.value;const msg=$('#password-message');if(!/^\d{6}$/.test(password)){msg.textContent='密码必须是 6 位数字。';return;}if(password!==confirm){msg.textContent='两次输入的密码不一致。';return;}msg.textContent='正在更新密码...';const {error}=await db.auth.updateUser({password});if(error){msg.textContent='修改失败：'+error.message;return;}form.reset();msg.textContent='密码修改成功！下次登录请使用新密码。';}
  async function submitRecord(e){e.preventDefault();const f=new FormData(e.currentTarget);const title=String(f.get('title')).trim();const {error}=await db.rpc('submit_behavior',{p_title:title,p_category:String(f.get('category')||'kindness'),p_emoji:'⭐',p_note:String(f.get('note')).trim()||null,p_evidence_url:null});const msg=$('#record-message');if(error){msg.textContent='提交失败：'+error.message;return;}msg.textContent='提交成功！老师审核后会通知你。';e.currentTarget.reset();await loadRecords();}
  async function redeem(id){const qty=Number(prompt('请输入兑换数量（1–20）','1'));if(!Number.isInteger(qty)||qty<1||qty>20)return;const {error}=await db.rpc('request_redemption',{p_reward_id:id,p_quantity:qty});if(error){alert('申请失败：'+error.message);return;}await loadStudent();alert('兑换申请已提交！');}
  async function loadAdmin(){const [a,b]=await Promise.all([db.from('behavior_records').select('*,student_profiles(student_code,display_name,grade)').order('created_at',{ascending:false}),db.from('redemptions').select('*,student_profiles(student_code,display_name,grade),reward_items(name,emoji)').order('created_at',{ascending:false})]);records=a.data||[];redemptions=b.data||[];await loadRewards();renderAdmin();}
  function renderAdmin(){
    const pending=records.filter(r=>r.status==='pending');
    $('#logout').classList.remove('school-hidden');
    $('#school-main').innerHTML=`<section class="school-card school-hero"><h1>👑 管理员中心</h1><p>审核学生优秀表现、管理学生账号与奖励。</p></section><div class="school-nav"><button data-admin="records" class="active">优秀表现审核</button><button data-admin="redemptions">兑换审核</button><button data-admin="students">新增学生</button><button data-admin="rewards">奖励管理</button><button data-admin="teachers">老师管理</button></div><div id="admin-content"></div>`;
    const renderPart=async(part)=>{document.querySelectorAll('[data-admin]').forEach(x=>x.classList.toggle('active',x.dataset.admin===part));const el=$('#admin-content');
      if(part==='records')el.innerHTML=`<section class="school-card"><h2>待审核优秀表现（${pending.length}）</h2>${pending.map(r=>`<div class="school-row"><div><b>${esc(r.title)}</b><div class="school-muted">${esc(r.student_profiles?.display_name)} · ${r.student_profiles?.grade}年级 · ${esc(r.student_profiles?.student_code)}</div><div>${esc(r.note||'')}</div></div><div><input class="school-input" style="width:80px" type="number" min="1" max="100" value="2" id="stars-${r.id}"><button class="school-btn" data-approve="${r.id}">通过</button> <button class="school-btn danger" data-reject="${r.id}">拒绝</button></div></div>`).join('')||'<p>目前没有待审核项目。</p>'}</section>`;
      if(part==='redemptions')el.innerHTML=`<section class="school-card"><h2>兑换申请审核</h2>${redemptions.filter(r=>r.status==='pending').map(r=>`<div class="school-row"><div><b>${esc(r.reward_items?.name||'奖励')} × ${r.quantity}</b><div class="school-muted">${esc(r.student_profiles?.display_name)} · 扣除 ${r.total_cost} 星</div></div><div><button class="school-btn" data-redemption="${r.id}" data-ok="true">通过</button> <button class="school-btn danger" data-redemption="${r.id}" data-ok="false">拒绝</button></div></div>`).join('')||'<p>目前没有待审核兑换。</p>'}</section>`;
      if(part==='students')el.innerHTML=`<section class="school-card"><h2>新增学生账号</h2><form id="new-student"><label class="school-label">学生编号</label><input class="school-input" name="student_code" required placeholder="例如 S001"><label class="school-label">学生姓名</label><input class="school-input" name="display_name" required maxlength="80"><label class="school-label">年级</label><select class="school-input" name="grade">${[1,2,3,4,5,6].map(n=>`<option value="${n}">${n} 年级</option>`).join('')}</select><label class="school-label">初始密码（6位数字）</label><input class="school-input" name="password" type="password" minlength="6" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" required><button class="school-btn">建立学生账号</button></form><p id="student-result"></p><p class="school-muted">学生登录时使用学生编号和此初始密码。</p></section>`;
      if(part==='teachers'){await renderTeacherManagement(el);return;}
      if(part==='rewards')el.innerHTML=`<section class="school-card"><h2>新增奖励</h2><form id="new-reward"><label class="school-label">奖励名称</label><input class="school-input" name="name" required><label class="school-label">说明</label><input class="school-input" name="description"><label class="school-label">图标 Emoji</label><input class="school-input" name="emoji" value="🎁" maxlength="8"><label class="school-label">所需星星</label><input class="school-input" name="points_cost" type="number" min="1" required><label class="school-label">库存</label><input class="school-input" name="stock" type="number" min="0" value="10" required><button class="school-btn">上架奖励</button></form><h3>现有奖励</h3>${rewards.map(r=>`<div class="school-row">${esc(r.emoji)} ${esc(r.name)} · ${r.points_cost}星 · 库存${r.stock}</div>`).join('')}</section>`;
      el.querySelectorAll('[data-approve],[data-reject]').forEach(b=>b.onclick=()=>reviewRecord(b.dataset.approve||b.dataset.reject,b.hasAttribute('data-approve'),Number($('#stars-'+(b.dataset.approve||b.dataset.reject))?.value||2)));
      el.querySelectorAll('[data-redemption]').forEach(b=>b.onclick=()=>reviewRedemption(b.dataset.redemption,b.dataset.ok==='true'));
      $('#new-student')?.addEventListener('submit',createStudent);$('#new-reward')?.addEventListener('submit',createReward);
    };
    document.querySelectorAll('[data-admin]').forEach(b=>b.onclick=()=>renderPart(b.dataset.admin));renderPart('records');
  }

  async function renderTeacherManagement(el){
    el.innerHTML='<section class="school-card"><p class="school-muted">正在读取老师与科目资料...</p></section>';
    const [teacherResult, subjectResult, assignmentResult] = await Promise.all([
      db.from('teacher_profiles').select('id,teacher_code,full_name,email,is_active,created_at').order('full_name'),
      db.from('subjects').select('id,name,description,is_active').order('name'),
      db.from('teacher_subjects').select('teacher_id,subject_id')
    ]);
    if(teacherResult.error||subjectResult.error||assignmentResult.error){
      const err=teacherResult.error||subjectResult.error||assignmentResult.error;
      el.innerHTML=`<section class="school-card"><p class="school-error">读取老师资料失败：${esc(err.message)}</p><p class="school-muted">请确认 teacher_code 字段已新增，并检查 teacher_profiles、subjects、teacher_subjects 的 RLS 权限。</p></section>`;
      return;
    }
    const teachers=teacherResult.data||[], subjects=subjectResult.data||[], assignments=assignmentResult.data||[];
    const subjectOptions=subjects.filter(x=>x.is_active).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
    el.innerHTML=`
      <section class="school-card"><h2>👩‍🏫 建立老师账号</h2>
        <form id="new-teacher"><label class="school-label">老师编号</label><input class="school-input" name="teacher_code" required maxlength="30" placeholder="例如 T001">
        <label class="school-label">老师姓名</label><input class="school-input" name="full_name" required maxlength="80">
        <label class="school-label">初始密码（6 位数字）</label><input class="school-input" name="password" type="password" minlength="6" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" required>
        <button class="school-btn">建立老师账号</button></form><p id="teacher-result" aria-live="polite"></p>
        <p class="school-muted">老师登录编号为老师编号，系统会自动建立内部登录邮箱。</p>
      </section>
      <section class="school-card"><h2>📚 科目管理</h2><form id="new-subject"><label class="school-label">科目名称</label><input class="school-input" name="name" required maxlength="80" placeholder="例如 Mathematics"><label class="school-label">科目说明（可选）</label><input class="school-input" name="description" maxlength="200"><button class="school-btn">新增科目</button></form>
      <div>${subjects.map(x=>`<div class="school-row"><div><b>${esc(x.name)}</b><div class="school-muted">${esc(x.description||'')}</div></div><button class="school-btn ${x.is_active?'danger':'alt'}" data-subject-toggle="${x.id}" data-active="${x.is_active}">${x.is_active?'停用':'启用'}</button></div>`).join('')||'<p class="school-muted">暂时没有科目。</p>'}</div></section>
      <section class="school-card"><h2>🧑‍🏫 老师名单与科目分配</h2>
        ${teachers.map(t=>{const assigned=assignments.filter(a=>a.teacher_id===t.id).map(a=>subjects.find(x=>x.id===a.subject_id)?.name).filter(Boolean);return `<div class="school-row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(t.full_name)}</b> <span class="school-muted">(${esc(t.teacher_code||'未设置编号')})</span><div class="school-muted">${esc(t.email||'')} · ${t.is_active?'使用中':'已停用'}</div><div style="margin-top:6px">负责科目：${assigned.length?assigned.map(esc).join('、'):'尚未分配'}</div></div><div style="min-width:210px"><form data-assign-teacher="${t.id}"><select class="school-input" name="subject_id" required>${subjectOptions||'<option value="">请先建立科目</option>'}</select><button class="school-btn" ${subjectOptions?'':'disabled'}>分配科目</button></form><button class="school-btn ${t.is_active?'danger':'alt'}" data-teacher-toggle="${t.id}" data-active="${t.is_active}">${t.is_active?'停用账号':'重新启用'}</button></div></div>`;}).join('')||'<p class="school-muted">暂时没有老师账号。</p>'}
      </section>`;
    $('#new-teacher')?.addEventListener('submit',async e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);const payload={...Object.fromEntries(f.entries()),organization_id:membership.organization_id};
      const out=$('#teacher-result');if(!/^\d{6}$/.test(String(payload.password||''))){out.textContent='密码必须是 6 位数字。';return;}
      const {data,error}=await db.functions.invoke('admin-create-teacher',{body:payload});
      if(error||!data?.success){out.textContent='创建失败：'+(data?.error||error?.message||'未知错误');return;}
      out.textContent=`创建成功：${data.teacher.full_name}（${data.teacher.teacher_code}）`;e.currentTarget.reset();await renderTeacherManagement(el);
    });
    $('#new-subject')?.addEventListener('submit',async e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);const payload={organization_id:membership.organization_id,name:String(f.get('name')).trim(),description:String(f.get('description')).trim()||null,is_active:true};
      const {error}=await db.from('subjects').insert(payload);if(error){alert('新增科目失败：'+error.message);return;}await renderTeacherManagement(el);
    });
    el.querySelectorAll('[data-assign-teacher]').forEach(form=>form.addEventListener('submit',async e=>{
      e.preventDefault();const teacherId=form.dataset.assignTeacher;const subjectId=new FormData(form).get('subject_id');
      const {error}=await db.from('teacher_subjects').upsert({organization_id:membership.organization_id,teacher_id:teacherId,subject_id:subjectId},{onConflict:'teacher_id,subject_id',ignoreDuplicates:true});
      if(error){alert('分配科目失败：'+error.message);return;}await renderTeacherManagement(el);
    }));
    el.querySelectorAll('[data-teacher-toggle]').forEach(b=>b.onclick=async()=>{
      const next=b.dataset.active!=='true';if(!confirm(next?'确定重新启用这位老师？':'确定停用这位老师？'))return;
      const {error}=await db.from('teacher_profiles').update({is_active:next}).eq('id',b.dataset.teacherToggle);
      if(error){alert('更新老师状态失败：'+error.message);return;}await renderTeacherManagement(el);
    });
    el.querySelectorAll('[data-subject-toggle]').forEach(b=>b.onclick=async()=>{
      const next=b.dataset.active!=='true';if(!confirm(next?'确定启用这个科目？':'确定停用这个科目？'))return;
      const {error}=await db.from('subjects').update({is_active:next}).eq('id',b.dataset.subjectToggle);
      if(error){alert('更新科目状态失败：'+error.message);return;}await renderTeacherManagement(el);
    });
  }

  async function reviewRecord(id,approved,stars){if(approved&&(!Number.isInteger(stars)||stars<1||stars>100)){alert('星星必须是1至100');return;}const {error}=await db.rpc('review_behavior',{p_behavior_id:id,p_decision:approved?'approved':'rejected',p_stars:approved?stars:null});if(error){alert('审核失败：'+error.message);return;}await loadAdmin();}
  async function reviewRedemption(id,approved){const {error}=await db.rpc('review_redemption',{p_redemption_id:id,p_approved:approved});if(error){alert('操作失败：'+error.message);return;}await loadAdmin();}
  async function createStudent(e){e.preventDefault();const f=new FormData(e.currentTarget);const payload=Object.fromEntries(f.entries());if(!/^\d{6}$/.test(String(payload.password||''))){$('#student-result').textContent='初始密码必须是 6 位数字。';return;}payload.grade=Number(payload.grade);payload.organization_id=membership.organization_id;const {data,error}=await db.functions.invoke('admin-create-student',{body:payload});const out=$('#student-result');if(error){out.textContent='创建失败：'+error.message;return;}out.textContent=`创建成功：${data.student.display_name}（${data.student.student_code}）`;e.currentTarget.reset();}
  async function createReward(e){e.preventDefault();const f=new FormData(e.currentTarget);const payload={organization_id:membership.organization_id,name:String(f.get('name')).trim(),description:String(f.get('description')).trim(),emoji:String(f.get('emoji')).trim()||'🎁',points_cost:Number(f.get('points_cost')),stock:Number(f.get('stock')),is_active:true};const {error}=await db.from('reward_items').insert(payload);if(error){alert('上架失败：'+error.message);return;}await loadAdmin();alert('奖励已上架。');}
  async function logout(){await db.auth.signOut();user=null;profile=null;membership=null;isAdmin=false;isTeacher=false;records=[];rewards=[];redemptions=[];currentView='home';showLogin();}
  async function start(){injectStyles();mount();db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);$('#logout').onclick=logout;const {data}=await db.auth.getSession();if(data.session){user=data.session.user;const m=await db.rpc('get_my_membership');if(m.error||!m.data?.length){await db.auth.signOut();showLogin('当前账号没有有效机构成员身份。');return;}membership=m.data[0];isAdmin=membership.role==='super_admin';isTeacher=membership.role==='teacher';if(isAdmin)await loadAdmin();else if(isTeacher)await loadTeacher();else await loadStudent();}else showLogin();}
  document.addEventListener('DOMContentLoaded',start);
})();
