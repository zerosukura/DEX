import { useMemo, useState } from 'react';

const initialPool = {
  poolAddress: 'DemoPool111111111111111111111111111111',
  vaultA: 'DemoVaultA11111111111111111111111111111',
  vaultB: 'DemoVaultB11111111111111111111111111111',
  mintA: 'DemoMintA111111111111111111111111111111',
  mintB: 'DemoMintB111111111111111111111111111111',
  lpMint: 'DemoLpMint11111111111111111111111111111'
};

const priceFromReserves = (reserveA: number, reserveB: number) => {
  if (reserveA === 0) return 0;
  return reserveB / reserveA;
};

export default function App() {
  const [poolAddress, setPoolAddress] = useState(initialPool.poolAddress);
  const [vaultA, setVaultA] = useState(initialPool.vaultA);
  const [vaultB, setVaultB] = useState(initialPool.vaultB);
  const [mintA, setMintA] = useState(initialPool.mintA);
  const [mintB, setMintB] = useState(initialPool.mintB);
  const [lpMint, setLpMint] = useState(initialPool.lpMint);
  const [feeBps, setFeeBps] = useState(30);
  const [amountA, setAmountA] = useState('100');
  const [amountB, setAmountB] = useState('200');
  const [lpAmount, setLpAmount] = useState('50');
  const [swapAmount, setSwapAmount] = useState('10');
  const [minimumOut, setMinimumOut] = useState('8');
  const [direction, setDirection] = useState<'AtoB' | 'BtoA'>('AtoB');
  const [status, setStatus] = useState('预览模式：当前仅展示页面与交互结构');

  const reserveA = useMemo(() => 1000, []);
  const reserveB = useMemo(() => 2000, []);

  const handleRefresh = () => {
    setStatus('已刷新模拟储备金');
  };

  const handleAddLiquidity = () => {
    setStatus('已模拟添加流动性：输入的金额已进入预览状态');
  };

  const handleRemoveLiquidity = () => {
    setStatus('已模拟移除流动性：预览状态下不会发起链上交易');
  };

  const handleSwap = () => {
    setStatus(`已模拟 swap：${direction === 'AtoB' ? 'A -> B' : 'B -> A'}`);
  };

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>CPMM DEX 预览页</h1>
          <p>这是一个最小可预览版本，专注展示页面结构和交互入口。</p>
        </div>
        <div className="badge">预览模式</div>
      </header>

      <section className="panel">
        <h2>池子配置</h2>
        <div className="grid">
          <div className="field">
            <label>Pool Address</label>
            <input value={poolAddress} onChange={(e) => setPoolAddress(e.target.value)} />
          </div>
          <div className="field">
            <label>Vault A</label>
            <input value={vaultA} onChange={(e) => setVaultA(e.target.value)} />
          </div>
          <div className="field">
            <label>Vault B</label>
            <input value={vaultB} onChange={(e) => setVaultB(e.target.value)} />
          </div>
          <div className="field">
            <label>Mint A</label>
            <input value={mintA} onChange={(e) => setMintA(e.target.value)} />
          </div>
          <div className="field">
            <label>Mint B</label>
            <input value={mintB} onChange={(e) => setMintB(e.target.value)} />
          </div>
          <div className="field">
            <label>LP Mint</label>
            <input value={lpMint} onChange={(e) => setLpMint(e.target.value)} />
          </div>
          <div className="field">
            <label>Fee (bps)</label>
            <input
              type="number"
              value={feeBps}
              onChange={(e) => setFeeBps(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="actions">
          <button onClick={handleRefresh}>刷新模拟储备金</button>
        </div>
      </section>

      <section className="panel">
        <h2>池子状态</h2>
        <div className="stats">
          <div className="stat-card">
            <span>Reserve A</span>
            <strong>{reserveA}</strong>
          </div>
          <div className="stat-card">
            <span>Reserve B</span>
            <strong>{reserveB}</strong>
          </div>
          <div className="stat-card">
            <span>Price (B/A)</span>
            <strong>{priceFromReserves(reserveA, reserveB).toFixed(4)}</strong>
          </div>
        </div>
        <p className="status">{status}</p>
      </section>

      <section className="panel">
        <h2>流动性</h2>
        <div className="grid">
          <div className="field">
            <label>Amount A</label>
            <input value={amountA} onChange={(e) => setAmountA(e.target.value)} />
          </div>
          <div className="field">
            <label>Amount B</label>
            <input value={amountB} onChange={(e) => setAmountB(e.target.value)} />
          </div>
          <div className="field">
            <label>LP Amount</label>
            <input value={lpAmount} onChange={(e) => setLpAmount(e.target.value)} />
          </div>
        </div>
        <div className="actions">
          <button onClick={handleAddLiquidity}>添加流动性</button>
          <button className="secondary" onClick={handleRemoveLiquidity}>移除流动性</button>
        </div>
      </section>

      <section className="panel">
        <h2>交换</h2>
        <div className="grid">
          <div className="field">
            <label>Amount In</label>
            <input value={swapAmount} onChange={(e) => setSwapAmount(e.target.value)} />
          </div>
          <div className="field">
            <label>Minimum Out</label>
            <input value={minimumOut} onChange={(e) => setMinimumOut(e.target.value)} />
          </div>
          <div className="field">
            <label>Direction</label>
            <select value={direction} onChange={(e) => setDirection(e.target.value as 'AtoB' | 'BtoA')}>
              <option value="AtoB">A to B</option>
              <option value="BtoA">B to A</option>
            </select>
          </div>
        </div>
        <div className="actions">
          <button onClick={handleSwap}>执行 swap</button>
        </div>
        <p className="note">此版本仅用于本地预览，不会连接钱包或发起链上交易。</p>
      </section>
    </div>
  );
}
