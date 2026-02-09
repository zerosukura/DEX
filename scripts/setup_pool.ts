import * as anchor from '@coral-xyz/anchor';
import { Keypair, PublicKey } from '@solana/web3.js';
import {
  createMint,
  getAssociatedTokenAddress,
  getOrCreateAssociatedTokenAccount,
  mintTo
} from '@solana/spl-token';
import idl from '../idl/cpmm_dex.json';

const PROGRAM_ID = new PublicKey(
  'Cpmmdex11111111111111111111111111111111111'
);

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = new anchor.Program(idl as anchor.Idl, PROGRAM_ID, provider);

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

  console.log('Pool created');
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
