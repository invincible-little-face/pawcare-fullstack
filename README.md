# 🐾 PawCare 猫咪健康管理助手

一款基于 **React Native + Python** 的全栈个人项目，面向养猫用户提供猫咪档案、健康时间线、头像管理和结合健康数据的 AI 养猫问答。

项目从需求规划、数据建模、REST API、移动端交互到测试与产品文档均独立完成，并在开发过程中使用 AI 编程工具辅助需求拆分、代码草稿、缺陷定位和测试补全。

> 当前状态：可运行 MVP  
> 移动端：Expo + React Native + TypeScript  
> 后端：FastAPI + PostgreSQL + SQLAlchemy  
> AI：DeepSeek Chat Completions API

## 项目截图

| 登录与注册 | 猫咪列表 |
|---|---|
| ![登录与注册](docs/screenshots/01-login.png) | ![猫咪列表](docs/screenshots/02-cat-list.png) |

| 猫咪档案与健康时间线 | AI 对话入口 |
|---|---|
| ![猫咪详情](docs/screenshots/03-cat-detail.png) | ![AI 对话入口](docs/screenshots/04-ai-entry.png) |

| AI 结合健康记录回答 |
|---|
| ![AI 对话](docs/screenshots/05-ai-chat.png) |

## 功能概览

### 账号与权限

- 邮箱注册和登录
- Argon2 密码哈希
- JWT Access Token
- iPhone SecureStore 自动恢复登录
- 猫咪、健康记录和 AI 会话的用户级数据隔离

### 猫咪档案

- 创建、查看、编辑和软删除猫咪
- 名字搜索、分页和排序
- 性别、生日、品种、绝育状态和备注
- 从 iPhone 相册选择与裁剪头像
- 后端图片校验、JPEG 重编码和尺寸压缩

### 健康记录

- 猫咪详情中的健康时间线
- 按日期倒序展示
- 支持看病、疫苗、体重、驱虫、用药和其他记录
- 看病记录包含医院、症状、诊断、治疗、用药和复诊日期
- 疫苗记录包含疫苗名称、针次、批次、医院和下次日期

### AI 养猫问答

- 选择一只猫进行上下文问答
- 没有选择猫咪时进行通用养猫咨询
- 自动注入猫咪档案和最近 8 条健康记录
- 多轮对话和消息持久化
- 会话历史查看与删除
- AI 服务失败时不写入半成品会话
- 医疗安全提示与 Prompt 边界约束

## 系统架构

```mermaid
flowchart LR
    Phone[Expo / iPhone] -->|REST + JWT| API[FastAPI]
    API --> DB[(PostgreSQL)]
    API --> AI[DeepSeek API]
    API --> Media[(本地头像存储)]
    DB --> Migrations[Alembic]
```

### 技术栈

| 层级 | 技术 |
|---|---|
| 移动端 | Expo SDK 58、React Native、TypeScript、Expo Router |
| 状态与安全 | React Context、Expo SecureStore |
| 后端 | Python 3.12、FastAPI、Pydantic |
| 数据库 | PostgreSQL、SQLAlchemy 2 异步 ORM、Alembic |
| 认证 | JWT、Argon2 |
| AI | DeepSeek Chat Completions API |
| 图片处理 | Expo Image Picker、Pillow |
| 工程检查 | Ruff、Mypy、TypeScript、Pytest |

## 数据模型

项目包含 5 张核心业务表：

| 表 | 作用 |
|---|---|
| `users` | 用户账号 |
| `cats` | 猫咪档案与头像地址 |
| `health_records` | 看病、疫苗、体重等健康记录 |
| `ai_conversations` | AI 会话 |
| `ai_messages` | 用户问题与 AI 回答 |

关系：

- 用户一对多猫咪
- 猫咪一对多健康记录
- 用户一对多 AI 会话
- AI 会话一对多消息
- AI 会话可以关联一只猫咪

## API 概览

所有业务接口使用 `/api/v1` 前缀，并通过 Bearer Token 鉴权。

| 模块 | 主要接口 |
|---|---|
| 认证 | `/auth/register`、`/auth/login`、`/auth/me` |
| 猫咪 | `/cats`、`/cats/{catId}`、`/cats/{catId}/avatar` |
| 健康记录 | `/cats/{catId}/health-records`、`/health-records/{recordId}` |
| AI | `/ai/chat`、`/ai/conversations`、`/ai/conversations/{conversationId}` |

共实现 18 个业务 API，FastAPI 启动后可在 `/docs` 查看完整 OpenAPI 文档。

## AI 上下文设计

AI 请求完全由后端发起，DeepSeek API Key 不会进入移动端。

每次对话会组合：

1. 医疗安全与角色边界 System Prompt
2. 当前猫咪基础资料
3. 最近 8 条健康记录
4. 最近 12 条对话消息
5. 用户本次问题

会话创建后不能切换猫咪，避免不同猫咪的上下文混用。健康记录属于敏感信息，AI 仅用于日常护理参考，不进行确定性诊断。

## 项目结构

```text
my-cat/
├── my-cat-api/              # FastAPI 后端
│   ├── migrations/          # Alembic 数据库迁移
│   ├── src/my_cat_api/
│   │   ├── api/             # REST API
│   │   ├── core/            # 配置与安全
│   │   ├── db/              # ORM 与数据库模型
│   │   ├── schemas/         # Pydantic 请求响应模型
│   │   └── services/        # DeepSeek 服务
│   ├── tests/               # 后端接口测试
│   └── PRODUCT.md           # 产品设计与需求文档
├── my-cat-app/              # Expo React Native 前端
│   └── src/
│       ├── app/             # Expo Router 页面
│       ├── components/      # UI 与业务组件
│       ├── lib/             # API 客户端和格式化工具
│       └── providers/       # 登录状态管理
└── docs/screenshots/        # README 项目截图
```

## 本地运行

### 环境要求

- Python 3.12
- uv
- Node.js
- PostgreSQL
- Expo Go（iPhone）

### 1. 启动后端

```powershell
Set-Location "D:\Project\my-cat\my-cat-api"
uv sync
uv run alembic upgrade head
uv run uvicorn my_cat_api.main:app --reload --host 0.0.0.0 --port 8000
```

首次运行需要参考 `.env.example` 创建 `.env`，配置：

- PostgreSQL 连接地址
- JWT 密钥
- DeepSeek API Key
- 本地上传目录
- CORS 来源

`.env` 不应提交到 Git。

### 2. 启动前端

```powershell
Set-Location "D:\Project\my-cat\my-cat-app"
npm install
npx expo start
```

在手机 `.env.local` 中配置电脑的局域网地址：

```dotenv
EXPO_PUBLIC_API_URL=http://你的电脑局域网IP:8000
```

手机与电脑需连接同一个 Wi-Fi。使用 iPhone 相机扫描 Expo 二维码，并在 Expo Go 中打开。

## 验证与质量

- 后端测试：`6 passed`
- Ruff：通过
- Mypy：通过
- 前端 TypeScript 严格检查：通过
- iOS Expo Bundle：通过
- DeepSeek 真实连通测试：通过

测试覆盖注册登录、猫咪 CRUD、用户隔离、健康记录、AI 多轮上下文、AI 服务失败回滚、头像上传和替换。

## 已实现与规划

### 已实现

- [x] 用户认证与数据隔离
- [x] 猫咪档案 CRUD
- [x] 猫咪头像上传
- [x] 健康记录 CRUD 与时间线
- [x] 多轮 AI 上下文问答
- [x] AI 会话历史
- [x] 后端自动测试与类型检查
- [x] 产品与架构文档

### 后续规划

- [ ] 病例、疫苗本和化验单图片上传
- [ ] 图片 OCR / 视觉模型结构化解析
- [ ] AI 识别后由用户确认并生成健康记录
- [ ] 健康概览、体重趋势和到期提醒
- [ ] AI 流式输出
- [ ] 对象存储与生产环境部署
- [ ] 前端自动化和端到端测试

## 产品文档

完整的需求范围、数据模型、API 设计和后续路线图见：

[PRODUCT.md](my-cat-api/PRODUCT.md)

## 开发说明

项目采用 AI 辅助研发流程：

- 使用 AI 工具辅助需求拆解、方案比较、代码草稿和测试补全
- 架构取舍、数据模型、权限边界、接口契约和最终验收由开发者负责
- 通过 OpenAPI、静态检查、类型检查和接口测试审查生成代码

本项目主要用于全栈能力与 AI 应用集成能力的作品展示。
