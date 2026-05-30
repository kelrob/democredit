import { WalletService } from '@/services/wallet.service';
import { BadRequestError, NotFoundError, UnprocessableError } from '@/utils/errors';

const mockWalletRepo = {
  findByUserId: jest.fn(),
  findByUserIdForUpdate: jest.fn(),
  updateBalance: jest.fn(),
};
const mockTransactionRepo = { create: jest.fn(), findByWalletId: jest.fn() };
const mockUserRepo = { findByEmail: jest.fn(), findById: jest.fn() };
const mockDb = { transaction: jest.fn((cb) => cb({})) } as any;

const service = new WalletService(mockDb, mockWalletRepo as any, mockTransactionRepo as any, mockUserRepo as any);

const wallet = { id: 'wallet-1', user_id: 'user-1', balance: 1000, is_active: true, created_at: new Date(), updated_at: new Date() };
const txResult = { id: 'tx-1', reference: 'ref-1', wallet_id: 'wallet-1', type: 'credit', amount: 500, balance_before: 1000, balance_after: 1500, description: '', status: 'completed', metadata: null, created_at: new Date(), updated_at: new Date() };

describe('WalletService.getBalance', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws NotFoundError when wallet does not exist', async () => {
    mockWalletRepo.findByUserId.mockResolvedValue(undefined);
    await expect(service.getBalance('user-1')).rejects.toThrow(NotFoundError);
  });

  it('returns wallet when found', async () => {
    mockWalletRepo.findByUserId.mockResolvedValue(wallet);
    const result = await service.getBalance('user-1');
    expect(result.balance).toBe(1000);
  });
});

describe('WalletService.fund', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws NotFoundError when wallet does not exist', async () => {
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValue(undefined);
    await expect(service.fund('user-1', { amount: 500 })).rejects.toThrow(NotFoundError);
  });

  it('throws UnprocessableError when wallet is inactive', async () => {
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValue({ ...wallet, is_active: false });
    await expect(service.fund('user-1', { amount: 500 })).rejects.toThrow(UnprocessableError);
  });

  it('credits wallet and creates transaction record', async () => {
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValue(wallet);
    mockTransactionRepo.create.mockResolvedValue(txResult);

    const result = await service.fund('user-1', { amount: 500 });

    expect(mockWalletRepo.updateBalance).toHaveBeenCalledWith('wallet-1', 1500, expect.anything());
    expect(mockTransactionRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'credit', amount: 500, balance_before: 1000, balance_after: 1500 }),
      expect.anything(),
    );
    expect(result).toEqual(txResult);
  });
});

describe('WalletService.withdraw', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws UnprocessableError when balance is insufficient', async () => {
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValue({ ...wallet, balance: 100 });
    await expect(service.withdraw('user-1', { amount: 500 })).rejects.toThrow(UnprocessableError);
  });

  it('debits wallet and creates transaction record', async () => {
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValue(wallet);
    mockTransactionRepo.create.mockResolvedValue({ ...txResult, type: 'debit', balance_after: 500 });

    await service.withdraw('user-1', { amount: 500 });

    expect(mockWalletRepo.updateBalance).toHaveBeenCalledWith('wallet-1', 500, expect.anything());
    expect(mockTransactionRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'debit', amount: 500, balance_before: 1000, balance_after: 500 }),
      expect.anything(),
    );
  });
});

describe('WalletService.transfer', () => {
  const sender = { id: 'user-1', first_name: 'John', last_name: 'Doe', email: 'john@example.com' };
  const recipient = { id: 'user-2', first_name: 'Jane', last_name: 'Doe', email: 'jane@example.com' };
  const recipientWallet = { id: 'wallet-2', user_id: 'user-2', balance: 200, is_active: true, created_at: new Date(), updated_at: new Date() };

  beforeEach(() => jest.clearAllMocks());

  it('throws NotFoundError when recipient does not exist', async () => {
    mockUserRepo.findById.mockResolvedValue(sender);
    mockUserRepo.findByEmail.mockResolvedValue(undefined);
    await expect(service.transfer('user-1', { recipient_email: 'nobody@example.com', amount: 100 })).rejects.toThrow(NotFoundError);
  });

  it('throws BadRequestError when transferring to self', async () => {
    mockUserRepo.findById.mockResolvedValue(sender);
    mockUserRepo.findByEmail.mockResolvedValue({ id: 'user-1' });
    await expect(service.transfer('user-1', { recipient_email: 'self@example.com', amount: 100 })).rejects.toThrow(BadRequestError);
  });

  it('throws UnprocessableError when sender has insufficient balance', async () => {
    mockUserRepo.findById.mockResolvedValue(sender);
    mockUserRepo.findByEmail.mockResolvedValue(recipient);
    mockWalletRepo.findByUserIdForUpdate.mockResolvedValueOnce({ ...wallet, balance: 50 });
    await expect(service.transfer('user-1', { recipient_email: 'jane@example.com', amount: 200 })).rejects.toThrow(UnprocessableError);
  });

  it('debits sender, credits recipient, creates two transaction records', async () => {
    mockUserRepo.findById.mockResolvedValue(sender);
    mockUserRepo.findByEmail.mockResolvedValue(recipient);
    mockWalletRepo.findByUserIdForUpdate
      .mockResolvedValueOnce(wallet)
      .mockResolvedValueOnce(recipientWallet);
    mockTransactionRepo.create.mockResolvedValue(txResult);

    await service.transfer('user-1', { recipient_email: 'jane@example.com', amount: 300 });

    expect(mockWalletRepo.updateBalance).toHaveBeenCalledWith('wallet-1', 700, expect.anything());
    expect(mockWalletRepo.updateBalance).toHaveBeenCalledWith('wallet-2', 500, expect.anything());
    expect(mockTransactionRepo.create).toHaveBeenCalledTimes(2);
  });
});
