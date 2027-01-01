# GrowHub v4.0 — Supabase app integration package

本包以你刚上传的 `GrowHub_v3.2_admin_teacher_management.zip` 为基础制作。
原本的 `index.html`、`styles.css`、图标及整体书架/卡片视觉保留；主要调整 `app.js` 的登录和数据调用。

## 本次更新
- 登录改为学生编号、老师邮箱、机构超级管理员邮箱三种身份。
- 使用 `get_my_membership()` 读取当前账号的机构成员身份，不再依赖旧的全局 `admin_users` 表来判断角色。
- 新增机构注册 UI，调用 `register-organization` Edge Function。
- 学生提交表现改为调用 `submit_behavior()` RPC。
- 老师/超级管理员审核改为调用新签名 `review_behavior(p_behavior_id, p_decision, p_stars)`。
- 加入基本老师审核页面及老师个人姓名/密码修改。
- 新增科目、奖励、老师科目分配时附带当前 organization_id。

## 部署步骤
1. 先备份 Supabase 数据库。
2. 在 Supabase SQL Editor 执行 `supabase/growhub_v4_app_compatibility.sql`。
3. 部署 `supabase/functions/register-organization/index.ts` 为 Edge Function `register-organization`。
4. 确认 Edge Function 的 Supabase 环境变量 `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` 已设置。Service Role Key 只能保存在 Edge Function Secrets，绝对不要放入 app.js。
5. 将本包中的 `app.js`、`index.html`、`styles.css`、`icons/`、`manifest.json`、`sw.js` 部署到原网站。
6. 浏览器强制刷新（Ctrl + Shift + R），再测试登录。

## 重要兼容说明
- `get_my_membership()` 会从当前 Auth 用户的 active organization_members 记录返回机构和角色。角色值必须为 `super_admin`、`teacher`、`student`。
- 旧管理员 `kathychew1137@gmail.com` 的原 Auth 密码不会被此包修改；只要该账号已有 `super_admin` membership，就可以继续登录。
- 原有学生编号登录仍使用 `学生编号 + @students.example.com` 作为 Auth 邮箱。
- 学生行为提交与审核使用你已经建立的新 RPC 函数。
- 你当前 Supabase 的表权限/列权限已经做过收紧；旧版 `admin-create-student`、`admin-create-teacher` Edge Functions 及管理员停用老师操作仍需升级为 organization-aware 的安全版本，否则相关管理操作可能失败。此包会把 organization_id 传给创建函数，但不会假设旧 Edge Function 已经支持该字段。
- 兑换审核仍调用原 `review_redemption` RPC；请确认该函数也已按 organization_id 做权限检查。
- 目前老师审核权限按同机构老师开放，尚未按 teacher_subjects 做科目范围限制。
- 公共注册上线前仍应加入 CAPTCHA、速率限制、邮件验证/滥用防护。请先在测试环境验证，不要直接把未验证版本当作生产安全系统。

## 验收建议
1. 现有管理员邮箱登录，确认进入管理员中心。
2. 现有学生编号登录，确认进入学生主页。
3. 学生提交一条表现，确认 status=pending 且星星不增加。
4. 管理员或老师审核通过，确认只增加一次星星。
5. 注册一个测试机构，确认自动建立 organizations、user_profiles、organization_members 记录。
6. 使用测试机构账号确认看不到 GrowHub Learning Centre 的学生/老师/奖励资料。
