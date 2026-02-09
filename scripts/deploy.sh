#!/usr/bin/env bash
set -euo pipefail

solana config set --url https://api.devnet.solana.com

anchor build
anchor deploy

echo "Program deployed."
echo "Run 'yarn setup:pool' to create a pool and mints."
