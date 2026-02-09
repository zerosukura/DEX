# CPMM DEX (Solana + Anchor)

A small constant-product AMM on Solana using Anchor, with a TypeScript client SDK and a basic React UI.

## Directory Structure

```
.
├── Anchor.toml
├── programs/cpmm_dex        # Anchor program (Rust)
├── idl/cpmm_dex.json        # IDL
├── tests/                   # Anchor tests (TS)
├── client/ts                # TS SDK
├── app/                     # React front-end (Vite)
├── scripts/                 # Deployment + setup scripts
```

## Prerequisites

- Solana CLI
- Anchor
- Node.js 18+

## Build

```bash
anchor build
```

## Test

```bash
anchor test
```

## Deploy to Devnet

```bash
./scripts/deploy.sh
```

## Setup Pool + Mints

This script creates two SPL token mints, funds user ATAs, and initializes a pool:

```bash
yarn install

yarn setup:pool
```

## React App

```bash
cd app
npm install
npm run dev
```

Open http://localhost:5173 and connect Phantom. Use the addresses output from `setup:pool`.

## Client SDK

```bash
cd client/ts
npm install
npm run build
```

Use the exported helpers in `client/ts/src/index.ts` to integrate with the program.

## Notes

- The program enforces a configurable fee (in basis points) capped at 10%.
- Pool authority is a PDA derived from `"authority" + pool_pubkey`.
