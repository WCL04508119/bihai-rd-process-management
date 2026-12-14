# 碧海研发全流程管理系统

企业研发全流程记录与追溯平台（妙搭登记名「研发全流程管理系统」），覆盖立项、实验、中试到结题归档的全流程，支持在研项目接续与资料留痕。全栈应用，前端 React、后端 NestJS。本仓库为该应用源码的快照备份，原始应用托管在飞书妙搭上运行。

## 功能范围

- 自建账号体系：账密登录、scrypt 密码哈希、12h 会话、首次登录强制改密、管理员账号管理
- 研发驾驶舱：项目/实验/成果多维度汇总概览
- 项目中心：在研项目导入与接续、新立项登记、项目详情（基线/进度/资料清单/问题/修订/时间线）
- 实验记录（ELN）：新建实验、详情与修订（修订前自动写完整快照）、技术方案与材料档案
- 检测与应用：内部验证、标准资料库、中试、第三方检测、客户试用
- 样品与批次追溯：样品批次与实验/项目的关联追溯
- 年度研发计划：计划制定与跟踪
- 成果归档：结题归档、生产移交、知识资产
- 核心资料库：密级管控与访问审计
- 系统管理：专业模板、字典、编号规则、上线日期、提醒、操作审计、账号与备份

## 快照记录

| 日期 | 说明 |
|---|---|
| 2026-12-14 | 首次快照（导自妙搭最新发布版） |

## 目录结构

```
client/            前端，React 19 + Vite + TypeScript + Tailwind 4 + shadcn/ui + react-query
  src/api/          后端接口封装（axios 统一拦截，X-App-Auth-Token 会话注入）
  src/pages/        页面（驾驶舱、项目、实验、检测、样品、计划、档案、核心资料、知识资产、系统管理）
  src/components/   UI 与业务组件
server/            后端，NestJS 10 + Drizzle ORM
  modules/          业务模块：appauth（自建账号/会话/守卫）、projects、lab、quality、assets、view
  database/        drizzle-orm schema（rd_ 前缀约 30 张表，npm run gen:db-schema 生成）
  common/           飞书 OpenAPI 接入（凭据读环境变量）等公共代码
shared/            前后端共用契约 shared/api.interface.ts（类型、固定取值、标签）
skills/            妙搭平台随附的通用 AI 开发技能（开发规范类，非业务代码）
scripts/           构建、开发、lint 脚本
```

## 本地运行

需要 Node.js ≥ 22、npm ≥ 10。

数据源为妙搭平台应用 PostgreSQL，登录与附件存储依赖 `@lark-apaas/fullstack-nestjs-core` 平台运行时，完整功能需在妙搭环境部署；本地可做类型检查与构建：

```bash
npm install
cp .env.example .env      # 如需调用飞书 OpenAPI，填入应用凭据
npm run type:check        # 前后端类型检查
npm run build:server      # 后端构建
npm run dev:server        # NestJS watch 模式（平台运行时能力受限时部分接口不可用）
```

`npm run dev` / `npm run build` 走的是 `scripts/*.sh`，Windows 下需要 Git Bash 或 WSL。

## 环境变量

| 变量 | 说明 |
|---|---|
| `LARK_APP_ID` | 飞书自建应用 App ID，仅放本地 `.env` |
| `LARK_APP_SECRET` | 飞书自建应用 App Secret，仅放本地 `.env` |
| `LOG_DIR` / `LOG_REQUEST_BODY` / `LOG_RESPONSE_BODY` | 日志目录与请求体记录开关 |

`.env` 已在 `.gitignore` 中排除，仓库里只保留 `.env.example` 占位。

## 已知限制

- 数据库为妙搭平台应用 PostgreSQL，仓库内无独立建库/迁移脚本
- 附件上传走平台 `dataloom.storage`，本地无替代实现
- 认证为应用自建账号（非飞书登录），初始管理员账号在部署时由数据库初始化创建
- 前端 `client/src/api/gen` 为生成代码，建议不要手改
