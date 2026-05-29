import { Router } from 'express';
import type { RequestHandler } from 'express';
import { AuthController } from '@/controllers/auth.controller';
import { validate } from '@/middlewares/validate.middleware';
import { RegisterSchema, LoginSchema, RefreshTokenSchema } from '@/validators/requests/auth.validator';
import type { AuthService } from '@/services/auth.service';

export const authRouter = (authService: AuthService, authenticate: RequestHandler): Router => {
  const router = Router();
  const controller = new AuthController(authService);

  router.post('/register', validate(RegisterSchema), controller.register);
  router.post('/login', validate(LoginSchema), controller.login);
  router.post('/refresh', validate(RefreshTokenSchema), controller.refresh);
  router.post('/logout', authenticate, validate(RefreshTokenSchema), controller.logout);

  return router;
};
