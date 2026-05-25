import * as anchor from '@coral-xyz/anchor';
import { Keypair, PublicKey } from '@solana/web3.js';
import {
  createMint,
  getAssociatedTokenAddress,
  getOrCreateAssociatedTokenAccount,
  mintTo
} from '@solana/spl-token';
import idl from '../idl/cpmm_dex.json';

// 当前演示脚本使用的程序 ID，和链上部署实例保持一致。
const PROGRAM_ID = new PublicKey(
  'Cpmmdex11111111111111111111111111111111111'
);

// 这个脚本用于快速生成一个可供前端演示的演示池子，
// 主要服务于本地调试和面试时展示。
async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = new anchor.Program(idl as anchor.Idl, PROGRAM_ID, provider);

  // 创建两个可交易的测试代币。
  const mintA = await createMint(
    provider.connection,
    provider.wallet.payer,
    provider.wallet.publicKey,
    null,
    9
  );
  const mintB = await createMint(
    provider.connection,
    provider.wallet.payer,
    provider.wallet.publicKey,
    null,
    9
  );

  // 为当前用户创建两条代币账户并发放测试余额。
  const userAtaA = await getOrCreateAssociatedTokenAccount(
    provider.connection,
    provider.wallet.payer,
    mintA,
    provider.wallet.publicKey
  );
  const userAtaB = await getOrCreateAssociatedTokenAccount(
    provider.connection,
    provider.wallet.payer,
    mintB,
    provider.wallet.publicKey
  );

  await mintTo(
    provider.connection,
    provider.wallet.payer,
    mintA,
    userAtaA.address,
    provider.wallet.publicKey,
    1_000_000_000_000n
  );
  await mintTo(
    provider.connection,
    provider.wallet.payer,
    mintB,
    userAtaB.address,
    provider.wallet.publicKey,
    1_000_000_000_000n
  );

  // 创建池子相关账户，并由程序初始化。
  const pool = Keypair.generate();
  const vaultA = Keypair.generate();
  const vaultB = Keypair.generate();
  const lpMint = Keypair.generate();

  const [poolAuthority] = PublicKey.findProgramAddressSync(
    [Buffer.from('authority'), pool.publicKey.toBuffer()],
    PROGRAM_ID
  );

  await program.methods
    .initializePool(30)
    .accounts({
      pool: pool.publicKey,
      poolAuthority,
      mintA,
      mintB,
      vaultA: vaultA.publicKey,
      vaultB: vaultB.publicKey,
      lpMint: lpMint.publicKey,
      payer: provider.wallet.publicKey,
      systemProgram: anchor.web3.SystemProgram.programId,
      tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      rent: anchor.web3.SYSVAR_RENT_PUBKEY
    })
    .signers([pool, vaultA, vaultB, lpMint])
    .rpc();

  const userLpAta = await getAssociatedTokenAddress(
    lpMint.publicKey,
    provider.wallet.publicKey
  );

  console.log('演示池子创建成功');
  console.log('Pool:', pool.publicKey.toBase58());
  console.log('Vault A:', vaultA.publicKey.toBase58());
  console.log('Vault B:', vaultB.publicKey.toBase58());
  console.log('LP Mint:', lpMint.publicKey.toBase58());
  console.log('Mint A:', mintA.toBase58());
  console.log('Mint B:', mintB.toBase58());
  console.log('User ATA A:', userAtaA.address.toBase58());
  console.log('User ATA B:', userAtaB.address.toBase58());
  console.log('User LP ATA:', userLpAta.toBase58());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
