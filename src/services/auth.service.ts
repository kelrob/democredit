import bcrypt from "bcryptjs";
import type { Knex } from "knex";
import type { AdjutorClient } from "@/integrations/adjutor.client";
import type { UserRepository } from "@/repositories/user.repository";
import type { WalletRepository } from "@/repositories/wallet.repository";
import type { RefreshTokenRepository } from "@/repositories/refresh-token.repository";
import type { RevokedTokenRepository } from "@/repositories/revoked-token.repository";
import { buildTokenPair, hashRefreshToken } from "@/utils/token";
import { AUTH } from "@/config/constants";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "@/utils/errors";
import type {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
} from "@/validators/requests/auth.validator";
import type { SafeUser } from "@/validators/schemas/user.schema";
import type { TokenPair } from "@/types/common.types";

export class AuthService {
  constructor(
    private readonly db: Knex,
    private readonly adjutor: AdjutorClient,
    private readonly userRepo: UserRepository,
    private readonly walletRepo: WalletRepository,
    private readonly refreshTokenRepo: RefreshTokenRepository,
    private readonly revokedTokenRepo: RevokedTokenRepository,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<{ user: SafeUser; tokens: TokenPair }> {
    const blacklisted = await this.adjutor.isBlacklisted(dto.email);
    if (blacklisted) {
      throw new ForbiddenError("Account cannot be created at this time");
    }

    const existing = await this.userRepo.findByEmail(dto.email);
    if (existing) {
      throw new ConflictError("Email already registered");
    }

    const existingPhone = await this.userRepo.findByPhone(dto.phone);
    if (existingPhone) {
      throw new ConflictError("Phone number already registered");
    }

    const passwordHash = await bcrypt.hash(dto.password, AUTH.BCRYPT_ROUNDS);
    let accessToken = "";
    const tokens = buildTokenPair("tmp", dto.email);

    const user = await this.db.transaction(async (trx) => {
      const created = await this.userRepo.create(dto, passwordHash, trx);
      accessToken = buildTokenPair(created.id, created.email).access_token;
      await this.walletRepo.create(created.id, trx);
      await this.refreshTokenRepo.create(
        created.id,
        tokens.refreshHash,
        tokens.refreshExpiresAt,
        trx,
      );
      return created;
    });

    const { password_hash: _, ...safeUser } = user;
    return {
      user: safeUser,
      tokens: {
        access_token: accessToken,
        refresh_token: tokens.refresh_token,
      },
    };
  }

  async login(dto: LoginDto): Promise<{ user: SafeUser; tokens: TokenPair }> {
    const user = await this.userRepo.findByEmail(dto.email);
    if (!user) throw new UnauthorizedError("Invalid credentials");

    const valid = await bcrypt.compare(dto.password, user.password_hash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    const tokens = buildTokenPair(user.id, user.email);
    await this.refreshTokenRepo.create(
      user.id,
      tokens.refreshHash,
      tokens.refreshExpiresAt,
    );

    const { password_hash: _, ...safeUser } = user;
    return {
      user: safeUser,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      },
    };
  }

  async refresh(dto: RefreshTokenDto): Promise<TokenPair> {
    const tokenHash = hashRefreshToken(dto.refresh_token);
    const stored = await this.refreshTokenRepo.findActiveByHash(tokenHash);
    if (!stored)
      throw new UnauthorizedError("Invalid or expired refresh token");

    const user = await this.userRepo.findById(stored.user_id);
    if (!user) throw new UnauthorizedError("User not found");

    const tokens = buildTokenPair(user.id, user.email);

    await this.db.transaction(async (trx) => {
      await this.refreshTokenRepo.revoke(stored.id, trx);
      await this.refreshTokenRepo.create(
        user.id,
        tokens.refreshHash,
        tokens.refreshExpiresAt,
        trx,
      );
    });

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    };
  }

  async logout(
    userId: string,
    jti: string,
    rawRefreshToken: string,
  ): Promise<void> {
    const accessTokenExpiresAt = new Date(
      Date.now() + AUTH.ACCESS_TOKEN_TTL_MS,
    );
    await Promise.all([
      this.revokedTokenRepo.revoke(jti, accessTokenExpiresAt),
      this.refreshTokenRepo.revokeByUserAndHash(
        userId,
        hashRefreshToken(rawRefreshToken),
      ),
    ]);
  }
}
