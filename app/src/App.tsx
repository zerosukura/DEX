import { useCallback, useMemo, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import * as anchor from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAccount } from '@solana/spl-token';
import idl from '../../idl/cpmm_dex.json';

const PROGRAM_ID = new PublicKey(
  'Cpmmdex11111111111111111111111111111111111'
);

const priceFromReserves = (reserveA: bigint, reserveB: bigint) => {
  if (reserveA === 0n) return 0;
  return Number(reserveB) / Number(reserveA);
};

export default function App() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [poolAddress, setPoolAddress] = useState('');
  const [vaultA, setVaultA] = useState('');
  const [vaultB, setVaultB] = useState('');
  const [mintA, setMintA] = useState('');
  const [mintB, setMintB] = useState('');
  const [lpMint, setLpMint] = useState('');
  const [userAtaA, setUserAtaA] = useState('');
  const [userAtaB, setUserAtaB] = useState('');
  const [userLpAta, setUserLpAta] = useState('');
  const [reserveA, setReserveA] = useState<bigint>(0n);
  const [reserveB, setReserveB] = useState<bigint>(0n);
  const [feeBps, setFeeBps] = useState(30);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [lpAmount, setLpAmount] = useState('');
  const [swapAmount, setSwapAmount] = useState('');
  const [minimumOut, setMinimumOut] = useState('0');
  const [aToB, setAToB] = useState(true);
  const [status, setStatus] = useState('');

  const provider = useMemo(() => {
    if (!wallet.publicKey) return null;
    const anchorWallet = {
      publicKey: wallet.publicKey,
      signAllTransactions: wallet.signAllTransactions,
      signTransaction: wallet.signTransaction
    };
    return new anchor.AnchorProvider(connection, anchorWallet, {
      commitment: 'confirmed'
    });
  }, [connection, wallet]);

  const program = useMemo(() => {
    if (!provider) return null;
    return new anchor.Program(idl as anchor.Idl, PROGRAM_ID, provider);
  }, [provider]);

  const refreshPool = useCallback(async () => {
    if (!vaultA || !vaultB) return;
    const vaultAccountA = await getAccount(connection, new PublicKey(vaultA));
    const vaultAccountB = await getAccount(connection, new PublicKey(vaultB));
    setReserveA(vaultAccountA.amount);
    setReserveB(vaultAccountB.amount);
  }, [connection, vaultA, vaultB]);

  const onInitialize = useCallback(async () => {
    if (!program || !wallet.publicKey) return;
    setStatus('Initializing pool...');
    const pool = new PublicKey(poolAddress);
    const [poolAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from('authority'), pool.toBuffer()],
      PROGRAM_ID
    );
    await program.methods
      .initializePool(feeBps)
      .accounts({
        pool,
        poolAuthority,
        mintA: new PublicKey(mintA),
        mintB: new PublicKey(mintB),
        vaultA: new PublicKey(vaultA),
        vaultB: new PublicKey(vaultB),
        lpMint: new PublicKey(lpMint),
        payer: wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY
      })
      .rpc();
    setStatus('Pool initialized.');
  }, [
    program,
    wallet.publicKey,
    poolAddress,
    mintA,
    mintB,
    vaultA,
    vaultB,
    lpMint,
    feeBps
  ]);

  const onAddLiquidity = useCallback(async () => {
    if (!program || !wallet.publicKey) return;
    setStatus('Adding liquidity...');
    await program.methods
      .addLiquidity(new anchor.BN(amountA), new anchor.BN(amountB))
      .accounts({
        pool: new PublicKey(poolAddress),
        poolAuthority: PublicKey.findProgramAddressSync(
          [Buffer.from('authority'), new PublicKey(poolAddress).toBuffer()],
          PROGRAM_ID
        )[0],
        vaultA: new PublicKey(vaultA),
        vaultB: new PublicKey(vaultB),
        userAtaA: new PublicKey(userAtaA),
        userAtaB: new PublicKey(userAtaB),
        lpMint: new PublicKey(lpMint),
        userLpAta: new PublicKey(userLpAta),
        user: wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID
      })
      .rpc();
    setStatus('Liquidity added.');
    await refreshPool();
  }, [
    program,
    wallet.publicKey,
    amountA,
    amountB,
    poolAddress,
    vaultA,
    vaultB,
    userAtaA,
    userAtaB,
    lpMint,
    userLpAta,
    refreshPool
  ]);

  const onRemoveLiquidity = useCallback(async () => {
    if (!program || !wallet.publicKey) return;
    setStatus('Removing liquidity...');
    await program.methods
      .removeLiquidity(new anchor.BN(lpAmount))
      .accounts({
        pool: new PublicKey(poolAddress),
        poolAuthority: PublicKey.findProgramAddressSync(
          [Buffer.from('authority'), new PublicKey(poolAddress).toBuffer()],
          PROGRAM_ID
        )[0],
        vaultA: new PublicKey(vaultA),
        vaultB: new PublicKey(vaultB),
        lpMint: new PublicKey(lpMint),
        userLpAta: new PublicKey(userLpAta),
        userAtaA: new PublicKey(userAtaA),
        userAtaB: new PublicKey(userAtaB),
        user: wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID
      })
      .rpc();
    setStatus('Liquidity removed.');
    await refreshPool();
  }, [
    program,
    wallet.publicKey,
    lpAmount,
    poolAddress,
    vaultA,
    vaultB,
    lpMint,
    userLpAta,
    userAtaA,
    userAtaB,
    refreshPool
  ]);

  const onSwap = useCallback(async () => {
    if (!program || !wallet.publicKey) return;
    setStatus('Swapping...');
    await program.methods
      .swap(new anchor.BN(swapAmount), new anchor.BN(minimumOut), aToB)
      .accounts({
        pool: new PublicKey(poolAddress),
        poolAuthority: PublicKey.findProgramAddressSync(
          [Buffer.from('authority'), new PublicKey(poolAddress).toBuffer()],
          PROGRAM_ID
        )[0],
        vaultA: new PublicKey(vaultA),
        vaultB: new PublicKey(vaultB),
        userAtaA: new PublicKey(userAtaA),
        userAtaB: new PublicKey(userAtaB),
        user: wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID
      })
      .rpc();
    setStatus('Swap complete.');
    await refreshPool();
  }, [
    program,
    wallet.publicKey,
    swapAmount,
    minimumOut,
    aToB,
    poolAddress,
    vaultA,
    vaultB,
    userAtaA,
    userAtaB,
    refreshPool
  ]);

  return (
    <div className="container">
      <header>
        <div>
          <h1>CPMM DEX</h1>
          <p>Constant product AMM on Solana devnet.</p>
        </div>
        <WalletMultiButton />
      </header>

      <section className="panel">
        <h2>Pool Configuration</h2>
        <div className="grid">
          <label>
            Pool Address
            <input value={poolAddress} onChange={(e) => setPoolAddress(e.target.value)} />
          </label>
          <label>
            Vault A
            <input value={vaultA} onChange={(e) => setVaultA(e.target.value)} />
          </label>
          <label>
            Vault B
            <input value={vaultB} onChange={(e) => setVaultB(e.target.value)} />
          </label>
          <label>
            Mint A
            <input value={mintA} onChange={(e) => setMintA(e.target.value)} />
          </label>
          <label>
            Mint B
            <input value={mintB} onChange={(e) => setMintB(e.target.value)} />
          </label>
          <label>
            LP Mint
            <input value={lpMint} onChange={(e) => setLpMint(e.target.value)} />
          </label>
          <label>
            User ATA A
            <input value={userAtaA} onChange={(e) => setUserAtaA(e.target.value)} />
          </label>
          <label>
            User ATA B
            <input value={userAtaB} onChange={(e) => setUserAtaB(e.target.value)} />
          </label>
          <label>
            User LP ATA
            <input value={userLpAta} onChange={(e) => setUserLpAta(e.target.value)} />
          </label>
          <label>
            Fee (bps)
            <input
              type="number"
              value={feeBps}
              onChange={(e) => setFeeBps(Number(e.target.value))}
            />
          </label>
        </div>
        <div className="actions">
          <button onClick={onInitialize} disabled={!wallet.publicKey}>
            Initialize Pool
          </button>
          <button onClick={refreshPool}>Refresh Reserves</button>
        </div>
      </section>

      <section className="panel">
        <h2>Pool State</h2>
        <div className="stats">
          <div>
            <span>Reserve A</span>
            <strong>{reserveA.toString()}</strong>
          </div>
          <div>
            <span>Reserve B</span>
            <strong>{reserveB.toString()}</strong>
          </div>
          <div>
            <span>Price (B/A)</span>
            <strong>{priceFromReserves(reserveA, reserveB).toFixed(6)}</strong>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Liquidity</h2>
        <div className="grid">
          <label>
            Amount A
            <input value={amountA} onChange={(e) => setAmountA(e.target.value)} />
          </label>
          <label>
            Amount B
            <input value={amountB} onChange={(e) => setAmountB(e.target.value)} />
          </label>
          <label>
            LP Amount
            <input value={lpAmount} onChange={(e) => setLpAmount(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          <button onClick={onAddLiquidity} disabled={!wallet.publicKey}>
            Add Liquidity
          </button>
          <button onClick={onRemoveLiquidity} disabled={!wallet.publicKey}>
            Remove Liquidity
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Swap</h2>
        <div className="grid">
          <label>
            Amount In
            <input value={swapAmount} onChange={(e) => setSwapAmount(e.target.value)} />
          </label>
          <label>
            Minimum Out
            <input value={minimumOut} onChange={(e) => setMinimumOut(e.target.value)} />
          </label>
          <label className="toggle">
            Direction
            <select value={aToB ? 'AtoB' : 'BtoA'} onChange={(e) => setAToB(e.target.value === 'AtoB')}>
              <option value="AtoB">A to B</option>
              <option value="BtoA">B to A</option>
            </select>
          </label>
        </div>
        <div className="actions">
          <button onClick={onSwap} disabled={!wallet.publicKey}>
            Swap
          </button>
        </div>
      </section>

      <footer>
        <p>Status: {status || 'Idle'}</p>
      </footer>
    </div>
  );
}
