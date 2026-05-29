import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { WalletService } from '@/services/wallet.service';
import { sendSuccess } from '@/utils/response';
import { getAuthUser } from '@/utils/errors';

export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  getBalance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = getAuthUser(req);
      const wallet = await this.walletService.getBalance(id);
      sendSuccess(res, 'Wallet balance retrieved', { balance: wallet.balance });
    } catch (err) {
      next(err);
    }
  };

  fund = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = getAuthUser(req);
      const transaction = await this.walletService.fund(id, req.body);
      sendSuccess(res, 'Wallet funded successfully', transaction, StatusCodes.CREATED);
    } catch (err) {
      next(err);
    }
  };

  transfer = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = getAuthUser(req);
      const transaction = await this.walletService.transfer(id, req.body);
      sendSuccess(res, 'Transfer successful', transaction, StatusCodes.CREATED);
    } catch (err) {
      next(err);
    }
  };

  withdraw = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = getAuthUser(req);
      const transaction = await this.walletService.withdraw(id, req.body);
      sendSuccess(res, 'Withdrawal successful', transaction, StatusCodes.CREATED);
    } catch (err) {
      next(err);
    }
  };

  getTransactions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = getAuthUser(req);
      const limit = req.query.limit ? Number(req.query.limit) : 20;
      const offset = req.query.offset ? Number(req.query.offset) : 0;
      const result = await this.walletService.getTransactions(id, limit, offset);
      sendSuccess(res, 'Transactions retrieved', result);
    } catch (err) {
      next(err);
    }
  };
}
