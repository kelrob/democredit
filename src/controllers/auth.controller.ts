import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { AuthService } from '@/services/auth.service';
import { sendSuccess } from '@/utils/response';
import { getAuthUser } from '@/utils/errors';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      sendSuccess(res, 'Account created successfully', result, StatusCodes.CREATED);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      sendSuccess(res, 'Login successful', result);
    } catch (err) {
      next(err);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tokens = await this.authService.refresh(req.body);
      sendSuccess(res, 'Token refreshed', tokens);
    } catch (err) {
      next(err);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, jti } = getAuthUser(req);
      await this.authService.logout(id, jti, req.body.refresh_token);
      sendSuccess(res, 'Logged out successfully');
    } catch (err) {
      next(err);
    }
  };
}
