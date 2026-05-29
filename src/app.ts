import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { apiReference } from '@scalar/express-api-reference';
import db from '@/config/database';
import redis from '@/config/redis';
import { AdjutorClient } from '@/integrations/adjutor.client';
import { UserRepository } from '@/repositories/user.repository';
import { WalletRepository } from '@/repositories/wallet.repository';
import { TransactionRepository } from '@/repositories/transaction.repository';
import { RefreshTokenRepository } from '@/repositories/refresh-token.repository';
import { RevokedTokenRepository } from '@/repositories/revoked-token.repository';
import { AuthService } from '@/services/auth.service';
import { WalletService } from '@/services/wallet.service';
import { createAuthMiddleware } from '@/middlewares/auth.middleware';
import { v1Router } from '@/routes/v1';
import { errorMiddleware } from '@/middlewares/error.middleware';
import { openApiSpec } from '@/config/openapi';
import { env } from '@/config/env';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Dependency wiring
const adjutor = new AdjutorClient();
const userRepo = new UserRepository(db);
const walletRepo = new WalletRepository(db);
const transactionRepo = new TransactionRepository(db);
const refreshTokenRepo = new RefreshTokenRepository(db);
const revokedTokenRepo = new RevokedTokenRepository(redis);

const authService = new AuthService(db, adjutor, userRepo, walletRepo, refreshTokenRepo, revokedTokenRepo);
const walletService = new WalletService(db, walletRepo, transactionRepo, userRepo);
const authenticate = createAuthMiddleware(revokedTokenRepo);

app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1', v1Router(authService, walletService, authenticate));

if (env.NODE_ENV !== 'production') {
  app.get('/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/docs', apiReference({ spec: { content: openApiSpec } }));
}

app.use(errorMiddleware);

export default app;
