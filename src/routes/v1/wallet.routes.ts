import { Router } from 'express';
import type { RequestHandler } from 'express';
import { WalletController } from '@/controllers/wallet.controller';
import { validate } from '@/middlewares/validate.middleware';
import { FundWalletSchema, TransferSchema, WithdrawSchema } from '@/validators/requests/wallet.validator';
import type { WalletService } from '@/services/wallet.service';

export const walletRouter = (walletService: WalletService, authenticate: RequestHandler): Router => {
  const router = Router();
  const controller = new WalletController(walletService);

  router.use(authenticate);

  router.get('/balance', controller.getBalance);
  router.get('/transactions', controller.getTransactions);
  router.post('/fund', validate(FundWalletSchema), controller.fund);
  router.post('/transfer', validate(TransferSchema), controller.transfer);
  router.post('/withdraw', validate(WithdrawSchema), controller.withdraw);

  return router;
};
