/* GrowHub v4.1 - Supabase cloud data adapter
 * This adapter is deliberately separate from app.js until the UI event handlers
 * are migrated. It never writes demo/localStorage data to the cloud.
 */
(() => {
  'use strict';
  const URL = 'https://qnflofhhzqhphvkoclzv.supabase.co';
  const KEY = 'sb_publishable_QP5LwdsjnjwerCXi3ID8ag_zf_4SAtk';
  const STUDENT_SUFFIX = '@students.example.com';
  let client = null;
  let sessionUser = null;
  let membership = null;

  const required = (value, label) => {
    if (value === undefined || value === null || value === '') throw new Error(`${label}不能为空`);
    return value;
  };
  const rows = async (query, label) => {
    const { data, error } = await query;
    if (error) throw new Error(`${label}：${error.message}`);
    return data || [];
  };

  async function init() {
    if (!window.supabase?.createClient) throw new Error('Supabase SDK 尚未加载');
    if (!client) client = window.supabase.createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    sessionUser = data.session?.user || null;
    if (sessionUser) await refreshMembership();
    return { user: sessionUser, membership };
  }

  async function invokePinFunction(name, body) {
    const response = await fetch(`${URL}/functions/v1/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
      body: JSON.stringify(body)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || payload.message || `登录失败（${response.status}）`);
      error.code = payload.code || null;
      throw error;
    }
    return payload;
  }

  async function acceptPinSession(payload) {
    if (!payload?.token_hash) throw new Error('登录服务没有返回有效会话');
    const { data, error } = await client.auth.verifyOtp({ token_hash: payload.token_hash, type: 'magiclink' });
    if (error) throw error;
    sessionUser = data.user;
    await refreshMembership();
    return { user: sessionUser, membership };
  }

  async function signIn(identifier, pin, role) {
    required(identifier, '登录账号'); required(pin, 'PIN');
    if (!/^\d{4}$/.test(String(pin))) throw new Error('PIN 必须是 4 位数字');
    const payload = await invokePinFunction('pin-login', {
      identifier: String(identifier).trim(), pin: String(pin), role
    });
    const result = await acceptPinSession(payload);
    const expectedRole = role === 'admin' ? 'super_admin' : role;
    if (!membership || membership.role !== expectedRole) {
      await signOut();
      throw new Error('账号身份与选择的登录身份不一致');
    }
    return result;
  }

  async function initializeAdminPin(email, currentPassword, newPin) {
    required(email, '管理员邮箱'); required(currentPassword, '原 Supabase 密码');
    if (!/^\d{4}$/.test(String(newPin))) throw new Error('PIN 必须是 4 位数字');
    const payload = await invokePinFunction('admin-initialize-pin', {
      email: String(email).trim().toLowerCase(), current_password: currentPassword, pin: String(newPin)
    });
    return acceptPinSession(payload);
  }

  async function resetUserPin(userId, pin) {
    required(userId, '目标账号');
    if (!/^\d{4}$/.test(String(pin))) throw new Error('PIN 必须是 4 位数字');
    const { data, error } = await client.functions.invoke('admin-reset-user-pin', {
      body: { user_id: userId, pin: String(pin) }
    });
    if (error) throw error;
    return data;
  }

  async function refreshMembership() {
    const { data, error } = await client.rpc('get_my_membership');
    if (error) throw error;
    if (!data?.length) throw new Error('账号没有有效的机构成员身份');
    membership = data[0];
    return membership;
  }

  async function signOut() {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    sessionUser = null; membership = null;
  }

  // Converts the current organization's relational data into the shape expected
  // by the new book UI. IDs remain database UUIDs so writes can use them directly.
  async function loadOrganizationState() {
    if (!sessionUser || !membership) throw new Error('请先登录');
    const org = membership.organization_id;
const [bookRows, subjectRows, teacherRows, teacherSubjectRows, memberRows, studentRows, optionRows,
  rewardRows, challengeRows, behaviorRows, redemptionRows, submissionRows] = await Promise.all([
      rows(client.from('organization_books').select('*').eq('organization_id', org).eq('is_active', true).order('sort_order'), '读取书本失败'),
      rows(client.from('subjects').select('*').eq('organization_id', org).eq('is_active', true).order('name'), '读取科目失败'),
      rows(client.from('teacher_profiles').select('*').eq('organization_id', org).eq('is_active', true).order('full_name'), '读取老师失败'),
      rows(client.from('teacher_subjects').select('*').eq('organization_id', org), '读取老师科目关系失败'),
      rows(client.from('organization_members').select('user_id, role').eq('organization_id', org).eq('status', 'active'), '读取机构成员角色失败'),
      rows(client.from('student_profiles').select('*').eq('organization_id', org).order('display_name'), '读取学生失败'),
      rows(client.from('behavior_options').select('*').eq('organization_id', org).eq('is_active', true).order('sort_order'), '读取表现选项失败'),
      rows(client.from('reward_items').select('*').eq('organization_id', org).eq('is_active', true).order('created_at'), '读取礼物失败'),
      rows(client.from('challenge_tasks').select('*').eq('organization_id', org).eq('is_active', true).order('created_at', { ascending: false }), '读取挑战失败'),
      rows(client.from('behavior_records').select('*').eq('organization_id', org).order('created_at', { ascending: false }), '读取表现记录失败'),
      rows(client.from('redemptions').select('*').eq('organization_id', org).order('created_at', { ascending: false }), '读取兑换申请失败'),
      rows(client.from('challenge_submissions').select('*').eq('organization_id', org).order('created_at', { ascending: false }), '读取挑战提交失败')
    ]);

    const memberRoleByUserId = new Map(memberRows.map(x => [x.user_id, x.role]));

    const recordsByStudent = new Map();
    for (const r of behaviorRows) {
      const list = recordsByStudent.get(r.student_id) || [];
      list.push({ id:r.id, type:r.status === 'approved' ? 'earn' : 'pending', title:r.title,
        emoji:r.emoji || '✨', stars:r.stars || 0, dateKey:String(r.created_at).slice(0,10),
        timestamp:Date.parse(r.created_at), status:r.status, note:r.note, subjectId:r.subject_id,
        teacherId:r.teacher_id, evidenceUrl:r.evidence_url });
      recordsByStudent.set(r.student_id, list);
    }

    return {
      version: 4.1,
      organization: { id:org, name:membership.organization_name, slug:membership.organization_slug },
      settings: { managementMode:'subject' },
      books: bookRows.map(x => ({ id:x.id, name:x.name, desc:x.description || '', theme:x.theme || 'amber', emoji:x.emoji || '📚' })),
      subjects: subjectRows.map(x => ({ id:x.id, name:x.name, emoji:x.emoji || '📚' })),
teachers: teacherRows.map(x => ({
  id: x.id,
  name: x.full_name,
  role: memberRoleByUserId.get(x.id) === 'super_admin' ? 'admin' : 'teacher',
  avatar: x.avatar_url || '👩‍🏫',
  subjectIds: teacherSubjectRows
    .filter(ts => ts.teacher_id === x.id)
    .map(ts => ts.subject_id),
  email: x.email
})),
     students: studentRows.map(x => ({ id:x.id, code:x.student_code, name:x.display_name, bookId:x.book_id || null,
        avatar:x.avatar_url || '🌟', stars:x.star_balance || 0, totalEarned:x.total_earned || 0,
        records:recordsByStudent.get(x.id) || [] })),
      tasks: optionRows.map(x => ({ id:x.id, title:x.title, emoji:x.emoji || '✨', stars:0,
        subjectId:x.subject_id, teacherId:x.teacher_id })),
      gifts: rewardRows.map(x => ({ id:x.id, title:x.name, emoji:x.emoji || '🎁', cost:x.points_cost,
        desc:x.description || '', photo:x.image_url || '', ownerType:x.owner_type || 'all',
        teacherId:x.owner_teacher_id || '', subjectId:x.owner_subject_id || '', stock:x.stock })),
      challenges: challengeRows.map(x => ({ id:x.id, title:x.title, date:x.due_on || '', requirement:x.requirement,
        evidence:x.evidence_instruction || '', stars:x.reward_stars, subjectId:x.subject_id, teacherId:x.teacher_id })),
      requests: [
        ...redemptionRows.map(x => ({ id:x.id, kind:'gift', studentId:x.student_id,
          studentName:studentRows.find(s => s.id === x.student_id)?.display_name || '学生',
          studentCode:studentRows.find(s => s.id === x.student_id)?.student_code || '',
          title:rewardRows.find(g => g.id === x.reward_id)?.name || '礼物兑换',
          emoji:rewardRows.find(g => g.id === x.reward_id)?.emoji || '🎁',
          targetType:rewardRows.find(g => g.id === x.reward_id)?.owner_type || 'all',
          targetTeacherId:rewardRows.find(g => g.id === x.reward_id)?.owner_teacher_id || '',
          targetSubjectId:rewardRows.find(g => g.id === x.reward_id)?.owner_subject_id || '',
          stars:x.total_cost, status:x.status, studentNote:x.student_note || '', adminNote:x.admin_note || '',
          createdAt:Date.parse(x.created_at), rewardId:x.reward_id, quantity:x.quantity })),
        ...submissionRows.map(x => ({ id:x.id, kind:'challenge', challengeId:x.challenge_id,
          studentId:x.student_id, studentName:studentRows.find(s => s.id === x.student_id)?.display_name || '学生',
          studentCode:studentRows.find(s => s.id === x.student_id)?.student_code || '',
          title:challengeRows.find(ch => ch.id === x.challenge_id)?.title || '挑战任务', emoji:'🏆',
          targetType:challengeRows.find(ch => ch.id === x.challenge_id)?.teacher_id ? 'teacher' : 'subject',
          targetTeacherId:challengeRows.find(ch => ch.id === x.challenge_id)?.teacher_id || '',
          targetSubjectId:challengeRows.find(ch => ch.id === x.challenge_id)?.subject_id || '',
          status:x.status, studentNote:x.student_note || '', adminNote:x.admin_note || '',
          evidencePhoto:x.evidence_url || '', stars:x.awarded_stars || challengeRows.find(ch => ch.id === x.challenge_id)?.reward_stars || 0,
          createdAt:Date.parse(x.created_at) })),
        ...behaviorRows.filter(x => !x.behavior_option_id).map(x => ({ id:x.id, kind:'deed',
          studentId:x.student_id, studentName:studentRows.find(s => s.id === x.student_id)?.display_name || '学生',
          studentCode:studentRows.find(s => s.id === x.student_id)?.student_code || '',
          title:x.title, emoji:x.emoji || '🌈', stars:x.requested_stars || x.stars || 0,
          targetType:x.teacher_id ? 'teacher' : 'subject', targetTeacherId:x.teacher_id || '',
          targetSubjectId:x.subject_id || '', status:x.status, studentNote:x.note || '',
          adminNote:x.admin_note || '', evidencePhoto:x.evidence_url || '',
          handledBy:x.reviewed_by || '', createdAt:Date.parse(x.created_at), handledAt:x.reviewed_at ? Date.parse(x.reviewed_at) : null }))
      ]
    };
  }

  async function submitBehaviorOption(optionId, note = '', evidenceUrl = null) {
    const { data, error } = await client.rpc('submit_behavior_option', {
      p_behavior_option_id: required(optionId, '表现选项'), p_note: note || null, p_evidence_url: evidenceUrl
    });
    if (error) throw error; return data;
  }
  async function submitCustomBehavior(title, requestedStars, targetType, targetId, note = '') {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) throw new Error('请填写表现内容');
    if (!Number.isInteger(Number(requestedStars)) || Number(requestedStars) < 1 || Number(requestedStars) > 5) {
      throw new Error('申请星星数必须为 1 至 5');
    }
    if (!['teacher','subject'].includes(targetType)) throw new Error('请选择有效的老师或科目');
    const { data, error } = await client.rpc('submit_custom_behavior', {
      p_title: cleanTitle,
      p_requested_stars: Number(requestedStars),
      p_target_type: targetType,
      p_target_id: required(targetId, '提交对象'),
      p_note: note || null
    });
    if (error) throw error;
    return data;
  }
  async function reviewBehavior(id, decision, stars = null) {
    const { error } = await client.rpc('review_behavior', { p_behavior_id:id, p_decision:decision, p_stars:stars });
    if (error) throw error;
  }
  async function reviewCustomBehavior(id, decision, stars = null, note = '') {
    const { error } = await client.rpc('review_custom_behavior', {
      p_behavior_id:id, p_decision:decision, p_stars:stars, p_admin_note:note || null
    });
    if (error) throw error;
  }
  async function requestRedemption(rewardId, quantity = 1, note = '') {
    const { data, error } = await client.rpc('request_redemption', {
      p_reward_id:rewardId, p_quantity:quantity, p_student_note:note || null
    });
    if (error) throw error; return data;
  }
  async function reviewRedemption(id, approved, note = '') {
    const { error } = await client.rpc('review_redemption_with_note', {
      p_redemption_id:id, p_approved:approved, p_admin_note:note || null
    });
    if (error) throw error;
  }
  async function submitChallenge(challengeId, evidenceUrl = null, note = '') {
    const { data, error } = await client.rpc('submit_challenge_submission', {
      p_challenge_id:challengeId, p_evidence_url:evidenceUrl, p_student_note:note || null
    });
    if (error) throw error; return data;
  }
  async function reviewChallenge(id, decision, note = '', stars = null) {
    const { error } = await client.rpc('review_challenge_submission', {
      p_submission_id:id, p_decision:decision, p_admin_note:note || null, p_stars:stars
    });
    if (error) throw error;
  }

  async function updateStudent(id, data) {
    
    if (!sessionUser || !membership || membership.role !== 'super_admin') throw new Error('只有机构管理员可以修改学生资料');
    const update = {
      display_name: required(String(data.name || '').trim(), '学生姓名'),
      student_code: required(String(data.code || '').trim(), '学生 ID'),
      book_id: data.bookId || null,
      avatar_url: data.avatar || null,
      updated_at: new Date().toISOString()
    };
    const { data: saved, error } = await client.from('student_profiles')
      .update(update).eq('id', id).eq('organization_id', membership.organization_id)
      .select('id, display_name, student_code, book_id, avatar_url').single();
    if (error) throw new Error(`保存学生资料失败：${error.message}`);
    if (!saved) throw new Error('没有找到该学生，资料未保存');
    return saved;
  }
  async function updateTeacher(id, data) {
  if (!sessionUser || !membership || membership.role !== 'super_admin') {
    throw new Error('只有机构管理员可以修改老师资料');
  }

  const org = membership.organization_id;
  const requestedRole = data.role || 'teacher';
  const databaseRole = requestedRole === 'admin'
    ? 'super_admin'
    : requestedRole === 'teacher'
      ? 'teacher'
      : null;

  if (!databaseRole) throw new Error('请选择有效的老师角色');

  const update = {
    full_name: required(String(data.name || '').trim(), '老师姓名'),
    avatar_url: data.avatar || null,
    updated_at: new Date().toISOString()
  };

  // 1. 更新老师基本资料
  const { data: saved, error } = await client.from('teacher_profiles')
    .update(update)
    .eq('id', id)
    .eq('organization_id', org)
    .select('id, full_name, avatar_url')
    .single();

  if (error) throw new Error(`保存老师资料失败：${error.message}`);
  if (!saved) throw new Error('没有找到该老师，资料未保存');

  // 2. 取得最新选择的科目 ID
  const subjectIds = [...new Set(
    (Array.isArray(data.subjectIds) ? data.subjectIds : [])
      .filter(Boolean)
  )];

  // 3. 删除老师旧的科目关联
  const { error: deleteError } = await client.from('teacher_subjects')
    .delete()
    .eq('teacher_id', id)
    .eq('organization_id', org);

  if (deleteError) {
    throw new Error(`更新老师科目失败：${deleteError.message}`);
  }

  // 4. 保存新的科目关联
  if (subjectIds.length > 0) {
    const newRelations = subjectIds.map(subjectId => ({
      teacher_id: id,
      subject_id: subjectId,
      organization_id: org
    }));

    const { error: insertError } = await client.from('teacher_subjects')
      .insert(newRelations);

    if (insertError) {
      throw new Error(`保存老师科目失败：${insertError.message}`);
    }
  }

  // 5. 保存机构成员角色。仅允许更新已有老师/管理员成员，不触碰学生账号。
  const { data: savedMembership, error: roleError } = await client
    .from('organization_members')
    .update({ role: databaseRole })
    .eq('user_id', id)
    .eq('organization_id', org)
    .eq('status', 'active')
    .in('role', ['teacher', 'super_admin'])
    .select('user_id, role')
    .maybeSingle();

  if (roleError) {
    throw new Error(`老师资料及科目已保存，但角色保存失败：${roleError.message}`);
  }
  if (!savedMembership) {
    throw new Error('老师资料及科目已保存，但找不到对应的有效老师成员账号，角色未保存');
  }

  return {
    ...saved,
    role: savedMembership.role,
    subjectIds
  };
}
  async function uploadImage(file, folder = 'uploads') {
    if (!(file instanceof File)) throw new Error('请选择图片');
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('只支持 JPG、PNG、WebP 图片');
    if (file.size > 3 * 1024 * 1024) throw new Error('图片不能超过 3MB');
    const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
    const path = `${membership.organization_id}/${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from('growhub-media').upload(path, file, { upsert:false, contentType:file.type });
    if (error) throw error;
    const { data } = client.storage.from('growhub-media').getPublicUrl(path);
    return data.publicUrl;
  }

  window.GrowHubCloud = Object.freeze({ init, signIn, initializeAdminPin, resetUserPin, signOut, refreshMembership,
    loadOrganizationState, updateStudent,updateTeacher, submitBehaviorOption, submitCustomBehavior, reviewBehavior, reviewCustomBehavior, requestRedemption,
    reviewRedemption, submitChallenge, reviewChallenge, uploadImage,
    get client(){ return client; }, get user(){ return sessionUser; }, get membership(){ return membership; } });
})();
