import { AuthService } from '@/services/auth.service';
import { ConflictError, ForbiddenError, UnauthorizedError } from '@/utils/errors';
import bcrypt from 'bcryptjs';

const mockAdjutor = { isBlacklisted: jest.fn() };
const mockUserRepo = {
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
};
const mockWalletRepo = { create: jest.fn() };
const mockRefreshTokenRepo = {
  create: jest.fn(),
  findActiveByHash: jest.fn(),
  revoke: jest.fn(),
  revokeByUserAndHash: jest.fn(),
};
const mockRevokedTokenRepo = {
  revoke: jest.fn(),
  isRevoked: jest.fn(),
};
const mockDb = {
  transaction: jest.fn((cb) => cb({})),
} as any;

const service = new AuthService(
  mockDb,
  mockAdjutor as any,
  mockUserRepo as any,
  mockWalletRepo as any,
  mockRefreshTokenRepo as any,
  mockRevokedTokenRepo as any,
);

const registerDto = {
  first_name: 'John',
  last_name: 'Doe',
  email: 'john@example.com',
  phone: '08012345678',
  password: 'Secret@123',
};

describe('AuthService.register', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws ForbiddenError when user is blacklisted', async () => {
    mockAdjutor.isBlacklisted.mockResolvedValue(true);
    await expect(service.register(registerDto)).rejects.toThrow(ForbiddenError);
  });

  it('throws ConflictError when email already exists', async () => {
    mockAdjutor.isBlacklisted.mockResolvedValue(false);
    mockUserRepo.findByEmail.mockResolvedValue({ id: 'existing-user' });
    await expect(service.register(registerDto)).rejects.toThrow(ConflictError);
  });

  it('creates user, wallet and refresh token within a transaction', async () => {
    mockAdjutor.isBlacklisted.mockResolvedValue(false);
    mockUserRepo.findByEmail.mockResolvedValue(undefined);
    mockUserRepo.findByPhone.mockResolvedValue(undefined);
    const createdUser = { ...registerDto, id: '01JDUMMY', password_hash: 'hashed', created_at: new Date(), updated_at: new Date() };
    mockUserRepo.create.mockResolvedValue(createdUser);

    const result = await service.register(registerDto);

    expect(mockUserRepo.create).toHaveBeenCalledTimes(1);
    expect(mockWalletRepo.create).toHaveBeenCalledWith(createdUser.id, expect.anything());
    expect(mockRefreshTokenRepo.create).toHaveBeenCalledTimes(1);
    expect(result.user).not.toHaveProperty('password_hash');
    expect(result.tokens).toHaveProperty('access_token');
    expect(result.tokens).toHaveProperty('refresh_token');
  });
});

describe('AuthService.login', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws UnauthorizedError when user does not exist', async () => {
    mockUserRepo.findByEmail.mockResolvedValue(undefined);
    await expect(service.login({ email: 'nobody@example.com', password: 'pass' })).rejects.toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError when password is wrong', async () => {
    const hash = await bcrypt.hash('correct_password', 12);
    mockUserRepo.findByEmail.mockResolvedValue({ id: '01JDUMMY', email: 'john@example.com', password_hash: hash });
    await expect(service.login({ email: 'john@example.com', password: 'wrong_password' })).rejects.toThrow(UnauthorizedError);
  });

  it('returns user without password_hash and token pair on success', async () => {
    const hash = await bcrypt.hash('Secret@123', 12);
    mockUserRepo.findByEmail.mockResolvedValue({
      id: '01JDUMMY',
      email: 'john@example.com',
      first_name: 'John',
      last_name: 'Doe',
      phone: '08012345678',
      password_hash: hash,
      created_at: new Date(),
      updated_at: new Date(),
    });
    mockRefreshTokenRepo.create.mockResolvedValue(undefined);

    const result = await service.login({ email: 'john@example.com', password: 'Secret@123' });

    expect(result.user).not.toHaveProperty('password_hash');
    expect(result.tokens.access_token).toBeDefined();
    expect(result.tokens.refresh_token).toBeDefined();
  });
});

describe('AuthService.refresh', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws UnauthorizedError when token is not found or expired', async () => {
    mockRefreshTokenRepo.findActiveByHash.mockResolvedValue(undefined);
    await expect(service.refresh({ refresh_token: 'bad-token' })).rejects.toThrow(UnauthorizedError);
  });

  it('rotates refresh token and returns new token pair', async () => {
    mockRefreshTokenRepo.findActiveByHash.mockResolvedValue({ id: 'tok1', user_id: '01JDUMMY' });
    mockUserRepo.findById.mockResolvedValue({ id: '01JDUMMY', email: 'john@example.com' });
    mockRefreshTokenRepo.revoke.mockResolvedValue(undefined);
    mockRefreshTokenRepo.create.mockResolvedValue(undefined);

    const result = await service.refresh({ refresh_token: 'valid-raw-token' });

    expect(mockRefreshTokenRepo.revoke).toHaveBeenCalledWith('tok1', expect.anything());
    expect(mockRefreshTokenRepo.create).toHaveBeenCalledTimes(1);
    expect(result.access_token).toBeDefined();
    expect(result.refresh_token).toBeDefined();
  });
});

describe('AuthService.logout', () => {
  it('revokes both the refresh token and the access token JTI', async () => {
    mockRefreshTokenRepo.revokeByUserAndHash.mockResolvedValue(undefined);
    mockRevokedTokenRepo.revoke.mockResolvedValue(undefined);
    await service.logout('01JDUMMY', '01JJTI', 'raw-token');
    expect(mockRefreshTokenRepo.revokeByUserAndHash).toHaveBeenCalledTimes(1);
    expect(mockRevokedTokenRepo.revoke).toHaveBeenCalledTimes(1);
  });
});
