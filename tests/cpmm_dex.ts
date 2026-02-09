import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Keypair, PublicKey } from '@solana/web3.js';
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount
} from '@solana/spl-token';
import { expect } from 'chai';
import idl from '../idl/cpmm_dex.json';

describe('cpmm_dex', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = new Program(idl as anchor.Idl, new PublicKey('Cpmmdex11111111111111111111111111111111111'), provider);

  it('initializes, adds liquidity, swaps, and removes liquidity', async () => {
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

    const pool = Keypair.generate();
    const vaultA = Keypair.generate();
    const vaultB = Keypair.generate();
    const lpMint = Keypair.generate();

    const [poolAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from('authority'), pool.publicKey.toBuffer()],
      program.programId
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

    const userLpAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      provider.wallet.payer,
      lpMint.publicKey,
      provider.wallet.publicKey
    );

    await program.methods
      .addLiquidity(new anchor.BN(1_000_000_000), new anchor.BN(2_000_000_000))
      .accounts({
        pool: pool.publicKey,
        poolAuthority,
        vaultA: vaultA.publicKey,
        vaultB: vaultB.publicKey,
        userAtaA: userAtaA.address,
        userAtaB: userAtaB.address,
        lpMint: lpMint.publicKey,
        userLpAta: userLpAta.address,
        user: provider.wallet.publicKey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID
      })
      .rpc();

    const vaultAState = await getAccount(provider.connection, vaultA.publicKey);
    const vaultBState = await getAccount(provider.connection, vaultB.publicKey);
    expect(Number(vaultAState.amount)).to.equal(1_000_000_000);
    expect(Number(vaultBState.amount)).to.equal(2_000_000_000);

    await program.methods
      .swap(new anchor.BN(100_000_000), new anchor.BN(1), true)
      .accounts({
        pool: pool.publicKey,
        poolAuthority,
        vaultA: vaultA.publicKey,
        vaultB: vaultB.publicKey,
        userAtaA: userAtaA.address,
        userAtaB: userAtaB.address,
        user: provider.wallet.publicKey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID
      })
      .rpc();

    await program.methods
      .removeLiquidity(new anchor.BN(500_000_000))
      .accounts({
        pool: pool.publicKey,
        poolAuthority,
        vaultA: vaultA.publicKey,
        vaultB: vaultB.publicKey,
        lpMint: lpMint.publicKey,
        userLpAta: userLpAta.address,
        userAtaA: userAtaA.address,
        userAtaB: userAtaB.address,
        user: provider.wallet.publicKey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID
      })
      .rpc();
  });
});
