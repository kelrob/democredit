import type { Knex } from 'knex';
import type { WalletRepository } from '@/repositories/wallet.repository';
import type { TransactionRepository } from '@/repositories/transaction.repository';
import type { UserRepository } from '@/repositories/user.repository';
import { BadRequestError, NotFoundError, UnprocessableError } from '@/utils/errors';
import type { FundWalletDto, TransferDto, WithdrawDto } from '@/validators/requests/wallet.validator';
import type { Transaction, Wallet } from '@/validators/schemas/wallet.schema';

export class WalletService {
  constructor(
    private readonly db: Knex,
    private readonly walletRepo: WalletRepository,
    private readonly transactionRepo: TransactionRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async getBalance(userId: string): Promise<Wallet> {
    const wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet not found');
    return wallet;
  }

  async fund(userId: string, dto: FundWalletDto): Promise<Transaction> {
    return this.db.transaction(async (trx) => {
      const wallet = await this.walletRepo.findByUserIdForUpdate(userId, trx);
      if (!wallet) throw new NotFoundError('Wallet not found');
      if (!wallet.is_active) throw new UnprocessableError('Wallet is inactive');

      const newBalance = wallet.balance + dto.amount;

      await this.walletRepo.updateBalance(wallet.id, newBalance, trx);

      return this.transactionRepo.create(
        {
          wallet_id: wallet.id,
          type: 'credit',
          amount: dto.amount,
          balance_before: wallet.balance,
          balance_after: newBalance,
          description: 'Wallet funding',
        },
        trx,
      );
    });
  }

  async transfer(userId: string, dto: TransferDto): Promise<Transaction> {
    const [sender, recipient] = await Promise.all([
      this.userRepo.findById(userId),
      this.userRepo.findByEmail(dto.recipient_email),
    ]);

    if (!recipient) throw new NotFoundError('Recipient account not found');
    if (!sender) throw new NotFoundError('Sender account not found');
    if (recipient.id === userId) throw new BadRequestError('Cannot transfer to your own account');

    const senderName = `${sender.first_name} ${sender.last_name}`;
    const recipientName = `${recipient.first_name} ${recipient.last_name}`;

    return this.db.transaction(async (trx) => {
      const senderWallet = await this.walletRepo.findByUserIdForUpdate(userId, trx);
      if (!senderWallet) throw new NotFoundError('Wallet not found');
      if (!senderWallet.is_active) throw new UnprocessableError('Your wallet is inactive');
      if (senderWallet.balance < dto.amount) throw new UnprocessableError('Insufficient balance');

      const recipientWallet = await this.walletRepo.findByUserIdForUpdate(recipient.id, trx);
      if (!recipientWallet) throw new NotFoundError('Recipient wallet not found');
      if (!recipientWallet.is_active) throw new UnprocessableError('Recipient wallet is inactive');

      const senderNewBalance = senderWallet.balance - dto.amount;
      const recipientNewBalance = recipientWallet.balance + dto.amount;

      await this.walletRepo.updateBalance(senderWallet.id, senderNewBalance, trx);
      await this.walletRepo.updateBalance(recipientWallet.id, recipientNewBalance, trx);

      const debitTx = await this.transactionRepo.create(
        {
          wallet_id: senderWallet.id,
          type: 'debit',
          amount: dto.amount,
          balance_before: senderWallet.balance,
          balance_after: senderNewBalance,
          description: dto.description ?? `Transfer to ${recipientName}`,
          metadata: { counterparty_wallet_id: recipientWallet.id, counterparty_name: recipientName },
        },
        trx,
      );

      await this.transactionRepo.create(
        {
          wallet_id: recipientWallet.id,
          type: 'credit',
          amount: dto.amount,
          balance_before: recipientWallet.balance,
          balance_after: recipientNewBalance,
          description: dto.description ?? `Transfer from ${senderName}`,
          metadata: { counterparty_wallet_id: senderWallet.id, counterparty_name: senderName },
        },
        trx,
      );

      return debitTx;
    });
  }

  async withdraw(userId: string, dto: WithdrawDto): Promise<Transaction> {
    return this.db.transaction(async (trx) => {
      const wallet = await this.walletRepo.findByUserIdForUpdate(userId, trx);
      if (!wallet) throw new NotFoundError('Wallet not found');
      if (!wallet.is_active) throw new UnprocessableError('Wallet is inactive');
      if (wallet.balance < dto.amount) throw new UnprocessableError('Insufficient balance');

      const newBalance = wallet.balance - dto.amount;

      await this.walletRepo.updateBalance(wallet.id, newBalance, trx);

      return this.transactionRepo.create(
        {
          wallet_id: wallet.id,
          type: 'debit',
          amount: dto.amount,
          balance_before: wallet.balance,
          balance_after: newBalance,
          description: dto.description ?? 'Wallet withdrawal',
        },
        trx,
      );
    });
  }

  async getTransactions(userId: string, limit = 20, offset = 0): Promise<{
    transactions: Transaction[];
    pagination: { total: number; limit: number; offset: number; has_more: boolean };
  }> {
    const wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet not found');

    const [transactions, total] = await Promise.all([
      this.transactionRepo.findByWalletId(wallet.id, limit, offset),
      this.transactionRepo.countByWalletId(wallet.id),
    ]);

    return {
      transactions,
      pagination: { total, limit, offset, has_more: offset + transactions.length < total },
    };
  }
}
