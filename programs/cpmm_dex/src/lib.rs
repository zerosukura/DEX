use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Mint, MintTo, Token, TokenAccount, Transfer};

declare_id!("Cpmmdex11111111111111111111111111111111111");

// 最高手续费为 10%，用于限制用户设置异常费率。
const MAX_FEE_BPS: u16 = 1000; // 10%

#[program]
pub mod cpmm_dex {
    use super::*;

    /// 初始化一个新的池子，写入代币地址、金库地址、LP mint 地址和费率。
    pub fn initialize_pool(ctx: Context<InitializePool>, fee_bps: u16) -> Result<()> {
        require!(fee_bps <= MAX_FEE_BPS, DexError::InvalidFee);

        let pool = &mut ctx.accounts.pool;
        pool.authority = ctx.accounts.pool_authority.key();
        pool.mint_a = ctx.accounts.mint_a.key();
        pool.mint_b = ctx.accounts.mint_b.key();
        pool.vault_a = ctx.accounts.vault_a.key();
        pool.vault_b = ctx.accounts.vault_b.key();
        pool.lp_mint = ctx.accounts.lp_mint.key();
        pool.bump = ctx.bumps.pool_authority;
        pool.total_lp = 0;
        pool.fee_bps = fee_bps;

        Ok(())
    }

    /// 向池子里注入双边资产，并按比例铸造 LP。
    pub fn add_liquidity(ctx: Context<AddLiquidity>, amount_a: u64, amount_b: u64) -> Result<()> {
        require!(amount_a > 0 && amount_b > 0, DexError::InvalidAmount);

        let pool = &mut ctx.accounts.pool;
        let reserve_a = ctx.accounts.vault_a.amount;
        let reserve_b = ctx.accounts.vault_b.amount;

        let lp_to_mint = if pool.total_lp == 0 {
            integer_sqrt(u128::from(amount_a) * u128::from(amount_b)) as u64
        } else {
            let lp_from_a = u128::from(amount_a)
                .checked_mul(u128::from(pool.total_lp))
                .ok_or(DexError::MathOverflow)?
                / u128::from(reserve_a);
            let lp_from_b = u128::from(amount_b)
                .checked_mul(u128::from(pool.total_lp))
                .ok_or(DexError::MathOverflow)?
                / u128::from(reserve_b);
            lp_from_a.min(lp_from_b) as u64
        };

        require!(lp_to_mint > 0, DexError::InsufficientLiquidity);

        token::transfer(ctx.accounts.transfer_a_ctx(), amount_a)?;
        token::transfer(ctx.accounts.transfer_b_ctx(), amount_b)?;

        let signer_seeds = pool_signer_seeds(pool, &ctx.accounts.pool.key());
        token::mint_to(
            ctx.accounts.mint_lp_ctx().with_signer(&[&signer_seeds]),
            lp_to_mint,
        )?;

        pool.total_lp = pool
            .total_lp
            .checked_add(lp_to_mint)
            .ok_or(DexError::MathOverflow)?;
        Ok(())
    }

    /// 按 LP 数量从池子中赎回对应的资产，并销毁 LP。
    pub fn remove_liquidity(ctx: Context<RemoveLiquidity>, lp_amount: u64) -> Result<()> {
        require!(lp_amount > 0, DexError::InvalidAmount);
        let pool = &mut ctx.accounts.pool;
        let reserve_a = ctx.accounts.vault_a.amount;
        let reserve_b = ctx.accounts.vault_b.amount;

        let amount_a = u128::from(lp_amount)
            .checked_mul(u128::from(reserve_a))
            .ok_or(DexError::MathOverflow)?
            / u128::from(pool.total_lp);
        let amount_b = u128::from(lp_amount)
            .checked_mul(u128::from(reserve_b))
            .ok_or(DexError::MathOverflow)?
            / u128::from(pool.total_lp);

        token::burn(ctx.accounts.burn_lp_ctx(), lp_amount)?;

        let signer_seeds = pool_signer_seeds(pool, &ctx.accounts.pool.key());
        token::transfer(
            ctx.accounts
                .transfer_a_to_user_ctx()
                .with_signer(&[&signer_seeds]),
            amount_a as u64,
        )?;
        token::transfer(
            ctx.accounts
                .transfer_b_to_user_ctx()
                .with_signer(&[&signer_seeds]),
            amount_b as u64,
        )?;

        pool.total_lp = pool
            .total_lp
            .checked_sub(lp_amount)
            .ok_or(DexError::MathOverflow)?;

        Ok(())
    }

    /// 执行代币交换，按照恒定乘积公式计算输出数量，并应用手续费。
    pub fn swap(ctx: Context<Swap>, amount_in: u64, minimum_out: u64, a_to_b: bool) -> Result<()> {
        require!(amount_in > 0, DexError::InvalidAmount);
        let pool = &ctx.accounts.pool;

        let (reserve_in, reserve_out) = if a_to_b {
            (ctx.accounts.vault_a.amount, ctx.accounts.vault_b.amount)
        } else {
            (ctx.accounts.vault_b.amount, ctx.accounts.vault_a.amount)
        };

        let amount_in_less_fee = apply_fee(amount_in, pool.fee_bps)?;
        let numerator = u128::from(amount_in_less_fee)
            .checked_mul(u128::from(reserve_out))
            .ok_or(DexError::MathOverflow)?;
        let denominator = u128::from(reserve_in)
            .checked_add(u128::from(amount_in_less_fee))
            .ok_or(DexError::MathOverflow)?;
        let amount_out = (numerator / denominator) as u64;

        require!(amount_out >= minimum_out, DexError::SlippageExceeded);
        require!(amount_out > 0, DexError::InsufficientLiquidity);

        if a_to_b {
            token::transfer(ctx.accounts.transfer_in_a_ctx(), amount_in)?;
            let signer_seeds = pool_signer_seeds(pool, &ctx.accounts.pool.key());
            token::transfer(
                ctx.accounts
                    .transfer_out_b_ctx()
                    .with_signer(&[&signer_seeds]),
                amount_out,
            )?;
        } else {
            token::transfer(ctx.accounts.transfer_in_b_ctx(), amount_in)?;
            let signer_seeds = pool_signer_seeds(pool, &ctx.accounts.pool.key());
            token::transfer(
                ctx.accounts
                    .transfer_out_a_ctx()
                    .with_signer(&[&signer_seeds]),
                amount_out,
            )?;
        }

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializePool<'info> {
    #[account(
        init,
        payer = payer,
        space = 8 + Pool::LEN
    )]
    pub pool: Account<'info, Pool>,
    #[account(
        seeds = [b"authority", pool.key().as_ref()],
        bump
    )]
    /// CHECK: PDA authority used for vaults and LP mint.
    pub pool_authority: UncheckedAccount<'info>,
    pub mint_a: Account<'info, Mint>,
    pub mint_b: Account<'info, Mint>,
    #[account(
        init,
        payer = payer,
        token::mint = mint_a,
        token::authority = pool_authority
    )]
    pub vault_a: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = payer,
        token::mint = mint_b,
        token::authority = pool_authority
    )]
    pub vault_b: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = payer,
        mint::decimals = 9,
        mint::authority = pool_authority
    )]
    pub lp_mint: Account<'info, Mint>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct AddLiquidity<'info> {
    #[account(mut, has_one = vault_a, has_one = vault_b, has_one = lp_mint)]
    pub pool: Account<'info, Pool>,
    #[account(seeds = [b"authority", pool.key().as_ref()], bump = pool.bump)]
    /// CHECK: PDA authority used for vaults and LP mint.
    pub pool_authority: UncheckedAccount<'info>,
    #[account(mut, token::mint = pool.mint_a)]
    pub vault_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub vault_b: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_a)]
    pub user_ata_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub user_ata_b: Account<'info, TokenAccount>,
    #[account(mut, address = pool.lp_mint)]
    pub lp_mint: Account<'info, Mint>,
    #[account(mut, token::mint = pool.lp_mint)]
    pub user_lp_ata: Account<'info, TokenAccount>,
    pub user: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RemoveLiquidity<'info> {
    #[account(mut, has_one = vault_a, has_one = vault_b, has_one = lp_mint)]
    pub pool: Account<'info, Pool>,
    #[account(seeds = [b"authority", pool.key().as_ref()], bump = pool.bump)]
    /// CHECK: PDA authority used for vaults and LP mint.
    pub pool_authority: UncheckedAccount<'info>,
    #[account(mut, token::mint = pool.mint_a)]
    pub vault_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub vault_b: Account<'info, TokenAccount>,
    #[account(mut, address = pool.lp_mint)]
    pub lp_mint: Account<'info, Mint>,
    #[account(mut, token::mint = pool.lp_mint)]
    pub user_lp_ata: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_a)]
    pub user_ata_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub user_ata_b: Account<'info, TokenAccount>,
    pub user: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Swap<'info> {
    #[account(mut, has_one = vault_a, has_one = vault_b)]
    pub pool: Account<'info, Pool>,
    #[account(seeds = [b"authority", pool.key().as_ref()], bump = pool.bump)]
    /// CHECK: PDA authority used for vaults and LP mint.
    pub pool_authority: UncheckedAccount<'info>,
    #[account(mut, token::mint = pool.mint_a)]
    pub vault_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub vault_b: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_a)]
    pub user_ata_a: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.mint_b)]
    pub user_ata_b: Account<'info, TokenAccount>,
    pub user: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

impl<'info> AddLiquidity<'info> {
    fn transfer_a_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.user_ata_a.to_account_info(),
                to: self.vault_a.to_account_info(),
                authority: self.user.to_account_info(),
            },
        )
    }

    fn transfer_b_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.user_ata_b.to_account_info(),
                to: self.vault_b.to_account_info(),
                authority: self.user.to_account_info(),
            },
        )
    }

    fn mint_lp_ctx(&self) -> CpiContext<'_, '_, '_, 'info, MintTo<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            MintTo {
                mint: self.lp_mint.to_account_info(),
                to: self.user_lp_ata.to_account_info(),
                authority: self.pool_authority.to_account_info(),
            },
        )
    }
}

impl<'info> RemoveLiquidity<'info> {
    fn burn_lp_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Burn<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Burn {
                mint: self.lp_mint.to_account_info(),
                from: self.user_lp_ata.to_account_info(),
                authority: self.user.to_account_info(),
            },
        )
    }

    fn transfer_a_to_user_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.vault_a.to_account_info(),
                to: self.user_ata_a.to_account_info(),
                authority: self.pool_authority.to_account_info(),
            },
        )
    }

    fn transfer_b_to_user_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.vault_b.to_account_info(),
                to: self.user_ata_b.to_account_info(),
                authority: self.pool_authority.to_account_info(),
            },
        )
    }
}

impl<'info> Swap<'info> {
    fn transfer_in_a_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.user_ata_a.to_account_info(),
                to: self.vault_a.to_account_info(),
                authority: self.user.to_account_info(),
            },
        )
    }

    fn transfer_in_b_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.user_ata_b.to_account_info(),
                to: self.vault_b.to_account_info(),
                authority: self.user.to_account_info(),
            },
        )
    }

    fn transfer_out_a_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.vault_a.to_account_info(),
                to: self.user_ata_a.to_account_info(),
                authority: self.pool_authority.to_account_info(),
            },
        )
    }

    fn transfer_out_b_ctx(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        CpiContext::new(
            self.token_program.to_account_info(),
            Transfer {
                from: self.vault_b.to_account_info(),
                to: self.user_ata_b.to_account_info(),
                authority: self.pool_authority.to_account_info(),
            },
        )
    }
}

#[account]
/// 存储池子状态的账户数据。
pub struct Pool {
    pub authority: Pubkey,
    pub mint_a: Pubkey,
    pub mint_b: Pubkey,
    pub vault_a: Pubkey,
    pub vault_b: Pubkey,
    pub lp_mint: Pubkey,
    pub bump: u8,
    pub fee_bps: u16,
    pub total_lp: u64,
}

impl Pool {
    pub const LEN: usize = 32 + 32 + 32 + 32 + 32 + 32 + 1 + 2 + 8;
}

#[error_code]
pub enum DexError {
    #[msg("Invalid fee")]
    InvalidFee,
    #[msg("Invalid amount")]
    InvalidAmount,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Insufficient liquidity")]
    InsufficientLiquidity,
    #[msg("Slippage exceeded")]
    SlippageExceeded,
}

/// 根据费率计算扣除手续费后的实际输入金额。
fn apply_fee(amount: u64, fee_bps: u16) -> Result<u64> {
    let fee = u128::from(amount)
        .checked_mul(u128::from(fee_bps))
        .ok_or(DexError::MathOverflow)?
        / 10_000u128;
    let result = u128::from(amount)
        .checked_sub(fee)
        .ok_or(DexError::MathOverflow)?;
    Ok(result as u64)
}

/// 计算恒定乘积 AMM 初始 LP 的平方根，用于首笔流动性定价。
fn integer_sqrt(value: u128) -> u128 {
    let mut x0 = value / 2 + 1;
    let mut x1 = (x0 + value / x0) / 2;
    while x1 < x0 {
        x0 = x1;
        x1 = (x0 + value / x0) / 2;
    }
    x0
}

/// 生成池子权限 PDA 所需的 signer seeds。
fn pool_signer_seeds<'a>(pool: &'a Pool, pool_key: &'a Pubkey) -> [&'a [u8]; 3] {
    [b"authority", pool_key.as_ref(), &[pool.bump]]
}
