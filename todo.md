# BoolBear Agent TODO

- [x] 升级项目为全栈架构（web-db-user）
- [x] 设计并创建数据库表结构（users扩展, classes, bears, conversations）
- [x] 实现用户注册 API（用户名+密码+班级邀请码）
- [x] 实现用户登录 API
- [x] 实现班级管理 API（创建班级、生成邀请码）
- [x] 实现 Kimi AI 对话代理（流式输出 + 动态 Prompt）
- [x] 实现小熊领养 API（选择熊类型、设置性格）
- [x] 实现小熊养成系统（经验值累积、段位升级）
- [x] 实现对话历史保存和查询
- [x] 重构前端注册/登录页面（接入真实 API）
- [x] 重构前端对话页面（接入 Kimi 流式对话）
- [x] 重构前端养成看板（接入真实数据）
- [x] 重构前端广场页面（接入真实排行榜数据）
- [x] 重构前端领养页面（接入真实 API）
- [x] 实现简单管理员后台（班级管理、邀请码生成、学生数据查看）
- [x] 编写 vitest 测试（22 个测试全部通过）
- [x] 保存检查点并推送 GitHub
- [x] 为管理员后台添加删除用户功能（包括确认对话框、级联删除数据）
- [x] 修复登录流程中的 Cookie 问题（sameSite/secure 配置导致登录状态丢失，26 个测试全部通过）
- [x] 创建知识点数据库表（knowledge_points）
- [x] 实现 LLM 知识点自动提取逻辑（分析对话记录）
- [x] 实现 tRPC 接口（提取知识点、查询列表、学科统计）
- [x] 优化成长看板前端，添加知识点展示和学习轨迹 UI
- [x] 编写知识点功能的 vitest 测试（32 个测试全部通过）
- [x] 设计家长看板数据流和权限模型（分享链接机制）
- [x] 实现后端 API（家长分享链接生成、学习报告查询、对话摘要）
- [x] 实现家长看板前端页面（学习进度、知识点掌握、对话摘要）
- [x] 更新路由和导航，添加家长入口
- [x] 编写家长看板功能的 vitest 测试（41 个测试全部通过）
- [x] 实现后端 API：班级学习数据统计（活跃度、知识点覆盖率、对话数量等）
- [x] 实现后端 API：管理员一键生成学生学习报告（分享链接）
- [x] 实现管理员前端：班级数据可视化图表（学习时长、活跃度、知识点覆盖率）
- [x] 实现管理员前端：学生列表中添加"生成报告"按钮
- [x] 编写管理员数据可视化和报告功能的 vitest 测试（48 个测试全部通过）
- [x] 数据库：conversations 表添加 startedAt/endedAt/durationMinutes 字段
- [x] 后端：对话开始时记录 startedAt，发送消息时更新 endedAt，计算学习时长
- [x] 后端：用户学习时长统计 API（日/周/总计）
- [x] 后端：普通用户生成报告每天限制一次（管理员不限）
- [x] 前端：成长看板展示学习时长数据
- [x] 前端：管理员数据分析展示学习时长
- [x] 前端：报告生成限制提示（普通用户已用完今日次数）
- [x] 编写学习时长追踪和报告限制的 vitest 测试（58 个测试全部通过）

## Bug Fixes

- [x] 修复：报告生成时知识点被重复分析的问题（添加 isAnalyzed 标记字段，59 个测试全部通过）


## Phase 1: MVP - 学习资料管理和 AI 课程生成

### 数据库设计
- [x] 创建 learning_materials 表（资料名称、描述、内容、学科、创建者、创建时间）
- [x] 创建 generated_courses 表（资源 ID、学生 ID、课程大纲、生成时间、版本）
- [x] 创建 course_chapters 表（课程 ID、章节序号、标题、内容、学习时长预估）
- [x] 创建 student_course_progress 表（学生课程学习进度追踪）

### 后端 API - 资料管理
- [x] 实现 `material.create` - 上传学习资料（纯文本/Markdown）
- [x] 实现 `material.list` - 获取所有学习资料列表
- [x] 实现 `material.detail` - 获取资料详情（含关联课程）
- [x] 实现 `material.update` - 编辑资料内容
- [x] 实现 `material.delete` - 删除资料

### 后端 API - 课程生成
- [x] 实现 `course.generateOutline` - 基于资料生成课程大纲（LLM）
- [x] 实现 `course.generateChapter` - 生成单个章节内容（LLM）
- [x] 实现 `course.generateAllChapters` - 批量生成所有章节内容（LLM）
- [x] 实现 `course.listPublished` - 获取学生可用的课程列表
- [x] 实现 `course.detail` - 获取课程详情（大纲+章节+进度）
- [x] 实现 `course.updateProgress` - 更新学生学习进度
- [x] 实现 `course.myProgress` - 获取学生全部课程进度
- [x] 实现 `course.publish/archive/deleteCourse` - 课程生命周期管理

### AI 课程生成引擎
- [x] 实现 courseGenerator.ts（generateCourseOutline + generateChapterContent）
- [x] 使用 JSON Schema 结构化输出确保大纲格式一致

### 前端 - 管理员界面
- [x] 创建「资料与课程」标签页（资料列表、上传、编辑、删除）
- [x] 创建资料编辑器（Markdown 编辑器）
- [x] 创建课程生成预览界面（展示生成的大纲和章节）
- [x] 添加资料管理菜单到管理员后台

### 前端 - 学生界面
- [x] 创建 Courses.tsx 课程学习页面（课程列表、课程详情）
- [x] 创建课程阅读器（展示章节内容、进度追踪、Markdown 渲染）
- [x] 添加「学习课程」入口到主导航 Navbar

### 测试和优化
- [x] 编写资料管理 API 的 vitest 测试（6 个测试）
- [x] 编写课程生成 API 的 vitest 测试（14 个测试）
- [x] 全部 79 个测试通过

## 管理员停用学员 AI 聊天功能

- [x] 数据库：users 表添加 isChatDisabled 字段
- [x] 后端：管理员 API 停用/启用学员聊天权限
- [x] 后端：聊天接口拦截被停用学员的请求（返回 403 错误）
- [x] 前端：管理员界面添加停用/启用按钮（两个学生列表都已添加）
- [x] 前端：学生端被停用时显示友好提示（输入框替换为警告横幅）
- [x] 编写 vitest 测试（83 个测试全部通过）

- [x] 修复：管理员禁用学员AI对话后缺少解除禁用按钮（class.students 未返回 isChatDisabled 字段）

## 课程学习模块优化：分页学习+小熊出题闯关

### 数据库变更
- [x] 创建 chapter_pages 表（章节分页内容，每章约15页）
- [x] 创建 page_questions 表（每页的选择题/判断题）
- [x] 创建 student_answers 表（学生答题记录）
- [x] 修改 student_course_progress 表（增加页级进度追踪）

### 后端 - 课程生成引擎改造
- [x] 改造 generateChapterContent：生成约15页分页内容（每页少量知识点）
- [x] 新增 generatePageQuestions：为每页生成选择题和判断题
- [x] 题目格式：选择题（4选1）+ 判断题（对/错）

### 后端 - 答题和进度控制 API
- [x] 实现 course.chapterPages：获取章节所有页面（含题目和答题记录）
- [x] 实现 course.submitAnswer：提交答题结果（记录尝试次数）
- [x] 实现 course.generatePages：为章节生成分页内容
- [x] 实现 course.generateQuestions：为页面生成题目
- [x] 实现进度锁定逻辑：全部答对才能进入下一章节

### 前端 - 分页学习+小熊出题界面
- [x] 重构课程学习页面为分页模式（知识卡片+小熊出题）
- [x] 实现知识内容展示页（少量精华内容，Markdown 渲染）
- [x] 实现小熊出题检测页（选择题+判断题交互）
- [x] 实现答对/答错反馈动画（小熊表情变化+鼓励话语）
- [x] 实现章节锁定/解锁逻辑（前一章通关才解锁下一章）

### 测试
- [x] 编写分页学习和答题功能的 vitest 测试（91 个测试全部通过）

## Bug Fixes (2)

- [x] Bug: 前端课程页面无法显示管理后台已生成的课程（根因：chapter_pages 未生成，添加懒加载自动生成 + 管理员后台按钮，92 个测试全部通过）

## 试卷拍照分析 + 个性化学习路径规划

### 数据库设计
- [x] 创建 exam_analyses 表（试卷图片URL、成绩、AI分析结果、学习路径）
- [x] 创建 learning_path_nodes 表（路径节点：知识点、优先级、状态）

### 后端 API
- [x] 实现试卷图片上传（S3存储）
- [x] 实现 AI 试卷分析（LLM 视觉识别试卷内容+错题分析）
- [x] 实现学习路径生成（基于薄弱点生成个性化路径）
- [x] 实现分析结果查询 API
- [x] 实现历史分析记录列表 API

### 前端 - 试卷上传界面
- [x] 拍照/上传试卷图片界面（支持多张）
- [x] 输入考试成绩和科目信息
- [x] 上传进度和分析等待动画

### 前端 - 分析结果可视化
- [x] 成绩概览卡片（分数、等级、整体评价）
- [x] 知识点掌握雷达图（各维度能力分析，Recharts）
- [x] 错题分析列表（错误原因、正确解法）
- [x] 优势与薄弱点诊断报告

### 前端 - 学习路径可视化
- [x] 学习路径时间轴/路线图（阶段化展示，可展开折叠）
- [x] 每个节点的知识点详情和学习建议
- [x] 路径进度追踪（勾选完成状态）

### 测试
- [x] 编写试卷分析和学习路径功能的 vitest 测试（101 个测试全部通过）

## UI 优化：导航栏 + 首页视觉

- [x] 优化导航栏：解决拥挤问题，改善布局和交互（5 个核心项 + “更多”下拉菜单）
- [x] 优化首页：文字色彩搭配调整（增强对比度 + 白色渐变遮罩）
- [x] 优化首页：图片放置和布局优化（圆角卡片式 + 柔和阴影）

## 试卷诊断分享功能（微信转发）

### 后端
- [x] 数据库：exam_analyses 表添加 shareToken 字段
- [x] 实现 exam.generateShareLink API（生成唯一分享链接）
- [x] 实现 exam.shareDetail 公开访问路由（无需登录即可查看诊断报告）

### 前端
- [x] 诊断结果页添加"分享给家长"按钮（含复制链接 + 微信分享提示弹窗）
- [x] 创建公开分享报告页面 ExamShareReport（适配微信内置浏览器，移动端优先）
- [x] 分享页面设置微信 OG 标签（标题、描述、缩略图）
- [x] 复制链接功能 + 微信分享提示

### 测试
- [x] 编写分享功能的 vitest 测试（108 个测试全部通过）

## Bug Fixes (3)

- [x] Bug: agentpaly.com 在微信内置浏览器中打开时 JavaScript 运行时错误（根因：structuredClone/Object.hasOwn 不兼容，添加 core-js polyfill + 调整构建目标为 chrome80）
## Bug Fixes (4)

- [x] Bug: 微信浏览器兼容性问题持续存在（根因：已部署版本的构建产物包含 153 个未转换的 nullish coalescing ?? 实例。修复：确认 esbuild supported 标志生效使新构建产物完全干净；添加 index.html 内联 polyfill（globalThis/Object.hasOwn/Array.at/String.replaceAll/structuredClone 等）；增强 ErrorBoundary 显示中文错误信息和 UA 信息；main.tsx 添加 try-catch 防御初始化失败。108 个测试全部通过）

## AI 对话界面 Markdown 和数学公式显示优化

- [x] 添加 KaTeX 数学公式渲染支持（行内公式 $...$ 和块级公式 $$...$$）
- [x] 优化 Markdown 内容显示样式（代码块、表格、列表等）
- [x] 确保对话气泡中的 Markdown 排版美观
- [x] 编写测试并保存 checkpoint（108 个测试全部通过）

## 第一部分：管理员 AI 服务配置面板

- [x] 深入分析 OpenMAIC 项目架构和核心代码
- [x] 制定集成方案并确认
- [x] 数据库设计：ai_provider_configs 表（分类存储 LLM/TTS/Image/Video 等 API Key）
- [x] 后端 API：管理员 AI 服务配置 CRUD（增删改查、测试连接）
- [x] 前端：管理员 AI 服务配置页面（分类标签页、表单、测试按钮）
- [x] 编写测试并保存 checkpoint（126 个测试全部通过）

## 第二部分：多智能体交互式课堂（替代原有课程模块）

- [x] 数据库设计：classrooms 表、classroom_scenes 表、classroom_messages 表、student_classroom_progress 表
- [x] 后端 API：课堂生成引擎（2阶段管道：大纲生成 → 场景内容生成）
- [x] 后端 API：多智能体对话系统（小熊老师 + AI 学生讨论）
- [x] 后端 API：测验评分和进度追踪
- [x] 前端：课堂列表页面（创建课堂、查看列表、删除）
- [x] 前端：课堂播放页面（幻灯片渲染器、测验交互、讨论面板）
- [x] 前端：小熊教师角色集成（根据用户小熊生成教师人设）
- [x] 前端：多智能体讨论面板（教师+学生实时讨论）
- [x] 编写测试并保存 checkpoint（136 个测试全部通过）

## AI 服务配置扩展 + 对话 LLM 切换

- [x] 扩展预设：豆包（字节跳动）图片生成 API 预设（Seedream）
- [x] 扩展预设：豆包（字节跳动）视频生成 API 预设（Seedance）
- [x] 扩展预设：豆包（字节跳动）TTS 语音合成预设
- [x] 扩展预设：通义千问 CosyVoice TTS 语音合成预设
- [x] 扩展预设：通义万相图片/视频生成预设
- [x] 管理员开关：小熊对话使用内置 LLM 还是自定义 API Key（如 Kimi）
- [x] 后端：对话路由根据开关选择 LLM 来源（内置 invokeLLM vs 自定义 OpenAI 兼容 API）
- [x] 前端：管理员 AI 服务配置页面添加"用于小熊对话"开关
- [x] 编写测试并保存 checkpoint（126 个测试全部通过）

## API Key 用量监控

- [x] 数据库设计：api_usage_logs 表（记录每次 API 调用的提供商、模型、token 数、费用估算）
- [x] 后端 API：用量追踪工具模块 trackUsage（含 30+ 模型定价表）
- [x] 后端 API：用量统计查询（汇总、按服务商、按日期、最近记录）
- [x] 后端 API：费用估算计算（基于各模型的定价）
- [x] 埋点：在 chat.ts、courseGenerator、examAnalyzer、knowledgeExtractor 中添加用量追踪
- [x] 前端：管理后台用量监控面板（汇总卡片、趋势图、服务商统计、最近记录）
- [x] 前端：用量趋势图（今天/近7天/近30天/全部 时间筛选）
- [x] 编写测试并保存 checkpoint（126 个测试全部通过）

## 用户删除对话功能

- [x] 后端：添加删除对话 API（仅允许删除自己的对话，级联删除消息）
- [x] 前端：对话列表添加删除按钮和确认弹窗
- [x] 编写测试并保存 checkpoint（126 个测试全部通过）

## 熊熊广场社交系统

### 数据库设计
- [x] 新增 followers 表（单向关注/粉丝关系）
- [x] 新增 friendships 表（好友关系，待审核/已接受）
- [x] 新增 direct_messages 表（一对一私信，含未读状态）
- [x] 新增 user_profiles 表（emoji头像、个人简介、粉丝数/关注数/好友数缓存）

### 后端 API - 粉丝与好友
- [x] 实现关注/取消关注 API
- [x] 实现好友请求发送 API
- [x] 实现好友请求接受/拒绝 API
- [x] 实现好友列表/粉丝列表/关注列表查询 API
- [x] 实现用户资料更新 API（emoji头像、昵称、简介）
- [x] 实现用户名片查询 API（含关系状态）

### 后端 API - 私信系统
- [x] 实现发送私信 API
- [x] 实现私信历史查询 API
- [x] 实现未读消息计数 API
- [x] 实现标记已读 API
- [x] 实现会话列表 API（最近聊天的好友列表）

### 后端 API - 排行榜
- [x] 实现经验值排行榜 API
- [x] 实现人气排行榜 API（粉丝数排序）

### 前端 - 组件
- [x] UserCard 用户名片弹窗（头像、昵称、小熊信息、粉丝/关注/好友数、操作按钮）
- [x] Emoji 选择器组件（预设列表+自定义输入）
- [x] 个人资料编辑弹窗
- [x] 浮窗式聊天窗口（右下角多窗口并行，最多3个）
- [x] 好友列表横向滚动条

### 前端 - 页面重构
- [x] 重构 Square.tsx（左侧用户列表+右侧排行榜）
- [x] 排行榜 Tab 切换（经验值榜+人气榜）
- [x] 未读消息通知（广场页面红点提示）
- [x] 好友请求通知（待审核列表可展开）

### 测试
- [x] 编写社交系统 vitest 测试（154 个测试全部通过）

## Bug 修复 & 优化

- [x] 修复广场页面点击头像无反应的 bug（根因：事件冒泡导致即时关闭，改用 Dialog 模式）
- [x] 优化社交交互（类似抖音的加好友、发私信流程）
- [x] UserCard 改为 Dialog 弹窗模式，显示关注/加好友/发私信按钮
- [x] 154 个测试全部通过

## 语音转文字功能

- [x] 后端：创建语音转文字 tRPC API（音频上传 → S3 → Whisper 转写）
- [x] 前端：创建 VoiceRecorder 录音组件（麦克风按钮、录音动画、计时器、取消功能）
- [x] 前端：集成录音组件到对话页面输入框左侧
- [x] 前端：识别结果自动填入输入框
- [x] 编写 vitest 测试（160 个测试全部通过）

## 小熊语音回复（TTS 文字转语音）

- [x] 后端：创建 tts.ts 核心函数（调用 Forge TTS API）
- [x] 后端：在 voiceRouter 中添加 TTS 端点（文字→语音→S3→返回 URL）
- [x] 前端：创建 TTSButton 播放按钮组件（播放/暂停/加载/错误状态）
- [x] 前端：集成 TTSButton 到 Chat.tsx 小熊回复消息下方
- [x] 编写 vitest 测试（167 个测试全部通过）

## Bug Fixes (5)

- [x] Bug: TTS 服务请求失败（根因：Forge API 不支持 v1/audio/speech 端点。修复：改为使用管理员配置的外部 TTS 提供商（OpenAI/豆包/通义千问/MiniMax），从数据库查询默认 TTS 配置并调用对应的 API 端点。167 个测试全部通过）

## Bug Fixes (6)

- [x] Bug: TTS 播放功能仍然不工作（根因：DashScope CosyVoice 不支持简单 HTTP REST API，需要 WebSocket/SDK。修复：改用浏览器原生 Web Speech API，零配置即用）
- [x] UI: TTS 播放按钮太大，需要缩小（改为 24x24px 圆形图标按钮，仅显示图标无文字）

## MiniMax TTS 集成

- [x] 研究 MiniMax TTS API 接口规范
- [x] 后端：实现 MiniMax TTS 调用逻辑（tts.ts）
- [x] 后端：更新 voiceRouter 使用 MiniMax TTS（回退浏览器原生 TTS）
- [x] 后端：保存 MiniMax API Key 到环境变量
- [x] 前端：TTSButton 改回调用后端 API（MiniMax TTS）
- [x] 前端：管理后台添加 TTS 开关配置（启用/禁用 MiniMax TTS）
- [x] 编写测试并保存 checkpoint

## Apple AI 风格炫彩光环效果（TTS 播放时）

- [x] 创建 AudioVisualizer 组件（Canvas + Web Audio API 实时频率分析）
- [x] 实现炫彩渐变光环动画（彩色渐变 + 模糊光晕 + 随音频跳动）
- [x] 集成到 Chat.tsx 小熊头像周围（TTS 播放时亮起，停止时淡出）

## Apple AI 风格炫彩光环效果（TTS 播放时）

- [x] 创建 ChatGlowRing 组件（Canvas requestAnimationFrame + conic-gradient 实现旋转彩色光环）
- [x] 实现炫彩渐变光环动画（彩色渐变 + 模糊光晕 + 淡入淡出动画）
- [x] 集成到 Chat.tsx 聊天主区域边框（TTS 播放时亮起，停止时淡出）
- [x] TTSButton 添加 onPlayingChange 回调，将播放状态传递给父组件
- [x] 测试修复：172 个测试全部通过

## Bug Fixes (7)

- [x] Bug: 聊天页面直接出错崩溃（根因：Vite HMR 缓存未正确加载 ChatGlowRing 组件。修复：清除 node_modules/.vite 缓存并重启服务器）

## Bug Fixes (8)

- [x] Bug: MiniMax TTS API error — 根因：代码使用 api.minimax.io（国际版端点）但 API Key 是中国版。修复：改为 api.minimax.chat（中国版端点），添加详细日志
- [x] Bug: `<think>` 标签未识别 — 根因：通义千问 qwen-plus 模型返回 `<think>` 推理标签。修复：三层过滤（1. 服务端流式输出过滤 think 块，2. ChatMarkdown 组件渲染前过滤，3. TTSButton/tts.ts 语音合成前过滤）。172 个测试全部通过

## 用户角色分级系统与每日使用限制

- [x] 数据库：扩展用户角色枚举（junior/intermediate/senior/admin）
- [x] 数据库：创建角色配置表 role_quotas（每个角色的每日课程生成、试卷诊断、聊天、课堂限制）
- [x] 数据库：创建每日使用记录表 daily_usage_records（UPSERT 记录用户每天的功能使用次数）
- [x] 后端：实现角色管理 API（updateUserRole、batchUpdateUserRole、getRoleQuotas、updateRoleQuota）
- [x] 后端：实现每日使用次数检查 checkDailyQuota（支持 -1 无限制、0 禁用、正数限额）
- [x] 后端：课堂模块 classroom.create 接入使用次数限制
- [x] 后端：诊断模块 exam.create 接入使用次数限制
- [x] 前端：管理员界面 - 用户管理优化（显示角色标签、支持单个/批量修改角色）
- [x] 前端：管理员界面 - 新增「角色配额」Tab（设置每个角色的各功能限额）
- [x] 前端：用户端 usageRouter.myQuota 查询剩余使用次数
- [x] 后端：达到限额时返回友好错误信息（含已用/限额/剩余次数）
- [x] 编写 35 个角色配额测试，全部 219 个测试通过

## 课堂和诊断页面剩余次数提示

- [x] 创建通用的 QuotaIndicator 组件（支持 card 和 compact 两种模式，自动隐藏无限制用户）
- [x] 课堂页面集成 QuotaIndicator（列表顶部 card 模式 + 创建弹窗 compact 模式）
- [x] 诊断页面集成 QuotaIndicator（列表顶部 card 模式 + 上传页 compact 模式）
- [x] 全部 219 个测试通过，保存 checkpoint

## 右上角Apple风格悬停菜单 + 好友系统 + 博客 + 小熊状态

### 右上角悬停菜单
- [x] 创建 UserHoverPanel 组件（Apple 风格悬停下拉面板，四个区块）
- [x] 菜单项：好友列表（在线状态）、个人资料（displayId）、博客记录（最新文章）、小熊状态（心情/饱食度）
- [x] 集成到 Navbar 替换现有用户区域

### 好友系统优化
- [x] 数据库：用户表添加 displayId 字段（BEAR-xxxxx 格式唯一展示码）
- [x] 数据库：用户表添加 lastActiveAt 字段（在线状态追踪）
- [x] 后端：通过 displayId 搜索用户并发送好友请求（sendRequestByDisplayId）
- [x] 后端：好友在线状态查询（getFriendsWithStatus，5分钟内活跃=在线）
- [x] 后端：心跳接口（heartbeat，更新 lastActiveAt）
- [x] 前端：好友列表页面 /friends（在线/离线分组、搜索、点击聊天）
- [x] 前端：通过 ID 加好友弹窗（输入 BEAR-ID 搜索添加）

### 博客记录模块（新）
- [x] 数据库：创建 blog_posts 表（标题、内容、分类、封面、发布状态）
- [x] 数据库：创建 blog_likes 表（点赞记录）
- [x] 后端：博客 CRUD API（create/list/detail/delete/toggleLike/myPosts）
- [x] 前端：博客列表页 /blog（信息流、分类筛选、点赞）
- [x] 前端：博客编辑器 /blog/new（标题、分类、Markdown 内容编辑）
- [x] 前端：博客详情页 /blog/:id（内容渲染、点赞、返回）

### 小熊状态电子宠物页面（新）
- [x] 数据库：创建 bear_moods 表（心情/饱食度/精力/快乐/清洁度/互动时间）
- [x] 后端：小熊状态 API（getStatus/feed/play/sleep/clean + 时间衰减机制）
- [x] 前端：小熊状态页面 /bear-status（互动按钮、状态面板、表情图鉴、动画效果）
- [x] 复用现有 5 种情绪图片（开心/思考/疲劳/升级/学习）映射到 8 种心情状态

### 测试与交付
- [x] 全部 219 个测试通过，保存 checkpoint

## Bug修复：个人资料页面 + 熊熊广场新入口

- [x] 修复个人资料页面无法正常显示的问题（创建 Profile.tsx 页面 + 注册 /profile 路由）
- [x] 在熊熊广场添加好友列表入口（三宫格卡片式入口）
- [x] 在熊熊广场添加博客记录入口
- [x] 在熊熊广场添加小熊状态入口
- [x] 熊熊广场“我的名片”链接到 /profile 页面
- [x] 更新广场指南提示文案
- [x] 全部 219 个测试通过

## Bug修复：好友聊天跳转到小熊对话

- [x] 分析好友列表聊天按钮当前跳转逻辑
- [x] 创建用户间私信聊天页面（独立于小熊对话）
- [x] 修复好友列表聊天入口，跳转到私信聊天页面
- [x] 编写测试并保存 checkpoint

## 优化聊天窗口 + 丰富小熊形象

- [x] 分析当前聊天窗口和图鉴代码结构
- [x] 生成新的小熊形象图片素材（蜜蜜、小红、阳阳、探探、月月）
- [x] 优化聊天窗口UI（浮窗式设计、炫彩光效、气泡美化）
- [x] 丰富小熊形象数据（新增5种新角色+稀有度系统）
- [x] 更新小熊图鉴页面展示新形象（含稀有度筛选、详情弹窗、技能展示）
- [x] 编写测试并保存 checkpoint

## 稀有度解锁机制 + 小熊多形态 + 状态同步

- [x] 分析当前代码结构，确定改动范围
- [x] 为8种小熊生成多种形态图片（40张，每种5个状态）
- [x] 实现稀有度解锁机制（后端校验段位/经验值 + 前端锁定展示）
- [x] 更新领养页面显示解锁条件和锁定状态
- [x] 丰富小熊状态数据结构（bearAssets增加多形态映射）
- [x] 同步小熊形态到首页（8只小熊头像 + 用户小熊显示当前情绪形态）
- [x] 同步小熊形态到聊天页面（AI对话时显示对应情绪形态，流式时显示思考状态）
- [x] 同步小熊形态到熊熊广场（UserCard显示小熊当前情绪形态）
- [x] 同步小熊形态到个人资料页（带情绪指示器+稀有度徽章）
- [x] 编写测试并保存 checkpoint

## 已有小熊用户：领养页改为兑换页

- [x] 分析当前领养页面跳转逻辑（已有小熊→聊天）
- [x] 创建兑换页面（已有小熊用户可查看并兑换新小熊）
- [x] 后端实现兑换逻辑（保留段位经验值，替换类型和名字）
- [x] 修改领养页面入口逻辑（已有小熊→兑换页）
- [x] 编写测试并保存 checkpoint

## 每日签到 + 照顾小熊经验值 + 对话经验值调整

- [x] 分析当前经验值获取逻辑和数据库结构
- [x] 创建每日签到表和每日任务记录表
- [x] 实现每日签到后端API（含连续签到奖励）
- [x] 实现照顾小熊获取经验值（喂食/洗澡/玩耆/清洁，每类每日3次）
- [x] 看板页面新增每日任务面板展示
- [x] 降低对话经验值（基础从5降到2）并添加每日30上限防刷
- [x] 编写测试并保存 checkpoint

## Bug修复：小熊状态页面只显示可可形象

- [x] 分析BearStatus页面当前图片映射逻辑
- [x] 修复为根据用户小熊类型显示对应状态形象
- [x] 编写测试并保存 checkpoint

## Bug修复：聊天页面两个错误

- [x] 分析API Mutation返回HTML而非JSON的原因（sandbox休眠时502代理错误，非代码问题）
- [x] 修复think标签在浏览器中未被正确处理（后端改进流式过滤+前端双重清理）
- [x] 编写测试并保存 checkpoint

## 全面修复小熊图片显示 + 重新生成主页群组图

- [x] 梳理所有页面小熊图片使用情况，定位问题点（16个文件需要修复）
- [x] 重新生成主页群组图（含全部8只小熊）
- [x] 生成各角色缺失的图片素材
- [x] 修复首页小熊图片显示（排版整齐，8只小熊群组图+头像展示）
- [x] 修复其他页面小熊图片显示问题（ExamAnalysis/ExamShareReport/ClassroomView等页面全部改为动态显示用户小熊类型）
- [x] 编写测试并保存 checkpoint（330个测试全部通过，0个TypeScript错误）

## 聊天界面UI优化：微信风格重设计

- [x] 分析当前聊天页面代码结构和UI问题
- [x] 重新设计消息气泡样式（微信风格：左右分布、圆角气泡、尖角指示器）
- [x] 优化头像显示（方形圆角头像、固定位置、大小统一 40x40px）
- [x] 优化消息区域布局（清晰的左右对齐、合理间距、时间戳分组每5分钟）
- [x] 优化输入栏设计（底部固定、微信风格输入框+绿色发送按钮）
- [x] 保留TTS播放和炫彩光效功能
- [x] 编写测试并保存 checkpoint（330个测试全部通过，0个TS错误）

## 聊天界面优化 Round 2：自动标题 + 恢复暖色调

- [x] 实现对话自动标题生成（根据用户第一条消息用LLM生成简短标题）
- [x] 恢复暖色调风格（棕色/森林系配色，保留左侧栏+右侧消息区布局）
- [x] 左侧上方显示小熊信息（头像+名字+段位+等级+XP进度条），下方显示对话列表
- [x] 消息气泡恢复温暖配色（棕色系用户气泡+白色小熊气泡）
- [x] 编写测试并保存 checkpoint（336个测试全部通过，0个TS错误）

## 家长端 + 任务管理系统

- [x] 数据库：创建任务表（parent_tasks）和家长-孩子绑定表（parent_child_bindings）
- [x] 后端：任务CRUD接口（创建/读取/更新/删除任务）
- [x] 后端：拍照上传 → AI识别生成任务初稿（LLM视觉识别）
- [x] 后端：任务状态管理（pending/in_progress/completed/overdue）
- [x] 家长端UI：任务管理面板（任务列表、创建、编辑、统计卡片）
- [x] 家长端UI：拍照上传功能 + AI生成任务预览
- [x] 学生端UI：任务看板（显示家长发来的任务，分类展示）
- [x] 学生端UI：任务对话模式（与小熊对话完成任务）
- [x] 学生端UI：任务完成后获得XP奖励
- [x] 主页：增加家长入口按钮
- [x] 导航：增加家长端路由（/parent-portal, /tasks）
- [x] 编写测试并保存checkpoint（355个测试全部通过，0个TS错误）

## 任务看板集成到Dashboard + 登录任务提醒

- [x] 将任务看板集成到Dashboard页面（作为“任务看板”Tab，带待完成数量徽章）
- [x] 学生登录后检测待完成任务，弹出任务提醒通知（右下角弹窗）
- [x] 点击提醒跳转到任务看板区域（自动切换到tasks Tab）
- [x] 编写测试并保存checkpoint（355个测试全部通过，0个TS错误）

## 课堂语音播放功能

- [x] 分析ClassroomView代码结构和现有TTS配置
- [x] 实现课堂内容TTS语音播放（播放/暂停按钮 + 加载状态 + 音频缓存）
- [x] 语音与课程内容同步（语音结束自动切换下一段 + 预加载下一段音频）
- [x] 编写测试并保存checkpoint（355个测试全部通过，0个TS错误）
