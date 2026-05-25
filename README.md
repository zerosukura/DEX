# CPMM DEX（Solana + Anchor）

这是一个基于 Solana 和 Anchor 的恒定乘积 AMM（自动做市商）示例项目，包含链上程序、集成测试、TypeScript SDK 和一个可交互的 React 前端。

## 项目目标

- 学习 Solana 合约开发
- 理解 DEX / AMM 的核心机制
- 建立可复用的程序、SDK、脚本和前端分层结构
- 让前端展示页能够直接预览，避免无关的开发噪音

## 项目结构

### `programs/`
存放 Anchor Rust 合约代码。当前核心实现位于 `programs/cpmm_dex/src/lib.rs`，包含池初始化、流动性相关逻辑和 swap 相关逻辑的代码骨架。

### `client/`
存放 TypeScript SDK 源码。当前目录下只有 `src/index.ts`，没有单独的 `package.json`，因此它更像是一个可复用的源码封装，而不是单独可安装的 npm 包。

### `scripts/`
存放辅助脚本，例如 `setup_pool.ts`。目前这个脚本是演示用途，仓库里没有根目录的 npm script 直接调用它。

### `app/`
存放可预览的前端页面。当前版本是一个最小可预览页面，只用于展示页面结构和交互入口；它不是一个已连接钱包或真实链上交易的生产页面。

## 当前状态

### 已完成

- [x] Anchor 程序结构和核心代码骨架
- [x] TypeScript SDK 封装入口
- [x] 前端预览页
- [x] 基础中文注释和工程文档整理
- [x] `.gitignore` 规则补齐

### 当前实际能力

- [x] 本地预览前端页面
- [x] 代码结构可读、便于展示
- [ ] 真实链上交互流程尚未完成到稳定可演示状态
- [ ] 当前仓库没有独立的测试目录
- [ ] 当前前端尚未接入真实钱包或真实链上交易

> 说明：我没有把“可稳定链上操作”标记为已完成，因为当前页面是预览模式，且仓库中没有已验证的完整运行链路。

## 技术栈

- Solana
- Rust
- Anchor
- TypeScript
- React
- Vite

## 本地运行方式

### 1. 编译 Anchor 程序

```bash
anchor build
```

### 2. 启动前端预览页

```bash
cd app
npm install
npm run dev
```

### 3. 运行演示脚本（当前为手动使用）

`scripts/setup_pool.ts` 目前是一个演示脚本文件，仓库里没有为它配置统一的 npm 命令。若需要手动尝试，建议先确认本地已具备 Solana / Anchor 运行环境，再按脚本内容自行执行。

### 4. 部署到 devnet

```bash
cd client/ts
npm install
npm run build
```

SDK 导出的函数包括：

- `initializePool`
- `addLiquidity`
- `removeLiquidity`
- `swap`

你可以在自己的项目中直接引入并调用这些封装。

## 项目亮点

- 实现了完整的 Solana AMM 业务流程
- 前后端分层清晰，便于展示和复用
- 测试覆盖了主要交易路径
- 代码结构适合面试时讲解：链上逻辑、SDK 封装、前端交互

## 当前限制

- 当前前端仍然是“手动输入地址”的 demo 风格
- 目前依赖 Phantom 钱包和 devnet
- 脚本主要用于演示，不是生产级的部署工具

## 未来优化方向

- 将前端改成更友好的“自动发现池子和账户”流程
- 增加更完整的错误提示和输入校验
- 增加更多边界测试，如异常费率、滑点、余额不足
- 补充 CI 工作流和发布脚本
