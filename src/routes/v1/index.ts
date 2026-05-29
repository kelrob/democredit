import { Router } from 'express';
import type { RequestHandler } from 'express';
import { authRouter } from './auth.routes';
import { walletRouter } from './wallet.routes';
import type { AuthService } from '@/services/auth.service';
import type { WalletService } from '@/services/wallet.service';

export const v1Router = (authService: AuthService, walletService: WalletService, authenticate: RequestHandler): Router => {
  const router = Router();

  router.use('/auth', authRouter(authService, authenticate));
  router.use('/wallets', walletRouter(walletService, authenticate));

  return router;
};
