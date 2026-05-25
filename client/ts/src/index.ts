import * as anchor from '@coral-xyz/anchor';
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import idl from '../../../idl/cpmm_dex.json';

// 当前 demo 绑定的程序 ID，保持和链上部署实例一致。
export const CPMM_PROGRAM_ID = new PublicKey(
  'Cpmmdex11111111111111111111111111111111111'
);

export type CpmmDex = typeof idl;

// 创建 Program 实例的统一入口，方便业务代码复用。
export function getProgram(provider: anchor.AnchorProvider) {
  return new anchor.Program(idl as anchor.Idl, CPMM_PROGRAM_ID, provider);
}

// 计算池子权限 PDA，和链上账户约束保持一致。
export async function getPoolAuthority(pool: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('authority'), pool.toBuffer()],
    CPMM_PROGRAM_ID
  );
}

// 初始化池子：创建池子、金库和 LP mint 的关联账户。
export async function initializePool(
  provider: anchor.AnchorProvider,
  params: {
    pool: PublicKey;
    mintA: PublicKey;
    mintB: PublicKey;
    vaultA: PublicKey;
    vaultB: PublicKey;
    lpMint: PublicKey;
    feeBps: number;
  }
) {
  const program = getProgram(provider);
  const [poolAuthority] = await getPoolAuthority(params.pool);

  return program.methods
    .initializePool(params.feeBps)
    .accounts({
      pool: params.pool,
      poolAuthority,
      mintA: params.mintA,
      mintB: params.mintB,
      vaultA: params.vaultA,
      vaultB: params.vaultB,
      lpMint: params.lpMint,
      payer: provider.wallet.publicKey,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
      rent: anchor.web3.SYSVAR_RENT_PUBKEY
    })
    .rpc();
}

// 添加流动性：向池子注入双方代币，并领取 LP。
export async function addLiquidity(
  provider: anchor.AnchorProvider,
  params: {
    pool: PublicKey;
    vaultA: PublicKey;
    vaultB: PublicKey;
    userAtaA: PublicKey;
    userAtaB: PublicKey;
    lpMint: PublicKey;
    userLpAta: PublicKey;
    amountA: anchor.BN;
    amountB: anchor.BN;
  }
) {
  const program = getProgram(provider);
  const [poolAuthority] = await getPoolAuthority(params.pool);

  return program.methods
    .addLiquidity(params.amountA, params.amountB)
    .accounts({
      pool: params.pool,
      poolAuthority,
      vaultA: params.vaultA,
      vaultB: params.vaultB,
      userAtaA: params.userAtaA,
      userAtaB: params.userAtaB,
      lpMint: params.lpMint,
      userLpAta: params.userLpAta,
      user: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID
    })
    .rpc();
}

// 移除流动性：按 LP 数量赎回池子资产。
export async function removeLiquidity(
  provider: anchor.AnchorProvider,
  params: {
    pool: PublicKey;
    vaultA: PublicKey;
    vaultB: PublicKey;
    lpMint: PublicKey;
    userLpAta: PublicKey;
    userAtaA: PublicKey;
    userAtaB: PublicKey;
    lpAmount: anchor.BN;
  }
) {
  const program = getProgram(provider);
  const [poolAuthority] = await getPoolAuthority(params.pool);

  return program.methods
    .removeLiquidity(params.lpAmount)
    .accounts({
      pool: params.pool,
      poolAuthority,
      vaultA: params.vaultA,
      vaultB: params.vaultB,
      lpMint: params.lpMint,
      userLpAta: params.userLpAta,
      userAtaA: params.userAtaA,
      userAtaB: params.userAtaB,
      user: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID
    })
    .rpc();
}

// 执行 swap：支持按方向选择从 A->B 或 B->A 交换。
export async function swap(
  provider: anchor.AnchorProvider,
  params: {
    pool: PublicKey;
    vaultA: PublicKey;
    vaultB: PublicKey;
    userAtaA: PublicKey;
    userAtaB: PublicKey;
    amountIn: anchor.BN;
    minimumOut: anchor.BN;
    aToB: boolean;
  }
) {
  const program = getProgram(provider);
  const [poolAuthority] = await getPoolAuthority(params.pool);

  return program.methods
    .swap(params.amountIn, params.minimumOut, params.aToB)
    .accounts({
      pool: params.pool,
      poolAuthority,
      vaultA: params.vaultA,
      vaultB: params.vaultB,
      userAtaA: params.userAtaA,
      userAtaB: params.userAtaB,
      user: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID
    })
    .rpc();
}
