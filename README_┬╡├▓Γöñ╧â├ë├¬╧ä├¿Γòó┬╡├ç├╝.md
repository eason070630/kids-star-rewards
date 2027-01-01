# GrowHub v4.1 整合工作状态

## 当前完成
- 已保留新版 `kids-star-rewards-main` 原始 UI 源码。
- 已保留 GrowHub v4.0 Supabase 多机构版原始源码。
- 已根据用户提供的真实 schema / RPC / RLS 检查结果，准备增量数据库扩展脚本：`supabase/growhub_v4_1_expansion.sql`。
- 扩展内容包括自定义书本、表现选项、行为关联字段、挑战任务、挑战提交、礼物照片与分发范围、兑换备注与处理信息。
- 增加安全 RPC：`submit_behavior_option`、`request_redemption`、`submit_challenge_submission`、`review_challenge_submission`。
- `review_redemption` 改为按当前机构 `super_admin` 校验，不再依赖旧全局 `is_admin()`。
- 老师查看行为记录及挑战提交的策略改为按负责老师或已分配科目限制。

## 重要：尚未完成
这不是可直接上线的完整 v4.1，也没有声称已完成新版 UI 与 Supabase 的全量连接。两套原始 UI 的数据模型和交互架构差异较大，需要逐项改写并验证。

尚待完成：
1. 把新版 UI 的 LocalStorage `state` 完整迁移为 Supabase 数据加载层。
2. 将学生登录接到 Supabase Auth，并确保学生 PIN 为 6 位数字；不能把 PIN 明文保存在数据库。
3. 接通行为提交 / 审核、礼物申请 / 审核、挑战提交 / 审核。
4. 接通书本、学生、老师、科目、表现选项、礼物和挑战管理。
5. 将图片改为 Supabase Storage 上传，不再保存 base64 到 LocalStorage。
6. 实现并验证跨机构隔离、老师科目授权、并发兑换和重复审核防护。
7. 对 Edge Functions（机构注册、建立学生和老师账号）进行 organization-aware 检查。

## 数据库迁移注意
- 先在 staging 项目执行并测试，正式项目执行前必须备份。
- 不要把此脚本直接视为已在用户 Supabase 项目成功运行。
- 脚本为 additive migration，不 drop/truncate 既有核心表。
- 现有 `submit_behavior` 与 `review_behavior` 仍保留；新 UI 选择表现选项时应调用 `submit_behavior_option`。
- 礼物申请必须调用 `request_redemption`，不能由前端直接扣积分或减少库存。

## 2027-01-01 继续整合记录

本轮新增：
- `sources/kids-star-rewards-main/supabase-cloud-adapter.js`：Supabase Auth 登录、机构成员身份读取、机构数据读取与 UI state 结构映射、表现提交/审核、礼物兑换/审核、挑战提交/审核、图片上传接口。
- 新版 `index.html` 已加入 Supabase JS SDK 和 adapter 脚本引用。
- `supabase/growhub_v4_1_expansion.sql` 补充了 `growhub-media` Storage bucket、按机构目录授权的上传/更新/删除策略，以及常用索引。

**重要状态说明：** adapter 目前是独立数据层，尚未替换新版 `app.js` 中所有 LocalStorage 读写和页面事件处理。因此目前不能把新版 UI 当成已经完成云端整合的版本部署。下一步必须逐个接入登录流程、页面初始化、行为/兑换/挑战事件，以及管理员管理 CRUD；还需要在 staging 数据库核对并执行迁移。Storage bucket 公开读取意味着已上传图片 URL 可被持有者查看，不要上传敏感资料。

已运行 `node --check` 检查 adapter 与原 UI JavaScript 的语法；这不等于已连接 Supabase 或完成端到端测试。

## 依据项目真实数据库函数新增的对齐补丁

已根据你提供的 `get_my_membership()`、`is_org_member()`、`is_org_super_admin()`、
`submit_behavior()`、`review_behavior()` 和 `review_redemption()` 定义进行对齐。
确认 v4.0 学生登录使用 `@students.example.com`，学生密码为 6 位数字。

新增 `supabase/growhub_v4_1_schema_alignment.sql`：
- 老师必须是同一机构的 active teacher，且被分配到对应老师/科目，才能审核表现。
- 挑战审核也增加 active teacher 及老师/科目分配检查。
- 保留旧版 `review_redemption(uuid, boolean)` 调用签名，移除全局 `is_admin()` 依赖。
- 拒绝兑换时，按同一机构退回积分及库存。
- 防止同一学生对同一挑战任务存在多个 pending/approved 提交。

执行顺序（先在 staging 测试）：
1. `supabase/growhub_v4_1_expansion.sql`
2. `supabase/growhub_v4_1_schema_alignment.sql`

注意：新增唯一索引前请检查现有重复提交：
```sql
select challenge_id, student_id, count(*)
from public.challenge_submissions
where status in ('pending','approved')
group by challenge_id, student_id
having count(*) > 1;
```

这两份 SQL 是后端迁移材料，不代表新版 UI 已全量接入。新版 `app.js` 仍含本地状态与本地 PIN 流程；前端事件迁移、学生/老师/管理员 CRUD 及真实端到端测试仍未完成。
