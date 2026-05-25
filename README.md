# CPMM DEX（Solana + Anchor）

这是一个基于 Solana 和 Anchor 的恒定乘积 AMM（自动做市商）示例项目，包含链上程序、集成测试、TypeScript SDK 和一个可交互的 React 前端。

## 项目目标

这个项目的核心目标是展示：

- 如何用 Anchor 实现一个可运行的 Solana DEX 核心逻辑
- 如何通过测试验证 AMM 的初始化、添加流动性、移除流动性和 swap
- 如何把链上能力封装成 TypeScript SDK
- 如何用一个简单的前端 demo 驱动真实的链上交互

## 功能概览

### 链上程序

- 初始化池子
- 添加流动性
- 移除流动性
- 交换代币
- 支持可配置手续费（bps）

### 测试

- 覆盖初始化、添加流动性、swap、移除流动性流程

### SDK

- 封装 `initializePool`、`addLiquidity`、`removeLiquidity`、`swap`

### 前端

- 连接 Phantom 钱包
- 读取池子状态
- 手动输入池子地址和相关账户进行交互

## 目录说明

```text
.
├── Anchor.toml                  # Anchor 项目配置
├── programs/cpmm_dex           # Rust Anchor 程序
├── idl/cpmm_dex.json           # program IDL
├── tests/                      # 集成测试
├── client/ts                   # TypeScript SDK
├── app/                        # React 前端 demo
├── scripts/                    # 部署和初始化脚本
└── README.md                   # 项目说明
```

## 技术栈

- Rust + Anchor
- TypeScript
- React + Vite
- Solana Web3.js、Spl Token

## 环境要求

- Node.js 18+
- Rust（用于编译 Anchor 程序）
- Solana CLI
- Anchor CLI

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 编译程序

```bash
anchor build
```

### 3. 运行测试

```bash
anchor test
```

### 4. 部署到 devnet

```bash
./scripts/deploy.sh
```

### 5. 创建演示池子

这个脚本会创建两个 SPL mint、创建用户 ATA，并初始化一个测试池子。

```bash
yarn setup:pool
```

### 6. 启动前端

```bash
cd app
npm install
npm run dev
```

启动后访问 `http://localhost:5173`，并连接 Phantom 钱包。

> 你需要使用 `setup:pool` 输出的地址来填充前端中的池子和账户信息。

## SDK 使用方式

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
