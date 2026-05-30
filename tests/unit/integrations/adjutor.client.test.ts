import { AdjutorClient } from '@/integrations/adjutor.client';

const client = new AdjutorClient();

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('AdjutorClient.isBlacklisted', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns false when karma API returns 404', async () => {
    mockFetch.mockResolvedValue({ status: 404, ok: false });
    const result = await client.isBlacklisted('clean@example.com');
    expect(result).toBe(false);
  });

  it('returns true when karma API returns a data payload', async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({
        status: 'success',
        message: 'found',
        data: {
          karma_identity: 'bad@example.com',
          amount_in_contention: null,
          reason: 'fraud',
          default_date: null,
          karma_type: null,
          karma_identity_type: null,
          reporting_entity: null,
        },
      }),
    });
    const result = await client.isBlacklisted('bad@example.com');
    expect(result).toBe(true);
  });

  it('returns false when API returns data: null', async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ status: 'success', message: 'not found', data: null }),
    });
    const result = await client.isBlacklisted('clean@example.com');
    expect(result).toBe(false);
  });

  it('throws when karma API returns an unexpected error status', async () => {
    mockFetch.mockResolvedValue({ status: 500, ok: false });
    await expect(client.isBlacklisted('any@example.com')).rejects.toThrow('Karma API error: 500');
  });
});
