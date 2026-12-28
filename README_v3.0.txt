闪闪星星屋 v3.1 - 学生个人资料与六位数字密码

新增功能：
1. 学生主页增加「编辑个人资料」入口。
2. 新增「个人资料」导航页。
3. 学生可以上传 JPG / PNG / WebP 头像（最大 2MB）。
4. 学生可以修改显示名字和座右铭。
5. 学生可以修改登录密码（必须为 6 位数字，并进行二次确认）。
6. 上传头像后，排行榜与学生名单会使用新的头像。
7. Service Worker 缓存版本升级，更新后请强制刷新一次。

部署步骤：
1. 先备份目前 GitHub Pages 仓库内容。
2. 解压本 ZIP，将里面的 index.html、app.js、styles.css、sw.js、manifest.json、icons 文件夹上传并覆盖仓库同名文件。
3. 打开 Supabase Dashboard -> SQL Editor。
4. 打开 supabase/v3_storage_setup.sql，复制全部内容并执行一次。它会建立公开读取的 student-avatars Storage bucket，并限制已登录学生只能上传/更新自己 UUID 文件夹里的头像。
5. 等待 GitHub Pages 部署完成，打开网页后按 Ctrl + Shift + R 强制刷新。

重要说明：
- 不需要更改 Supabase URL 或 Publishable Key。
- 不需要 service_role key。
- 学生密码通过 Supabase Auth updateUser 修改，不会写入 student_profiles。
- 本版本保留原有学生、管理员、积分、审核、礼物兑换及排行榜功能。
- 如果修改个人资料时出现 permission denied for table student_profiles，说明当前 student_profiles 的 UPDATE column grant 未包含 display_name / motto / avatar_url；请先检查现有 RLS 与 column grants，不要直接开放整张表。

密码规则：学生新增账号和学生修改密码统一使用 6 位数字，不要求大小写字母或特殊符号。现有账号密码不会自动改变；学生需要自行修改后才会使用新规则。Supabase Auth 项目的密码最低长度需设为 6。
