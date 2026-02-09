import * as anchor from '@coral-xyz/anchor';
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import idl from '../../../idl/cpmm_dex.json';

export const CPMM_PROGRAM_ID = new PublicKey(
  'Cpmmdex11111111111111111111111111111111111'
);

export type CpmmDex = typeof idl;

export function getProgram(provider: anchor.AnchorProvider) {
  return new anchor.Program(idl as anchor.Idl, CPMM_PROGRAM_ID, provider);
}

export async function getPoolAuthority(pool: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('authority'), pool.toBuffer()],
    CPMM_PROGRAM_ID
  );
}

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
